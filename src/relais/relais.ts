// Relais local DOTENDI ↔ base client. Une « passe » : (1) reprend les commandes que le site n'a pas pu transmettre,
// (2) synchronise statuts, missions, événements, validations et rendus, (3) applique les décisions humaines après une
// seconde vérification, (4) contrôle la cohérence. Chaque opération est idempotente : une passe interrompue se refait
// sans doublon. Le relais tourne SUR le PC : il agit avec l'autorité humaine locale, que ni le site ni n8n ne possèdent.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { controleDeVersion, ETAPE_RENDU, type EtatControle, type MissionLue } from "./controle-qualite.ts";
import { missionMiroir, statutSite, TERMINAUX_SITE, validationSite } from "./correspondance.ts";
import type { CommandeSite, DecisionSite, Depot, Destinataire, EvenementSite } from "./depot.ts";
import { incidentsCroises, type InfoN8n } from "./n8n.ts";
import { envoyerEnAttente, notification, type Expediteur } from "./notifications.ts";

/** Ce que le relais utilise du noyau DOTENDI (implémentation réelle : `dotendiLocal`). */
export interface Dotendi {
  creerCommande(raw: unknown): Promise<{ commande: { id: string; missionId: string | null; statut: string } }>;
  synchroniser(commandeId: string): Promise<{ id: string; statut: string; missionId: string | null; resultatProduction?: { video: string | null; controle: unknown } | null }>;
  evenementsCommande(commandeId: string): { le: string; type: string; nature: string; details: Record<string, unknown> }[];
  lireMission(missionId: string): { id: string; statut: string; etapes: { id: string; statut: string; tentatives: number; simule: boolean }[]; portes: { id: string; type: string; statut: string }[]; validations: { id: string; type: string; question: string; options: string[]; statut: string; echeance: string; decision: { choix: string } | null }[]; couts: Record<string, number> };
  decider(missionId: string, validationId: string, d: { choix: string; commentaire: string; decideur: string; parametres?: Record<string, unknown> }): Promise<unknown>;
  reveiller(missionId: string): Promise<unknown>;
  /** État du contrôle qualité de la version n (tentative n du rendu), lié au fichier réellement examiné. */
  controleDeVersion(missionId: string, version: number): EtatControle;
}

export type BilanPasse = { transmises: number; refusees: number; synchronisees: number; evenements: number; validationsOuvertes: number; resultatsDeposes: number; controlesCompletes: number; decisions: { appliquees: number; rejetees: number; reportees: number }; divergences: number; incidents: number; notifications: { creees: number; envoyees: number; echecs: number; abandonnees: number; enAttenteSansFournisseur: number }; erreurs: string[] };

const statutHttp = (e: unknown) => (e as { status?: number }).status ?? 0;
/** Erreur définitive (refus métier) : 4xx du noyau ; tout le reste est provisoire et sera retenté à la passe suivante. */
const definitive = (e: unknown) => { const s = statutHttp(e); return s >= 400 && s < 500 && s !== 409; };

export type OptionsRelais = {
  depot: Depot;
  dotendi: Dotendi;
  delaiSecoursMs?: number;
  maintenant?: () => number;
  /** Destinataires DOTENDI des e-mails (administrateurs du pilote). */
  administrateurs?: Destinataire[];
  /** Adresse publique du site, pour les liens des e-mails (jamais un lien d'approbation directe). */
  urlSite?: string;
  /** Lecture des exécutions n8n (contrôle croisé) ; absent = contrôle désactivé. */
  lireN8n?: (missionId: string, depuis: string) => Promise<InfoN8n>;
  /** Fournisseur d'e-mails ; absent = notifications laissées en attente (rien n'est prétendu envoyé). */
  expediteur?: Expediteur | null;
};

export const creerRelais = (o: OptionsRelais) => {
  const { depot, dotendi } = o;
  const maintenant = o.maintenant ?? Date.now;
  const admins = o.administrateurs ?? [];
  const urlSite = (o.urlSite ?? "").replace(/\/$/, "");
  const notifier = async (b: BilanPasse, n: Parameters<Depot["ajouterNotification"]>[0]) => { if (await depot.ajouterNotification(n)) b.notifications.creees++; };

  /** 1. Commande créée sur le site mais non reçue par 08 : transmise ici, avec la même clé (= identifiant de commande du site). */
  const transmettre = async (c: CommandeSite, b: BilanPasse) => {
    try {
      const r = await dotendi.creerCommande({
        contrat: "dotendi.commande/1", client: { id: c.entrepriseSlug, nom: c.entrepriseNom }, service: c.serviceId,
        objectif: c.objectif, brief: c.brief, parametres: c.parametres, cleIdempotence: `site-${c.id}`, test: c.test, origine: "site-public",
      });
      await depot.marquerTransmission(c.id, { ok: true, dotendiCommandeId: r.commande.id, dotendiMissionId: r.commande.missionId, statut: statutSite(r.commande.statut) });
      await depot.journaliser({ action: "commande_transmise_par_relais", objetType: "commande", objetId: c.id, entrepriseId: c.entrepriseId, details: { dotendiCommandeId: r.commande.id } });
      b.transmises++;
    } catch (e) {
      const def = definitive(e);
      await depot.marquerTransmission(c.id, { ok: false, definitif: def, erreur: (e as Error).message.slice(0, 300) });
      if (def) b.refusees++;
      else b.erreurs.push(`transmission ${c.id} : ${(e as Error).message}`);
    }
  };

  /** 2. État de production → base client. DOTENDI fait foi : le site ne peut jamais annoncer « terminée » avant lui. */
  const synchroniser = async (c: CommandeSite, b: BilanPasse) => {
    if (!c.dotendiCommandeId) return;
    const cmd = await dotendi.synchroniser(c.dotendiCommandeId);
    const m = cmd.missionId ? dotendi.lireMission(cmd.missionId) : null;
    const statut = statutSite(cmd.statut);
    if (statut !== c.statut) {
      if (TERMINAUX_SITE.has(c.statut) && !TERMINAUX_SITE.has(statut)) {
        b.divergences++;
        await depot.journaliser({ action: "divergence_corrigee", objetType: "commande", objetId: c.id, entrepriseId: c.entrepriseId, details: { site: c.statut, dotendi: statut } });
      }
    }
    await depot.ecrireEtat(c.id, { statut, mission: m ? missionMiroir(m) : null });
    // Événements : identifiant d'origine = commande DOTENDI + rang dans son historique (append-only) → jamais en double.
    const evts: EvenementSite[] = dotendi.evenementsCommande(cmd.id).map((e, i) => ({
      commandeId: c.id, entrepriseId: c.entrepriseId, type: e.type, nature: e.nature === "erreur" ? "erreur" : e.type.startsWith("decision") ? "decision_humaine" : "fait",
      acteur: "dotendi", details: Object.fromEntries(Object.entries(e.details ?? {}).filter(([k]) => !/video|fichier|chemin|missionId|decideur/i.test(k))), sourceId: `${cmd.id}#${i}`, le: e.le,
    }));
    b.evenements += await depot.ajouterEvenements(evts);
    if (!m) { b.synchronisees++; return; }
    // Rendus AVANT les validations : une validation de résultat ou de livraison désigne la version qu'elle examine.
    // Une version = une tentative de rendu ; visible du client seulement après la validation interne. Le QC est déposé
    // avec la version s'il est terminé pour CE rendu ; sinon la version porte « en_attente » (ou « erreur ») et le QC est
    // complété par une passe ultérieure (reprise), conditionnellement à l'empreinte du fichier, jamais réécrit ensuite.
    const prod = m.etapes.find((e) => e.id === ETAPE_RENDU);
    const video = cmd.resultatProduction?.video ?? null;
    const interneValidee = m.portes.find((p) => p.type === "resultat")?.statut === "franchie";
    const versions = await depot.versions(c.id);
    const journalQc = (version: number, action: string, details: Record<string, unknown>) => depot.journaliser({ action, objetType: "commande", objetId: c.id, entrepriseId: c.entrepriseId, details: { version, ...details } });
    let versionCourante: number | null = null;
    if (prod && prod.statut === "terminee" && video && existsSync(video) && !prod.simule) {
      const version = prod.tentatives;
      versionCourante = version;
      if (!versions.some((x) => x.version === version)) {
        const lu = dotendi.controleDeVersion(m.id, version);
        const qc: EtatControle = lu.video && path.resolve(lu.video) === path.resolve(video) ? lu : { etat: "en_attente", video, raison: "rendu_non_correspondant" };
        const contenu = new Uint8Array(readFileSync(video));
        await depot.deposerResultat({ commandeId: c.id, entrepriseId: c.entrepriseId, version, chemin: `${c.entrepriseId}/${c.id}/v${version}.mp4`, contenu, typeMime: "video/mp4", sha256: createHash("sha256").update(contenu).digest("hex"), controle: qc.etat === "termine" ? qc.controle : {}, qcStatut: qc.etat, visibleClient: interneValidee });
        b.resultatsDeposes++;
        if (qc.etat !== "termine") await journalQc(version, qc.etat === "erreur" ? "controle_qualite_en_erreur" : "controle_qualite_en_attente", { raison: qc.raison });
      }
    }
    // Reprise : toute version déjà déposée dont le QC n'est pas terminé (QC arrivé après le rendu, passe interrompue,
    // ancienne version) est complétée dès que son QC existe — avec le résultat de SA tentative de contrôle.
    for (const ver of versions.filter((x) => x.qcStatut !== "termine")) {
      const qc = dotendi.controleDeVersion(m.id, ver.version);
      if (qc.etat === "en_attente" || qc.etat === ver.qcStatut) continue;
      if (!qc.video || !existsSync(qc.video)) { b.erreurs.push(`contrôle ${c.id} v${ver.version} : fichier du rendu introuvable`); continue; }
      const sha = createHash("sha256").update(new Uint8Array(readFileSync(qc.video))).digest("hex");
      if (sha !== ver.sha256) {
        b.erreurs.push(`contrôle ${c.id} v${ver.version} : rendu différent de la version déposée`);
        await journalQc(ver.version, "controle_qualite_rendu_divergent", {});
        continue;
      }
      if (await depot.completerControle(c.id, ver.version, sha, qc.etat === "termine" ? { qcStatut: "termine", controle: qc.controle } : { qcStatut: "erreur", controle: {} })) {
        b.controlesCompletes++;
        await journalQc(ver.version, qc.etat === "termine" ? "controle_qualite_complete" : "controle_qualite_en_erreur", qc.etat === "termine" ? { decision: qc.controle.decision, echecs: qc.controle.echecs } : { raison: qc.raison });
      }
    }
    if (interneValidee) await depot.publierResultats(c.id);
    // Validations : ouvertes côté client si en attente chez DOTENDI ; fermées sinon.
    const existantes = await depot.validationsDe(c.id);
    for (const v of m.validations) {
      const deja = existantes.find((x) => x.dotendiValidationId === v.id);
      if (v.statut === "en_attente" || v.statut === "expiree") {
        if (!deja) {
          const nv = validationSite(v, c.id, c.entrepriseId);
          if (nv) {
            await depot.ouvrirValidation({ ...nv, resultatVersion: nv.type === "blocage" ? null : versionCourante });
            b.validationsOuvertes++;
            const ctx = { commandeId: c.id, entrepriseId: c.entrepriseId, entrepriseNom: c.entrepriseNom, objectif: c.objectif, urlSite };
            const q = cmd.resultatProduction?.controle as { decision?: string; echecs?: string[] } | null | undefined;
            if (nv.destinataire === "client") for (const a of await depot.contactsClient(c.entrepriseId)) await notifier(b, notification("resultat_disponible", ctx, a, `${v.id}:resultat_disponible`));
            else if (nv.type === "resultat") for (const a of admins) await notifier(b, notification("validation_interne", ctx, a, `${v.id}:validation_interne`, { controle: q?.decision ? `${q.decision}${q.echecs?.length ? ` (en échec : ${q.echecs.join(", ")})` : ""}` : "non disponible" }));
            else for (const a of admins) await notifier(b, notification("intervention_requise", ctx, a, `${v.id}:intervention_requise`, { question: v.question.slice(0, 400) }));
          }
        }
      } else if (deja && deja.statut === "en_attente") await depot.fermerValidation(v.id, v.statut as "decidee" | "obsolete");
    }
    if (o.lireN8n) {
      const info = await o.lireN8n(m.id, new Date(maintenant() - 24 * 3600_000).toISOString());
      for (const inc of incidentsCroises(m as unknown as Parameters<typeof incidentsCroises>[0], info, maintenant())) {
        b.incidents++;
        await depot.journaliser({ action: `incident_${inc.type}`, objetType: "commande", objetId: c.id, entrepriseId: c.entrepriseId, details: { message: inc.message } });
        const ctx = { commandeId: c.id, entrepriseId: c.entrepriseId, entrepriseNom: c.entrepriseNom, objectif: c.objectif, urlSite };
        for (const a of admins) await notifier(b, notification("incident", ctx, a, inc.cle, { message: inc.message }));
      }
    }
    b.synchronisees++;
  };

  /** 3. Décision humaine : revérifiée ici (la base l'a déjà contrôlée), puis appliquée au noyau avec l'autorité locale. */
  const appliquer = async (d: DecisionSite, b: BilanPasse) => {
    const rejeter = async (motif: string) => {
      await depot.marquerDecision(d.id, "rejetee", motif);
      await depot.journaliser({ action: "decision_rejetee", objetType: "decision", objetId: d.id, entrepriseId: d.entrepriseId, details: { motif } });
      b.decisions.rejetees++;
    };
    const v = await depot.validationParId(d.validationId);
    if (!v || v.entrepriseId !== d.entrepriseId || v.commandeId !== d.commandeId) return rejeter("validation_incoherente");
    const autorise = v.destinataire === "dotendi" ? await depot.estAdminPlateforme(d.auteur) : await depot.peutDecider(d.auteur, v.entrepriseId);
    if (!autorise) return rejeter("auteur_non_autorise");
    const c = await depot.commandeParId(d.commandeId);
    if (!c?.dotendiMissionId) return rejeter("mission_inconnue");
    const m = dotendi.lireMission(c.dotendiMissionId);
    const dv = m.validations.find((x) => x.id === v.dotendiValidationId);
    if (!dv) return rejeter("validation_absente_de_dotendi");
    if (dv.statut === "decidee") {
      // Rejeu après une interruption (décision appliquée mais non marquée) : même choix → déjà appliquée, sinon refus.
      if (dv.decision?.choix === d.choix) { await depot.marquerDecision(d.id, "appliquee"); b.decisions.appliquees++; return; }
      return rejeter("deja_decidee_autrement");
    }
    if (dv.statut === "obsolete") return rejeter("validation_remplacee");
    if (!dv.options.includes(d.choix)) return rejeter("choix_non_permis");
    if (d.choix === "livrer" && !(await depot.paiementConfirme(d.commandeId))) return rejeter("paiement_non_confirme");
    // QC obligatoire avant une validation interne normale et avant une livraison (revérifié dans DOTENDI, source de
    // vérité). Seule exception : une dérogation explicite de l'administrateur (sur la décision, ou déjà enregistrée sur
    // la version par la base), journalisée ici.
    let derogation = false;
    if ((d.choix === "approuver" && v.type === "resultat") || d.choix === "livrer") {
      const ver = (await depot.versions(d.commandeId)).at(-1);
      const qc = ver ? dotendi.controleDeVersion(c.dotendiMissionId, ver.version) : null;
      if (qc?.etat !== "termine") {
        derogation = (d.choix === "approuver" && d.derogationQc === true && v.destinataire === "dotendi") || (d.choix === "livrer" && ver?.derogation === true);
        if (!derogation) return rejeter("controle_qualite_non_termine");
      }
    } else if (d.derogationQc) return rejeter("derogation_non_permise");
    try {
      await dotendi.decider(c.dotendiMissionId, dv.id, { choix: d.choix, commentaire: d.commentaire, decideur: `${d.canal}:${d.auteur}`, ...(d.parametres ? { parametres: d.parametres } : {}) });
    } catch (e) {
      if (definitive(e)) return rejeter(`refus_dotendi: ${(e as Error).message.slice(0, 200)}`);
      b.decisions.reportees++;
      b.erreurs.push(`décision ${d.id} : ${(e as Error).message}`);
      return; // reste « recue » : nouvel essai à la passe suivante
    }
    await depot.marquerDecision(d.id, "appliquee");
    await depot.journaliser({ action: "decision_appliquee", objetType: "decision", objetId: d.id, entrepriseId: d.entrepriseId, details: { choix: d.choix, canal: d.canal } });
    if (derogation) await depot.journaliser({ action: "derogation_controle_qualite_appliquee", objetType: "decision", objetId: d.id, entrepriseId: d.entrepriseId, details: { choix: d.choix, auteur: d.auteur, motif: d.commentaire.slice(0, 300) } });
    b.decisions.appliquees++;
    // n8n reprend le workflow ; s'il est arrêté, sa surveillance reprendra la mission (rien n'est perdu).
    await dotendi.reveiller(c.dotendiMissionId).catch(() => undefined);
    await synchroniser({ ...c, statut: c.statut }, b).catch((e) => b.erreurs.push(`resynchronisation ${c.id} : ${(e as Error).message}`));
  };

  const passe = async (): Promise<BilanPasse> => {
    const b: BilanPasse = { transmises: 0, refusees: 0, synchronisees: 0, evenements: 0, validationsOuvertes: 0, resultatsDeposes: 0, controlesCompletes: 0, decisions: { appliquees: 0, rejetees: 0, reportees: 0 }, divergences: 0, incidents: 0, notifications: { creees: 0, envoyees: 0, echecs: 0, abandonnees: 0, enAttenteSansFournisseur: 0 }, erreurs: [] };
    const avant = new Date(maintenant() - (o.delaiSecoursMs ?? 60_000)).toISOString();
    for (const c of await depot.commandesATransmettre(avant)) await transmettre(c, b);
    for (const d of await depot.decisionsRecues()) await appliquer(d, b).catch((e) => b.erreurs.push(`décision ${d.id} : ${(e as Error).message}`));
    // Commandes actives + commandes terminées dont une version attend encore son QC (reprise, sans doublon).
    const actives = await depot.commandesActives();
    const aReprendre = (await depot.commandesAvecControleEnAttente()).filter((x) => !actives.some((a) => a.id === x.id));
    for (const c of [...actives, ...aReprendre]) await synchroniser(c, b).catch((e) => b.erreurs.push(`synchronisation ${c.id} : ${(e as Error).message}`));
    const envoi = await envoyerEnAttente(depot, o.expediteur ?? null, maintenant()).catch((e) => { b.erreurs.push(`notifications : ${(e as Error).message}`); return null; });
    if (envoi) Object.assign(b.notifications, { envoyees: envoi.envoyees, echecs: envoi.echecs, abandonnees: envoi.abandonnees, enAttenteSansFournisseur: envoi.enAttenteSansFournisseur });
    return b;
  };

  return { passe };
};

/** Implémentation réelle : le noyau DOTENDI de ce poste (mêmes fonctions que l'API locale, autorité humaine locale). */
export const dotendiLocal = async (): Promise<Dotendi> => {
  const C = await import("../commandes/service.ts");
  const S = await import("../missions/service.ts");
  const R = await import("../missions/reveil.ts");
  return {
    creerCommande: (raw) => C.creerCommande(raw),
    synchroniser: (id) => C.synchroniser(id),
    evenementsCommande: (id) => C.evenementsCommande(id) as ReturnType<Dotendi["evenementsCommande"]>,
    lireMission: (id) => S.lireMission(id) as unknown as ReturnType<Dotendi["lireMission"]>,
    decider: (missionId, validationId, d) => S.decider(missionId, validationId, d),
    reveiller: (missionId) => R.signalerReprise(missionId),
    controleDeVersion: (missionId, version) => {
      const json = (f: string): Record<string, unknown> | null => { try { return JSON.parse(readFileSync(f, "utf8")) as Record<string, unknown>; } catch { return null; } };
      const evts = S.evenementsMission(missionId);
      return controleDeVersion(S.lireMission(missionId) as unknown as MissionLue, version, {
        tentativesAcceptees: (etapeId) => evts.filter((e) => e.type === "etape_terminee" && (e.details as { etapeId?: string }).etapeId === etapeId).map((e) => Number((e.details as { tentative?: number }).tentative)),
        videoExaminee: (etapeId, t) => { const v = (json(path.join(S.espaceEtape(missionId, etapeId, t), "tache.json"))?.entree as { production?: { video?: unknown } } | undefined)?.production?.video; return typeof v === "string" ? v : null; },
        sortie: (etapeId, t) => json(path.join(S.espaceEtape(missionId, etapeId, t), "resultat.json"))?.sortie ?? null,
      });
    },
  };
};
