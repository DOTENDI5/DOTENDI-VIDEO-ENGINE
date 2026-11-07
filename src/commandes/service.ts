// Commandes : point d'entrée de l'orchestrateur central. Une commande (contrat « dotendi.commande/1 ») est validée,
// identifiée, enregistrée, routée vers le manager du service demandé, puis confiée au noyau des missions (mission de
// pilotage). Son statut est DÉDUIT de la mission et enregistré à chaque changement : la commande ne duplique ni les baux,
// ni les reprises, ni l'idempotence du noyau, elle les réutilise.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { DOSSIER_ID } from "../creatif/schemas.ts";
import { carteCerveau } from "../missions/cerveaux.ts";
import { PLANS, type Mission } from "../missions/modele.ts";
import { avecVerrouFichier, creerMission, ecrireAtomique, lireMission } from "../missions/service.ts";
import { UserError, WORKSPACE } from "../server/paths.ts";

export const CONTRAT_COMMANDE = "dotendi.commande/1";
/** Origine imposée par le workflow 08 à toute commande reçue par son webhook (exposé sur Internet). */
export const ORIGINE_PUBLIQUE = "site-public";

/** Service → manager et plan de pilotage. Un service sans plan, ou dont le manager est indisponible, n'est pas ouvert. */
export const SERVICES = {
  "motion-design": { manager: "mg-motion-design", plan: "commande-motion-design" },
  "montage-video": { manager: "mg-montage-video", plan: null },
  graphisme: { manager: "mg-graphisme", plan: null },
} as const satisfies Record<string, { manager: string; plan: string | null }>;
export type Service = keyof typeof SERVICES;

const texte = (max: number) => z.string().trim().min(1).max(max);
export const CommandeSchema = z.object({
  contrat: z.literal(CONTRAT_COMMANDE),
  client: z.object({ id: z.string().regex(DOSSIER_ID, "identifiant client : minuscules, chiffres et tirets (3 à 60)"), nom: texte(120) }),
  service: z.enum(Object.keys(SERVICES) as [Service, ...Service[]]),
  objectif: texte(200),
  brief: texte(4000),
  /** Paramètres propres au service (motion design : styleId, texte, format, dureeSec, couleurs…). */
  parametres: z.record(z.string(), z.unknown()).default({}),
  cleIdempotence: z.string().trim().min(8).max(120).optional(),
  /** Commande de test : identifiable dans tous les journaux. */
  test: z.boolean().default(false),
  origine: z.string().trim().min(1).max(60).default("inconnue"),
});
export type DemandeCommande = z.infer<typeof CommandeSchema>;

export const STATUTS_COMMANDE = ["validee", "service_indisponible", "transmise", "chez_le_manager", "planifiee", "a_completer", "refusee_par_manager", "en_production", "controle_qualite", "attente_validation", "livree", "terminee", "bloquee", "annulee", "erreur"] as const;
export type StatutCommande = (typeof STATUTS_COMMANDE)[number];

/** Production, contrôle et décisions en cours : copie lisible de la mission (qui reste la source de vérité). */
type ResultatProduction = {
  video: string | null;
  simule: boolean;
  tentatives: number;
  erreurs: { code: string; message: string; tentative: number | null }[];
  controle: { decision: string; echecs: string[]; reussis: number; blocagesLivraison: string[] } | null;
  validationEnAttente: { id: string; type: string; question: string; options: string[] } | null;
  decisions: { type: string; choix: string; decideur: string; le: string }[];
  livraison: { fichier: string; le: string } | null;
};
type ResultatManager = { decision: string; verifications: unknown[]; manquants: string[]; distribution: unknown[]; capacite: unknown; estimation: unknown; plan: unknown; simule: boolean; etapeTentatives: number };
export type Commande = DemandeCommande & {
  version: 1;
  id: string;
  cleIdempotence: string;
  manager: string;
  statut: StatutCommande;
  raison: string | null;
  missionId: string | null;
  resultatManager: ResultatManager | null;
  resultatProduction?: ResultatProduction | null;
  creeLe: string;
  majLe: string;
};

export const racineCommandes = () => process.env.DOTENDI_COMMANDES_DIR ?? path.join(WORKSPACE, "commandes");
const dossier = (id: string) => path.join(racineCommandes(), id);
const fichier = (id: string) => path.join(dossier(id), "commande.json");
const maintenant = () => new Date().toISOString();
const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "client";

/** Historique de la commande (append-only) et journal global. */
const journaliser = (c: Pick<Commande, "id" | "test">, type: string, nature: "fait" | "erreur", details: Record<string, unknown>) => {
  const e = { le: maintenant(), commandeId: c.id, test: c.test, type, nature, details };
  appendFileSync(path.join(dossier(c.id), "evenements.jsonl"), `${JSON.stringify(e)}\n`, "utf8");
  appendFileSync(path.join(racineCommandes(), "journal.jsonl"), `${JSON.stringify(e)}\n`, "utf8");
};

export const lireCommande = (id: string): Commande => {
  if (!DOSSIER_ID.test(id) || !existsSync(fichier(id))) throw new UserError(`Commande introuvable : ${id}`, 404);
  return JSON.parse(readFileSync(fichier(id), "utf8")) as Commande;
};

/**
 * Réception d'une commande : validation (refus consigné dans refus.jsonl, aucune commande créée), identifiant unique,
 * enregistrement idempotent, détermination du service et du manager, création de la mission de pilotage.
 */
export const creerCommande = async (raw: unknown): Promise<{ commande: Commande; deja: boolean }> => {
  mkdirSync(racineCommandes(), { recursive: true });
  const p = CommandeSchema.safeParse(raw);
  if (!p.success) {
    const erreurs = p.error.issues.map((i) => `${i.path.join(".") || "commande"} : ${i.message}`);
    appendFileSync(path.join(racineCommandes(), "refus.jsonl"), `${JSON.stringify({ le: maintenant(), erreurs, test: (raw as { test?: unknown })?.test === true })}\n`, "utf8");
    throw new UserError(`Commande invalide (${CONTRAT_COMMANDE}) : ${erreurs.join(" ; ")}`, 400);
  }
  const d = p.data;
  // Commande venue d'Internet (origine imposée par le workflow 08) : aucun fichier local ne peut être désigné, sinon
  // une commande pourrait faire apparaître dans sa vidéo un média d'un autre client présent dans le projet.
  const medias = Array.isArray(d.parametres.medias) ? (d.parametres.medias as { chemin?: unknown }[]) : [];
  const locaux = medias.filter((m) => m?.chemin !== "auto");
  if (d.origine === ORIGINE_PUBLIQUE && locaux.length) {
    const erreur = `médias : une commande publique ne peut pas désigner de fichier local (${locaux.length} refusé(s)) ; seule la musique « auto » est acceptée.`;
    appendFileSync(path.join(racineCommandes(), "refus.jsonl"), `${JSON.stringify({ le: maintenant(), erreurs: [erreur], test: d.test, origine: d.origine })}\n`, "utf8");
    throw new UserError(`Commande invalide (${CONTRAT_COMMANDE}) : ${erreur}`, 400);
  }
  const cle = d.cleIdempotence ?? createHash("sha256").update(JSON.stringify([d.service, d.client.id, d.objectif, d.brief, d.parametres])).digest("hex").slice(0, 24);
  const creee = await avecVerrouFichier(path.join(racineCommandes(), ".verrou-creation"), () => {
    const index = path.join(racineCommandes(), "index-idempotence.json");
    const table = existsSync(index) ? (JSON.parse(readFileSync(index, "utf8")) as Record<string, string>) : {};
    if (table[cle] && existsSync(fichier(table[cle]))) return { commande: lireCommande(table[cle]), deja: true };
    const le = maintenant();
    const id = `cmd-${le.slice(0, 10).replace(/-/g, "")}-${slug(d.client.id)}-${randomBytes(3).toString("hex")}`;
    const c: Commande = { ...d, version: 1, id, cleIdempotence: cle, manager: SERVICES[d.service].manager, statut: "validee", raison: null, missionId: null, resultatManager: null, creeLe: le, majLe: le };
    mkdirSync(dossier(id), { recursive: true });
    ecrireAtomique(fichier(id), JSON.stringify(c, null, 1));
    table[cle] = id;
    ecrireAtomique(index, JSON.stringify(table, null, 1));
    journaliser(c, "commande_validee", "fait", { contrat: CONTRAT_COMMANDE, client: d.client.id, service: d.service, origine: d.origine });
    return { commande: c, deja: false };
  });
  if (creee.deja) return { commande: await synchroniser(creee.commande.id), deja: true };
  return { commande: await transmettre(creee.commande.id), deja: false };
};

/** Route la commande vers son manager : mission de pilotage, ou « service indisponible » (sans mission). */
const transmettre = (id: string) =>
  avecVerrouFichier(path.join(dossier(id), ".verrou"), async () => {
    const c = lireCommande(id);
    if (c.statut !== "validee") return c;
    const service = SERVICES[c.service];
    const carte = carteCerveau(service.manager);
    journaliser(c, "service_determine", "fait", { service: c.service, manager: service.manager, statutManager: carte.statut });
    const enregistrer = (x: Partial<Commande>) => {
      Object.assign(c, x, { majLe: maintenant() });
      ecrireAtomique(fichier(id), JSON.stringify(c, null, 1));
      return c;
    };
    if (!service.plan || !PLANS[service.plan] || carte.statut === "indisponible") {
      const raison = `Manager ${service.manager} indisponible : ${carte.raisonStatut}`;
      journaliser(c, "service_indisponible", "fait", { raison });
      return enregistrer({ statut: "service_indisponible", raison });
    }
    try {
      const { mission } = await creerMission({ typeProduction: service.plan, objectif: c.objectif, demande: c.brief, parametres: { commandeId: c.id, service: c.service, client: c.client, production: c.parametres }, cleIdempotence: `commande:${c.id}` });
      journaliser(c, "transmise_au_manager", "fait", { missionId: mission.id, manager: service.manager, plan: service.plan });
      return enregistrer({ statut: "transmise", missionId: mission.id });
    } catch (e) {
      journaliser(c, "transmission_echouee", "erreur", { message: (e as Error).message });
      enregistrer({ statut: "erreur", raison: (e as Error).message });
      throw e;
    }
  });

/** Statut de la commande déduit de sa mission (manager, puis production, contrôle, validations, livraison). */
export const statutDepuisMission = (m: Mission): { statut: StatutCommande; resultat: ResultatManager | null; production: ResultatProduction | null } => {
  const e = m.etapes.find((x) => x.id === "manager");
  const prod = m.etapes.find((x) => x.id === "motion-design");
  const ctrl = m.etapes.find((x) => x.id === "controle-motion");
  const s = e?.sortie as Omit<ResultatManager, "simule" | "etapeTentatives"> | null | undefined;
  const resultat: ResultatManager | null = e?.statut === "terminee" && s ? { decision: s.decision, verifications: s.verifications, manquants: s.manquants, distribution: s.distribution, capacite: s.capacite, estimation: s.estimation, plan: s.plan, simule: e.simule, etapeTentatives: e.tentatives } : null;
  const q = ctrl?.statut === "terminee" ? (ctrl.sortie as { decision: string; controles: { id: string; ok: boolean }[]; blocagesLivraison: string[] }) : null;
  const attente = m.validations.find((v) => v.statut === "en_attente" || v.statut === "expiree");
  const production: ResultatProduction | null = prod && (prod.tentatives > 0 || m.validations.length) ? {
    video: m.resultatFinal?.fichier ?? null, simule: prod.simule, tentatives: prod.tentatives,
    erreurs: [...prod.erreurs, ...(ctrl?.erreurs ?? [])].map((x) => ({ code: x.code, message: x.message, tentative: x.tentative })),
    controle: q ? { decision: q.decision, echecs: q.controles.filter((x) => !x.ok).map((x) => x.id), reussis: q.controles.filter((x) => x.ok).length, blocagesLivraison: q.blocagesLivraison } : null,
    validationEnAttente: attente ? { id: attente.id, type: attente.type, question: attente.question, options: attente.options } : null,
    decisions: m.validations.filter((v) => v.decision).map((v) => ({ type: v.type, choix: v.decision!.choix, decideur: v.decision!.decideur, le: v.decision!.le })),
    livraison: m.livraison,
  } : null;
  const avec = (statut: StatutCommande) => ({ statut, resultat, production });
  if (m.statut === "annulee" || (m.statut === "archivee" && m.validations.some((v) => v.decision?.choix === "abandonner"))) return avec("annulee");
  if (m.statut === "archivee") return avec("terminee");
  if (!e || e.statut === "echouee") return avec("bloquee");
  if (e.statut === "en_cours") return avec("chez_le_manager");
  if (!resultat) return avec(m.statut === "bloquee" ? "bloquee" : "transmise");
  if (resultat.decision === "incomplet") return avec("a_completer");
  if (resultat.decision === "refuse") return avec("refusee_par_manager");
  if (!prod) return avec("planifiee"); // plan de pilotage seul : rien n'est produit
  if (m.livraison) return avec("livree");
  const parEtat: Partial<Record<Mission["statut"], StatutCommande>> = { bloquee: "bloquee", attente_validation: "attente_validation", approuvee: "attente_validation", controle_qualite: "controle_qualite", livree: "livree" };
  return avec(parEtat[m.statut] ?? "en_production");
};

/** Relit la mission et enregistre le nouveau statut et le résultat du manager s'ils ont changé (idempotent). */
export const synchroniser = async (id: string) => {
  // Existence vérifiée AVANT le verrou : le verrou se prend dans le dossier de la commande (404, pas ENOENT).
  lireCommande(id);
  return avecVerrouFichier(path.join(dossier(id), ".verrou"), () => {
    const c = lireCommande(id);
    if (!c.missionId) return c;
    const { statut, resultat, production } = statutDepuisMission(lireMission(c.missionId));
    if (statut === c.statut && JSON.stringify(resultat) === JSON.stringify(c.resultatManager) && JSON.stringify(production) === JSON.stringify(c.resultatProduction ?? null)) return c;
    if (resultat && !c.resultatManager) journaliser(c, "resultat_manager_enregistre", "fait", { decision: resultat.decision, manquants: resultat.manquants.length, distribution: resultat.distribution.length, simule: resultat.simule });
    if (statut !== c.statut) journaliser(c, "statut_change", "fait", { de: c.statut, vers: statut, decisionManager: resultat?.decision ?? null });
    if (production?.video && !c.resultatProduction?.video) journaliser(c, "rendu_recupere", "fait", { video: production.video, simule: production.simule, tentatives: production.tentatives });
    if (production?.controle && !c.resultatProduction?.controle) journaliser(c, "controle_enregistre", "fait", { decision: production.controle.decision, echecs: production.controle.echecs });
    for (const d of production?.decisions.slice(c.resultatProduction?.decisions.length ?? 0) ?? []) journaliser(c, "decision_humaine_enregistree", "fait", d);
    if (production && production.erreurs.length > (c.resultatProduction?.erreurs.length ?? 0)) journaliser(c, "erreur_production", "erreur", { erreurs: production.erreurs.slice(c.resultatProduction?.erreurs.length ?? 0) });
    Object.assign(c, { statut, resultatManager: resultat, resultatProduction: production, majLe: maintenant() });
    ecrireAtomique(fichier(id), JSON.stringify(c, null, 1));
    return c;
  });
};

export const evenementsCommande = (id: string) => {
  lireCommande(id);
  const f = path.join(dossier(id), "evenements.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>) : [];
};

export const listeCommandes = () =>
  existsSync(racineCommandes())
    ? readdirSync(racineCommandes(), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(fichier(d.name))).map((d) => {
      const c = lireCommande(d.name);
      return { id: c.id, client: c.client.id, service: c.service, statut: c.statut, missionId: c.missionId, test: c.test, creeLe: c.creeLe, majLe: c.majLe };
    })
    : [];
