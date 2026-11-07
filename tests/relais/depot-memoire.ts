// Base client simulée EN MÉMOIRE pour tester le relais sans Supabase. Elle reproduit les règles de la migration qui
// comptent pour le relais : unicité des événements (source_id), des validations (identifiant DOTENDI), des versions de
// résultat, une seule décision active par validation, rôles plateforme et membres, et le déclencheur qui protège le
// contrôle qualité d'une version (jamais réécrit une fois terminé). Ce n'est PAS une preuve Supabase.
import { randomUUID } from "node:crypto";
import type { CommandeSite, DecisionSite, Depot, Destinataire, EvenementSite, MissionMiroir, NotificationAEnvoyer, NouvelleValidation, ResultatADeposer, Transmission, ValidationSite } from "../../src/relais/depot.ts";

export const creerDepotMemoire = () => {
  const commandes = new Map<string, CommandeSite>();
  const missions = new Map<string, MissionMiroir>();
  const evenements = new Map<string, EvenementSite>();
  const validations = new Map<string, ValidationSite & { question: string; resultatVersion?: number | null }>();
  const resultats = new Map<string, Omit<ResultatADeposer, "contenu"> & { octets: number; derogation: boolean }>();
  const versionDeposee = (r: (typeof resultats extends Map<string, infer V> ? V : never) | undefined) =>
    r ? { version: r.version, sha256: r.sha256, qcStatut: r.qcStatut, derogation: r.derogation } : null;
  const decisions = new Map<string, DecisionSite & { statut: "recue" | "appliquee" | "rejetee"; motif?: string }>();
  const journal: { action: string; objetId: string; details: Record<string, unknown> }[] = [];
  const admins = new Set<string>();
  const membres = new Map<string, "proprietaire" | "approbateur" | "membre">(); // `${entreprise}|${user}`
  const transmissions: { id: string; r: Transmission }[] = [];
  const paiementsConfirmes = new Set<string>();
  /** Commandes dont le site a consigné l'échec de l'envoi direct (colonne derniere_erreur). */
  const envoiEchoue = new Set<string>();
  const contacts = new Map<string, Destinataire[]>();
  type Notif = NotificationAEnvoyer & { statut: string; prochaineTentative: string; fournisseur?: string; idFournisseur?: string; erreur?: string };
  const notifications = new Map<string, Notif>(); // par clé de déduplication (unique)

  const depot: Depot = {
    commandesATransmettre: async (avant) => [...commandes.values()].filter((c) => c.statut === "a_transmettre" && !c.dotendiCommandeId && (c.creeLe < avant || Boolean(envoiEchoue.has(c.id)))),
    commandesActives: async () => [...commandes.values()].filter((c) => c.dotendiCommandeId && !["terminee", "annulee", "refusee_par_manager"].includes(c.statut)),
    commandeParId: async (id) => commandes.get(id) ?? null,
    marquerTransmission: async (id, r) => {
      transmissions.push({ id, r });
      const c = commandes.get(id)!;
      if (r.ok) Object.assign(c, { dotendiCommandeId: r.dotendiCommandeId, dotendiMissionId: r.dotendiMissionId, statut: r.statut });
      else Object.assign(c, { tentativesTransmission: c.tentativesTransmission + 1, statut: r.definitif ? "erreur_transmission" : c.statut });
    },
    ecrireEtat: async (id, e) => {
      Object.assign(commandes.get(id)!, { statut: e.statut, ...(e.mission ? { dotendiMissionId: e.mission.dotendiMissionId } : {}) });
      if (e.mission) missions.set(e.mission.dotendiMissionId, e.mission);
    },
    ajouterEvenements: async (evts) => {
      let n = 0;
      for (const e of evts) if (!evenements.has(e.sourceId)) { evenements.set(e.sourceId, e); n++; }
      return n;
    },
    ouvrirValidation: async (v: NouvelleValidation) => {
      const deja = [...validations.values()].find((x) => x.dotendiValidationId === v.dotendiValidationId);
      if (deja) return deja;
      const nv = { ...v, id: randomUUID(), statut: "en_attente" as const };
      validations.set(nv.id, nv);
      return nv;
    },
    fermerValidation: async (dotendiId, statut) => { const v = [...validations.values()].find((x) => x.dotendiValidationId === dotendiId); if (v) v.statut = statut; },
    validationParId: async (id) => validations.get(id) ?? null,
    validationsDe: async (commandeId) => [...validations.values()].filter((v) => v.commandeId === commandeId),
    versions: async (commandeId) => [...resultats.values()].filter((r) => r.commandeId === commandeId).sort((a, b) => a.version - b.version).map((r) => versionDeposee(r)!),
    commandesAvecControleEnAttente: async () => [...new Set([...resultats.values()].filter((r) => r.qcStatut === "en_attente").map((r) => r.commandeId))].map((id) => commandes.get(id)!).filter((c) => c?.dotendiCommandeId),
    completerControle: async (commandeId, version, sha256, maj) => {
      const r = resultats.get(`${commandeId}|${version}`);
      if (!r || r.sha256 !== sha256 || r.qcStatut === "termine") return false;
      if (maj.qcStatut === "termine" && typeof maj.controle.decision !== "string") throw new Error("controle_incomplet");
      Object.assign(r, { qcStatut: maj.qcStatut, controle: maj.controle });
      return true;
    },
    deposerResultat: async (r) => {
      const k = `${r.commandeId}|${r.version}`;
      if (resultats.has(k)) throw new Error("duplicate key value violates unique constraint resultats_commande_id_version_key");
      if (!r.chemin.startsWith(`${r.entrepriseId}/${r.commandeId}/`)) throw new Error("check constraint resultats chemin");
      const { contenu, ...reste } = r;
      if ((r.qcStatut === "termine") !== (typeof r.controle.decision === "string")) throw new Error("controle_incoherent");
      resultats.set(k, { ...reste, octets: contenu.byteLength, derogation: false });
    },
    publierResultats: async (commandeId) => { let n = 0; for (const r of resultats.values()) if (r.commandeId === commandeId && !r.visibleClient) { r.visibleClient = true; n++; } return n; },
    decisionsRecues: async () => [...decisions.values()].filter((d) => d.statut === "recue"),
    estAdminPlateforme: async (u) => admins.has(u),
    peutDecider: async (u, e) => ["proprietaire", "approbateur"].includes(membres.get(`${e}|${u}`) ?? ""),
    marquerDecision: async (id, statut, motif) => { Object.assign(decisions.get(id)!, { statut, motif }); },
    paiementConfirme: async (commandeId) => paiementsConfirmes.has(commandeId),
    contactsClient: async (e) => contacts.get(e) ?? [],
    ajouterNotification: async (n) => {
      if (notifications.has(n.cleDedup)) return false;
      notifications.set(n.cleDedup, { ...n, id: randomUUID(), tentatives: 0, statut: "a_envoyer", prochaineTentative: new Date(0).toISOString() });
      return true;
    },
    notificationsAEnvoyer: async (t) => [...notifications.values()].filter((n) => (n.statut === "a_envoyer" || n.statut === "echec") && n.prochaineTentative <= t),
    marquerNotification: async (id, maj) => {
      const n = [...notifications.values()].find((x) => x.id === id)!;
      Object.assign(n, maj, maj.prochaineTentative ? {} : { prochaineTentative: n.prochaineTentative });
    },
    journaliser: async (e) => { journal.push({ action: e.action, objetId: e.objetId, details: e.details }); },
  };

  /** Ce que ferait le déclencheur SQL `decisions_controler` : une seule décision active par validation. */
  const deciderSurSite = (d: Omit<DecisionSite, "id" | "creeLe" | "entrepriseId" | "commandeId">) => {
    const v = validations.get(d.validationId)!;
    if ([...decisions.values()].some((x) => x.validationId === d.validationId && x.statut !== "rejetee")) throw new Error("duplicate key decisions_une_active_idx");
    const nd = { ...d, id: randomUUID(), creeLe: new Date().toISOString(), entrepriseId: v.entrepriseId, commandeId: v.commandeId, statut: "recue" as const };
    decisions.set(nd.id, nd);
    return nd;
  };
  const ajouterCommande = (c: Partial<CommandeSite> & Pick<CommandeSite, "entrepriseId" | "entrepriseSlug" | "objectif" | "brief" | "parametres">) => {
    const nc: CommandeSite = { id: randomUUID(), entrepriseNom: c.entrepriseSlug, serviceId: "motion-design", statut: "a_transmettre", dotendiCommandeId: null, dotendiMissionId: null, tentativesTransmission: 0, test: true, creeLe: new Date(Date.now() - 120_000).toISOString(), ...c };
    commandes.set(nc.id, nc);
    return nc;
  };
  return { envoiEchoue, paiementsConfirmes, contacts, notifications, depot, commandes, missions, evenements, validations, resultats, decisions, journal, admins, membres, transmissions, deciderSurSite, ajouterCommande };
};
