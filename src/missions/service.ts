// Noyau des missions : seul composant qui MODIFIE une mission. Chaque commande s'exécute sous verrou de fichier,
// écrit l'état de façon atomique (fichier temporaire puis renommage) et ajoute une ligne au journal d'événements.
// n8n et les cerveaux n'écrivent jamais directement dans ces fichiers.
import { randomBytes, createHash } from "node:crypto";
import { appendFileSync, closeSync, copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs";
import path from "node:path";
import { UserError, WORKSPACE } from "../server/paths.ts";
import { verifierResultat, type Resultat, type Tache, CONTRAT_TACHE } from "./contrats.ts";
import { carteCerveau } from "./cerveaux.ts";
import {
  type EtatMission, type Etape, type Mission, type TypeValidation, type Validation, LIMITES, OPTIONS, PLANS,
  ascendants, descendants, entreeEtape, etapePrete, etatDeduit, noeudFini, nouvelleMission, sortieDe, transitionPermise,
} from "./modele.ts";

/** Dossier des missions (variable d'environnement pour les tests : aucune donnée de production touchée). */
export const racineMissions = () => process.env.DOTENDI_MISSIONS_DIR ?? path.join(WORKSPACE, "missions");
const dossier = (id: string) => path.join(racineMissions(), id);
const fichierMission = (id: string) => path.join(dossier(id), "mission.json");
const maintenant = () => new Date().toISOString();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Acteur = `n8n` | `systeme` | `cerveau:${string}` | `humain:${string}`;
export type Evenement = { le: string; missionId: string; revision: number; type: string; acteur: Acteur; nature: "fait" | "hypothese" | "recommandation" | "decision_humaine" | "erreur"; details: Record<string, unknown> };

// ---------- Stockage ----------
export const ecrireAtomique = (fichier: string, contenu: string) => {
  const tmp = `${fichier}.${process.pid}.${randomBytes(3).toString("hex")}.tmp`;
  writeFileSync(tmp, contenu, "utf8");
  renameSync(tmp, fichier);
};

const VERROU_PERIME_MS = 60_000;
/** Verrou exclusif par fichier (création exclusive) ; un verrou abandonné depuis plus d'une minute est repris. */
export const avecVerrouFichier = async <T>(verrou: string, fn: () => Promise<T> | T): Promise<T> => {
  const debut = Date.now();
  for (;;) {
    try {
      const fd = openSync(verrou, "wx");
      writeSync(fd, `${process.pid} ${maintenant()}`);
      closeSync(fd);
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      try {
        if (Date.now() - statSync(verrou).mtimeMs > VERROU_PERIME_MS) rmSync(verrou, { force: true });
      } catch { /* verrou libéré entre-temps */ }
      if (Date.now() - debut > 15_000) throw new UserError("Mission occupée par une autre opération (verrou) : réessayer.", 409);
      await sleep(20 + Math.random() * 30);
    }
  }
  try {
    return await fn();
  } finally {
    rmSync(verrou, { force: true });
  }
};

export const lireMission = (id: string): Mission => {
  if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(id)) throw new UserError(`Identifiant de mission invalide : ${id}`, 400);
  if (!existsSync(fichierMission(id))) throw new UserError(`Mission introuvable : ${id}`, 404);
  return JSON.parse(readFileSync(fichierMission(id), "utf8")) as Mission;
};

const journaliser = (e: Evenement) => {
  const ligne = `${JSON.stringify(e)}\n`;
  appendFileSync(path.join(dossier(e.missionId), "evenements.jsonl"), ligne, "utf8");
  appendFileSync(path.join(racineMissions(), "journal.jsonl"), ligne, "utf8");
};

export const notifier = (missionId: string, type: string, message: string, validationId: string | null = null) => {
  appendFileSync(path.join(racineMissions(), "notifications.jsonl"), `${JSON.stringify({ le: maintenant(), missionId, type, message, validationId })}\n`, "utf8");
};

type Ctx = { m: Mission; evenements: Omit<Evenement, "le" | "missionId" | "revision">[] };

/** Lit, modifie et réécrit une mission sous verrou ; journalise les événements produits ; rien n'est écrit sur erreur. */
const modifier = async <T>(id: string, fn: (c: Ctx) => T | Promise<T>): Promise<T> => {
  const r = await modifierSousVerrou(id, fn);
  await synchroniserCommande(id);
  return r;
};

/** Mission rattachée à une commande : son statut est réenregistré dans la commande après chaque modification. */
const synchroniserCommande = async (id: string) => {
  const commandeId = lireMission(id).parametres.commandeId;
  if (typeof commandeId !== "string") return;
  try {
    await (await import("../commandes/service.ts")).synchroniser(commandeId);
  } catch (e) {
    // La mission reste la source de vérité : la commande sera resynchronisée à la prochaine lecture.
    console.error(`Synchronisation de la commande ${commandeId} impossible : ${(e as Error).message}`);
  }
};

const modifierSousVerrou = async <T>(id: string, fn: (c: Ctx) => T | Promise<T>): Promise<T> => {
  // Existence vérifiée AVANT le verrou (pris dans le dossier de la mission) : 404 au lieu d'une erreur ENOENT.
  lireMission(id);
  return avecVerrouFichier(path.join(dossier(id), ".verrou"), async () => {
    const c: Ctx = { m: lireMission(id), evenements: [] };
    if (c.m.archiveeLe) throw new UserError(`Mission ${id} archivée : plus aucune modification.`, 409);
    const avant = JSON.stringify(c.m);
    const r = await fn(c);
    if (JSON.stringify(c.m) !== avant) {
      c.m.revision += 1;
      c.m.majLe = maintenant();
      ecrireAtomique(fichierMission(id), JSON.stringify(c.m, null, 1));
    }
    for (const e of c.evenements) journaliser({ le: maintenant(), missionId: id, revision: c.m.revision, ...e });
    return r;
  });
};

const ev =(c: Ctx, type: string, acteur: Acteur, nature: Evenement["nature"], details: Record<string, unknown>) => c.evenements.push({ type, acteur, nature, details });

// ---------- Création ----------
/** Le rejeu de sorties enregistrées (tests) doit être autorisé explicitement : jamais par défaut. */
export const rejeuAutorise = () => {
  if (process.env.DOTENDI_REJEU === "1") return true;
  const f = path.join(racineMissions(), "config.json");
  return existsSync(f) && (JSON.parse(readFileSync(f, "utf8")) as { rejeuAutorise?: boolean }).rejeuAutorise === true;
};

export type DemandeMission = { typeProduction: string; objectif: string; demande: string; references?: string[]; parametres?: Record<string, unknown>; cleIdempotence?: string; executeurs?: Mission["executeurs"] };

const slug = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "mission";

/** Création idempotente : la même clé (fournie, ou empreinte de la demande) renvoie la mission existante. */
export const creerMission = async (d: DemandeMission): Promise<{ mission: Mission; deja: boolean }> => {
  if (!d || typeof d.demande !== "string" || !d.demande.trim()) throw new UserError("Brief initial (demande) obligatoire.", 400);
  if (typeof d.objectif !== "string" || !d.objectif.trim()) throw new UserError("Objectif obligatoire.", 400);
  if (typeof d.typeProduction !== "string" || !d.typeProduction) throw new UserError("Type de production obligatoire.", 400);
  const cle = d.cleIdempotence?.trim() || createHash("sha256").update(`${d.typeProduction}\n${d.demande.trim()}\n${JSON.stringify(d.parametres ?? {})}`).digest("hex").slice(0, 24);
  if (d.parametres !== undefined && (typeof d.parametres !== "object" || d.parametres === null || Array.isArray(d.parametres))) throw new UserError("Paramètres de mission invalides (objet attendu).", 400);
  if (Object.keys(d.executeurs ?? {}).length && !rejeuAutorise()) throw new UserError("Rejeu de cerveaux (fixture) non autorisé sur cette installation (DOTENDI_REJEU=1 ou config.json « rejeuAutorise »).", 403);
  for (const [cerveau, x] of Object.entries(d.executeurs ?? {})) {
    if (x?.type !== "fixture" || typeof x.source !== "string" || !existsSync(x.source)) throw new UserError(`Exécuteur de remplacement invalide pour ${cerveau} (fixture + dossier existant).`, 400);
  }
  mkdirSync(racineMissions(), { recursive: true });
  return avecVerrouFichier(path.join(racineMissions(), ".verrou-creation"), () => {
    const index = path.join(racineMissions(), "index-idempotence.json");
    const table = existsSync(index) ? (JSON.parse(readFileSync(index, "utf8")) as Record<string, string>) : {};
    if (table[cle] && existsSync(fichierMission(table[cle]))) return { mission: lireMission(table[cle]), deja: true };
    const le = maintenant();
    const id = `m-${le.slice(0, 10).replace(/-/g, "")}-${slug(d.objectif)}-${randomBytes(2).toString("hex")}`;
    const m = nouvelleMission({ id, cleIdempotence: cle, typeProduction: d.typeProduction, objectif: d.objectif.trim(), demande: d.demande.trim(), references: d.references ?? [], parametres: d.parametres ?? {}, executeurs: d.executeurs ?? {}, le });
    mkdirSync(dossier(id), { recursive: true });
    ecrireAtomique(fichierMission(id), JSON.stringify(m, null, 1));
    table[cle] = id;
    ecrireAtomique(index, JSON.stringify(table, null, 1));
    journaliser({ le, missionId: id, revision: 0, type: "mission_creee", acteur: "n8n", nature: "fait", details: { typeProduction: d.typeProduction, objectif: m.objectif, executeurs: m.executeurs } });
    if (!PLANS[d.typeProduction]) journaliser({ le, missionId: id, revision: 0, type: "plan_inconnu", acteur: "systeme", nature: "fait", details: { typeProduction: d.typeProduction } });
    return { mission: m, deja: false };
  });
};

// ---------- Validations humaines ----------
const ouvrirValidation = (c: Ctx, type: TypeValidation, objet: string, question: string, elements: string[], options = OPTIONS[type]): Validation => {
  const v: Validation = {
    id: `v-${type}-${randomBytes(3).toString("hex")}`, type, objet, question, elements, options, statut: "en_attente", creeLe: maintenant(),
    echeance: new Date(Date.now() + LIMITES.echeanceValidationH * 3600_000).toISOString(), decision: null,
  };
  c.m.validations.push(v);
  ev(c, "validation_demandee", "systeme", "fait", { validationId: v.id, type, objet, question, options });
  notifier(c.m.id, "validation_demandee", `${c.m.id} — ${question}`, v.id);
  return v;
};

/** Correction : l'étape ciblée et TOUT ce qui en dépend repartent ; les étapes en amont, déjà validées, sont conservées. */
const appliquerCorrection = (c: Ctx, cible: string, consigne: string, origine: string) => {
  const m = c.m;
  const e = m.etapes.find((x) => x.id === cible);
  if (!e) throw new UserError(`Étape à corriger inconnue : ${cible}`, 400);
  const touches = [cible, ...descendants(m, cible)];
  for (const x of m.etapes) if (touches.includes(x.id)) Object.assign(x, { statut: "en_attente", bail: null, sortie: null, maxTentatives: x.tentatives + LIMITES.maxTentatives });
  for (const p of m.portes) if (touches.includes(p.id)) Object.assign(p, { statut: "fermee", validationId: null, auto: null });
  for (const v of m.validations) if (v.statut === "en_attente" && touches.includes(v.objet)) v.statut = "obsolete";
  e.corrections.push(consigne);
  m.cyclesCorrection += 1;
  m.correctionActive = { cible, origine };
  ev(c, "correction_appliquee", origine.startsWith("humain") ? (origine as Acteur) : "systeme", origine.startsWith("humain") ? "decision_humaine" : "fait", { cible, consigne, reinitialisees: touches, cycle: m.cyclesCorrection });
};

// ---------- Avancement (« que faire maintenant ? ») ----------
export type Action = { type: "executer_etape"; etapeId: string; cerveau: string } | { type: "demander_validation"; validationId: string; question: string } | { type: "cloturer" };

/** Évalue une porte dont les dépendances sont finies : franchissement automatique, correction automatique ou humain. */
const evaluerPorte = (c: Ctx, p: Mission["portes"][number]) => {
  const m = c.m;
  const ouvrir = (type: TypeValidation, question: string, elements: string[], options?: string[]) => {
    const v = ouvrirValidation(c, type, p.id, question, elements, options);
    p.statut = "en_attente_humain";
    p.validationId = v.id;
  };
  const controle = (etape: string) => sortieDe(m, etape) as { decision: string; corrections: { cible: string; demande: string }[]; controles: { id: string; ok: boolean; message: string }[]; blocagesLivraison: string[] } | null;
  const auto = (q: { decision: string; corrections: { cible: string; demande: string }[] } | null) => {
    if (q?.decision !== "a_corriger") return false;
    const cibles = new Set(ascendants(m, p.id));
    const corr = q.corrections.find((x) => cibles.has(x.cible) && m.etapes.some((e) => e.id === x.cible));
    if (!corr || m.cyclesCorrection >= LIMITES.maxCyclesCorrection) {
      ouvrir("arbitrage", `Le contrôle qualité demande une correction (${q.corrections.map((x) => x.demande).join(" ; ")}) mais la limite de ${LIMITES.maxCyclesCorrection} cycles est atteinte ou la cible est invalide : arbitrer.`, q.corrections.map((x) => `${x.cible} : ${x.demande}`));
      return true;
    }
    // Un cerveau déterministe ne sait pas appliquer une consigne écrite : relancer produirait le même résultat.
    // La correction automatique est réservée aux cerveaux capables de l'appliquer ; sinon, l'humain décide.
    const cibleEtape = m.etapes.find((e) => e.id === corr.cible)!;
    if (carteCerveau(cibleEtape.cerveau).moteur === "deterministe") {
      ev(c, "correction_automatique_ecartee", "systeme", "fait", { cible: corr.cible, raison: "cerveau déterministe : la consigne ne changerait pas le résultat" });
      return false;
    }
    appliquerCorrection(c, corr.cible, corr.demande, "controle-qualite");
    return true;
  };
  switch (p.type) {
    case "brief": {
      const s = sortieDe(m, "strategie") as { brief: { manquants: string[]; hypotheses: string[] }; ambiguites: string[] } | null;
      const doutes = [...(s?.ambiguites ?? []), ...(s?.brief.manquants ?? []).map((x) => `manquant : ${x}`)];
      if (!doutes.length) {
        p.statut = "franchie";
        p.auto = "Brief complet, aucune ambiguïté ni information manquante : porte franchie sans intervention.";
        ev(c, "porte_franchie_auto", "systeme", "fait", { porte: p.id, raison: p.auto });
      } else ouvrir("brief", "Brief incomplet ou ambigu : le confirmer, le faire corriger ou abandonner ?", [...doutes, ...(s?.brief.hypotheses ?? []).map((x) => `hypothèse : ${x}`)]);
      return;
    }
    case "orientation":
      if (auto(controle("controle-script"))) return;
      ouvrir("orientation", "Orientation créative (script + paramètres motion) : approuver avant le rendu ?", [`intention : ${String(sortieDe(m, "direction-motion")?.intention ?? "")}`, ...(controle("controle-script")?.controles ?? []).map((x) => `${x.ok ? "ok" : "ÉCHEC"} ${x.id} : ${x.message}`)]);
      return;
    case "resultat": {
      // Le contrôle qui précède la porte (contrôle vidéo ou contrôle motion design selon le plan).
      const q = controle(p.dependances[0]);
      if (auto(q)) return;
      ouvrir("resultat", "Résultat créatif : visionner et écouter la vidéo, puis approuver, corriger ou abandonner.", [`vidéo : ${String(m.resultatFinal?.fichier ?? "")}`, ...(q?.controles ?? []).map((x) => `${x.ok ? "ok" : "ÉCHEC"} ${x.id} : ${x.message}`), ...(q?.blocagesLivraison ?? []).map((x) => `blocage de livraison : ${x}`)]);
      return;
    }
    case "distribution": {
      // Le manager décide si la commande est productible : production seulement si « pret », sinon décision humaine.
      const a = sortieDe(m, p.dependances[0]) as { decision: string; manquants: string[]; verifications: { id: string; ok: boolean; message: string }[] } | null;
      if (a?.decision === "pret") {
        p.statut = "franchie";
        p.auto = "Manager : commande complète, ressources vérifiées, distribution préparée → production lancée sans intervention.";
        ev(c, "porte_franchie_auto", "systeme", "fait", { porte: p.id, raison: p.auto });
      } else ouvrir("blocage", `Commande ${a?.decision === "incomplet" ? "incomplète" : "non productible"} selon le manager : aucune production lancée. Abandonner (le client enverra une commande corrigée).`, [...(a?.manquants ?? []).map((x) => `manquant : ${x}`), ...(a?.verifications ?? []).filter((x) => !x.ok).map((x) => `ÉCHEC ${x.id} : ${x.message}`)], ["abandonner"]);
      return;
    }
    case "livraison": {
      const porteResultat = m.portes.find((x) => x.type === "resultat");
      const blocages = (porteResultat ? controle(porteResultat.dependances[0]) : null)?.blocagesLivraison.filter((x) => !/humains? requis/i.test(x)) ?? [];
      // Commande client : la validation finale peut aussi demander une correction (nouvelle version).
      const options = blocages.length ? ["archiver_sans_livrer"] : m.typeProduction === PLAN_COMMANDE_MOTION ? [...OPTIONS.livraison, "corriger"] : OPTIONS.livraison;
      ouvrir("livraison", blocages.length ? "Livraison impossible tant que ces blocages existent : archiver sans livrer ?" : "Autoriser la livraison (copie locale dans livraisons/, aucun envoi externe) ou archiver sans livrer ?", blocages, options);
      return;
    }
  }
};

const appliquerEtat = (c: Ctx) => {
  const vers = etatDeduit(c.m);
  if (vers === c.m.statut) return;
  if (!transitionPermise(c.m.statut, vers)) {
    const err = { le: maintenant(), code: "E_TRANSITION", message: `Transition interdite ${c.m.statut} → ${vers}`, tentative: null };
    c.m.erreurs.push(err);
    ev(c, "transition_refusee", "systeme", "erreur", err);
    if (transitionPermise(c.m.statut, "bloquee")) c.m.statut = "bloquee";
    return;
  }
  ev(c, "etat_change", "systeme", "fait", { de: c.m.statut, vers });
  c.m.statut = vers;
};

export const avancer = (id: string) =>
  modifier(id, (c) => {
    const m = c.m;
    // Abandon décidé par un humain : il ne reste qu'à clôturer (synthèse + archive).
    if (m.statut === "annulee") return { mission: resume(m), actions: [{ type: "cloturer" }] as Action[] };
    if (!PLANS[m.typeProduction]) {
      if (!m.validations.some((v) => v.type === "blocage" && v.objet === "plan")) {
        ouvrirValidation(c, "blocage", "plan", `Aucun plan ni cerveau disponible pour « ${m.typeProduction} » (seul « motion-preset » est exécutable) : abandonner, ou relancer après ajout d'un plan.`, [`types disponibles : ${Object.keys(PLANS).join(", ")}`]);
      }
      appliquerEtat(c);
      return { mission: resume(m), actions: [] as Action[] };
    }
    // Portes : franchissement automatique ou demande humaine, jusqu'à stabilité (une correction peut rouvrir le graphe).
    for (let i = 0; i < 20; i++) {
      const p = m.portes.find((x) => x.statut === "fermee" && x.dependances.every((d) => noeudFini(m, d)));
      if (!p) break;
      evaluerPorte(c, p);
    }
    appliquerEtat(c);
    const actions: Action[] = [];
    for (const e of m.etapes) if (etapePrete(m, e)) actions.push({ type: "executer_etape", etapeId: e.id, cerveau: e.cerveau });
    // Chaque validation n'est remise qu'UNE fois à l'orchestrateur (deux branches parallèles ne notifient pas deux fois).
    for (const v of m.validations) {
      if (v.statut !== "en_attente" || v.notifiee) continue;
      v.notifiee = true;
      actions.push({ type: "demander_validation", validationId: v.id, question: v.question });
    }
    if (m.portes.find((p) => p.type === "livraison")?.statut === "franchie") actions.push({ type: "cloturer" });
    return { mission: resume(m), actions };
  });

// ---------- Exécution des étapes ----------
const RESSOURCES = () => path.join(racineMissions(), ".ressources");

/** Ressource exclusive (ex. « rendu » : un seul rendu à la fois sur la machine) ; un bail expiré libère la ressource. */
const prendreRessource = (nom: string, porteur: { missionId: string; etapeId: string; jeton: string; jusqua: string }) => {
  mkdirSync(RESSOURCES(), { recursive: true });
  const f = path.join(RESSOURCES(), `${nom}.json`);
  if (existsSync(f)) {
    const x = JSON.parse(readFileSync(f, "utf8")) as { jusqua: string; missionId: string; etapeId: string };
    if (Date.parse(x.jusqua) > Date.now()) return `ressource « ${nom} » occupée par ${x.missionId}/${x.etapeId}`;
  }
  ecrireAtomique(f, JSON.stringify(porteur));
  return null;
};
const rendreRessource = (nom: string | null, jeton: string) => {
  if (!nom) return;
  const f = path.join(RESSOURCES(), `${nom}.json`);
  if (existsSync(f) && (JSON.parse(readFileSync(f, "utf8")) as { jeton: string }).jeton === jeton) rmSync(f, { force: true });
};

export const espaceEtape = (missionId: string, etapeId: string, tentative: number) => path.join(dossier(missionId), "etapes", etapeId, `t${tentative}`);

/** Réserve une étape prête (bail à durée limitée) et renvoie la tâche à confier au cerveau. Refus si déjà en cours. */
export const reserverEtape = (id: string, etapeId: string) =>
  modifier(id, (c) => {
    const m = c.m;
    const e = m.etapes.find((x) => x.id === etapeId);
    if (!e) throw new UserError(`Étape inconnue : ${etapeId}`, 404);
    if (m.statut === "annulee") throw new UserError("Mission annulée.", 409);
    if (e.statut === "en_cours") throw new UserError(`Étape ${etapeId} déjà en cours (tentative ${e.tentatives}) : pas de double exécution.`, 409);
    if (!etapePrete(m, e)) throw new UserError(`Étape ${etapeId} non prête (${e.statut}, dépendances : ${e.dependances.filter((d) => !noeudFini(m, d)).join(", ") || "aucune"}).`, 409);
    const carte = carteCerveau(e.cerveau);
    const jeton = randomBytes(16).toString("hex");
    const jusqua = new Date(Date.now() + carte.delaiSec * 1000).toISOString();
    if (carte.ressource) {
      const occupee = prendreRessource(carte.ressource, { missionId: id, etapeId, jeton, jusqua });
      if (occupee) throw new UserError(`E_RESSOURCE_OCCUPEE : ${occupee}. Réessayer plus tard.`, 409);
    }
    e.tentatives += 1;
    e.statut = "en_cours";
    e.bail = { jeton, jusqua };
    const espace = espaceEtape(id, etapeId, e.tentatives);
    mkdirSync(espace, { recursive: true });
    const tache: Tache = { contrat: CONTRAT_TACHE, missionId: id, etapeId, cerveau: e.cerveau, mode: e.mode, tentative: e.tentatives, jeton, entree: entreeEtape(m, e), corrections: [...e.corrections], espace };
    writeFileSync(path.join(espace, "tache.json"), JSON.stringify(tache, null, 1), "utf8");
    appliquerEtat(c);
    ev(c, "etape_reservee", "n8n", "fait", { etapeId, cerveau: e.cerveau, tentative: e.tentatives, jusqua });
    return { tache, executeur: m.executeurs[e.cerveau] ?? null };
  });

const echecTentative = (c: Ctx, e: Etape, code: string, message: string) => {
  const err = { le: maintenant(), code, message: message.slice(0, 2000), tentative: e.tentatives };
  e.erreurs.push(err);
  c.m.erreurs.push({ ...err, message: `${e.id} : ${err.message}` });
  e.bail = null;
  if (e.tentatives >= e.maxTentatives) {
    e.statut = "echouee";
    ev(c, "etape_echouee", "systeme", "erreur", { etapeId: e.id, ...err, definitif: true });
    ouvrirValidation(c, "blocage", e.id, `L'étape « ${e.id} » (${e.cerveau}) a échoué ${e.tentatives} fois : relancer (avec une consigne) ou abandonner ?`, e.erreurs.slice(-3).map((x) => `${x.code} : ${x.message}`));
  } else {
    e.statut = "en_attente";
    ev(c, "tentative_echouee", "systeme", "erreur", { etapeId: e.id, ...err, reste: e.maxTentatives - e.tentatives });
  }
};

/** Dépôt du résultat d'un cerveau : accepté seulement avec le jeton du bail en cours, et après vérification du contrat. */
export const deposerResultat = (id: string, etapeId: string, raw: unknown) =>
  modifier(id, (c) => {
    const m = c.m;
    const e = m.etapes.find((x) => x.id === etapeId);
    if (!e) throw new UserError(`Étape inconnue : ${etapeId}`, 404);
    const r = raw as Partial<Resultat>;
    if (e.dernierJeton && r?.jeton === e.dernierJeton) return { accepte: true, deja: true, etape: e.statut };
    if (e.statut !== "en_cours" || !e.bail || r?.jeton !== e.bail.jeton) {
      ev(c, "resultat_refuse", "n8n", "erreur", { etapeId, raison: "bail expiré, étape non en cours ou jeton inconnu" });
      throw new UserError(`Résultat refusé pour ${etapeId} : bail expiré, étape non en cours ou jeton inconnu.`, 409);
    }
    const carte = carteCerveau(e.cerveau);
    rendreRessource(carte.ressource, e.bail.jeton);
    const problemes = verifierResultat(raw);
    if (!problemes.length) {
      if (r.missionId !== id || r.etapeId !== etapeId || r.cerveau !== e.cerveau || r.tentative !== e.tentatives) problemes.push("identifiants du résultat différents de la tâche.");
      const brief = (r.sortie as { brief?: { dossierId?: string; format?: string } } | null)?.brief;
      if (r.statut === "ok" && brief && (brief.dossierId !== id || brief.format !== PLANS[m.typeProduction].format)) problemes.push(`brief : dossierId doit valoir ${id} et format ${PLANS[m.typeProduction].format}.`);
    }
    if (r.cout) for (const k of ["dureeMs", "appelsLlm", "renduSec"] as const) m.couts[k] += Number(r.cout[k] ?? 0);
    if (r.cout?.coutUsd) m.couts.coutUsd += r.cout.coutUsd;
    writeFileSync(path.join(espaceEtape(id, etapeId, e.tentatives), "resultat.json"), JSON.stringify(raw, null, 1), "utf8");
    if (problemes.length) {
      echecTentative(c, e, "E_SORTIE_INVALIDE", problemes.join(" | "));
      appliquerEtat(c);
      return { accepte: false, problemes, etape: e.statut };
    }
    const res = r as Resultat;
    if (res.statut === "echec") {
      echecTentative(c, e, res.erreurs[0]?.code ?? "E_EXECUTION", res.erreurs.map((x) => x.message).join(" | "));
      appliquerEtat(c);
      return { accepte: false, problemes: res.erreurs.map((x) => `${x.code} : ${x.message}`), etape: e.statut };
    }
    e.dernierJeton = e.bail.jeton;
    e.bail = null;
    if (res.statut === "besoin_humain") {
      e.statut = "attente_humain";
      ouvrirValidation(c, "blocage", e.id, `Le cerveau ${e.cerveau} demande une décision humaine pour « ${e.id} » : relancer avec une consigne, ou abandonner ?`, [...res.recommandations, ...res.hypotheses.map((x) => `hypothèse : ${x}`)]);
      appliquerEtat(c);
      return { accepte: true, etape: e.statut };
    }
    e.statut = "terminee";
    e.sortie = res.sortie;
    e.simule = res.simule;
    e.executions += 1;
    if (m.correctionActive?.cible === e.id) m.correctionActive = null;
    // Toute étape de production qui rend une vidéo devient le résultat final (production, motion design).
    if (e.cerveau !== "cr-controle-creatif" && typeof res.sortie?.video === "string") m.resultatFinal = { fichier: res.sortie.video, etape: e.id };
    ev(c, "etape_terminee", `cerveau:${e.cerveau}`, "fait", { etapeId, tentative: e.tentatives, simule: res.simule, faits: res.faits, cout: res.cout });
    if (res.hypotheses.length) ev(c, "hypotheses", `cerveau:${e.cerveau}`, "hypothese", { etapeId, hypotheses: res.hypotheses });
    if (res.recommandations.length) ev(c, "recommandations", `cerveau:${e.cerveau}`, "recommandation", { etapeId, recommandations: res.recommandations });
    for (const a of res.actionsSensibles) ouvrirValidation(c, "action_sensible", e.id, `${e.cerveau} propose une action sensible (${a.type}) : ${a.description}. Aucun cerveau ne l'exécutera ; l'autoriser seulement pour mémoire ?`, []);
    appliquerEtat(c);
    return { accepte: true, etape: e.statut };
  });

/** Échec signalé par l'orchestrateur (cerveau injoignable, délai de la requête dépassé) : même règle de reprise. */
export const signalerEchec = (id: string, etapeId: string, o: { jeton: string; code: string; message: string }) =>
  modifier(id, (c) => {
    const e = c.m.etapes.find((x) => x.id === etapeId);
    if (!e) throw new UserError(`Étape inconnue : ${etapeId}`, 404);
    if (e.statut !== "en_cours" || e.bail?.jeton !== o.jeton) return { pris: false, raison: "bail déjà clos (résultat reçu ou expiré)" };
    rendreRessource(carteCerveau(e.cerveau).ressource, o.jeton);
    echecTentative(c, e, o.code || "E_EXECUTION", o.message || "échec signalé par l'orchestrateur");
    appliquerEtat(c);
    return { pris: true, etape: e.statut };
  });

// ---------- Décision humaine ----------
export type Decision = { choix: string; commentaire?: string; cible?: string | null; decideur: string; parametres?: Record<string, unknown> };

/** Plan des commandes Motion Design : ses corrections passent par des paramètres modifiés (worker déterministe). */
const PLAN_COMMANDE_MOTION = "commande-motion-design";
/** Paramètres qu'une correction peut changer ; le manager revérifie tout avant un nouveau rendu. */
const PARAMETRES_CORRIGEABLES = ["texte", "sousTexte", "styleId", "couleurs", "typographie", "dureeSec", "format", "directionArtistique", "sons"] as const;

/**
 * Correction d'une commande Motion Design : le worker ne sait pas appliquer une consigne libre (un nouveau rendu serait
 * identique), donc au moins un paramètre doit changer. Les paramètres sont fusionnés dans la commande, l'historique est
 * conservé, et la reprise part du manager (nouvelle vérification), ce qui produit une nouvelle version du rendu.
 */
const corrigerCommandeMotion = (c: Ctx, d: Decision, commentaire: string) => {
  const m = c.m;
  const p = d.parametres;
  if (!p || typeof p !== "object" || Array.isArray(p) || !Object.keys(p).length) throw new UserError("Correction Motion Design : indiquer au moins un paramètre à changer (texte, style, couleurs, durée, format…). Une consigne seule produirait le même rendu.", 400);
  const inconnus = Object.keys(p).filter((k) => !(PARAMETRES_CORRIGEABLES as readonly string[]).includes(k));
  if (inconnus.length) throw new UserError(`Paramètres non modifiables par une correction : ${inconnus.join(", ")} (autorisés : ${PARAMETRES_CORRIGEABLES.join(", ")}).`, 400);
  const avant = (m.parametres.production ?? {}) as Record<string, unknown>;
  const apres: Record<string, unknown> = { ...avant, ...p };
  if (p.couleurs && typeof p.couleurs === "object") apres.couleurs = { ...((avant.couleurs as object) ?? {}), ...(p.couleurs as object) };
  if (JSON.stringify(apres) === JSON.stringify(avant)) throw new UserError("Correction Motion Design : les paramètres indiqués sont identiques aux actuels.", 400);
  const historique = Array.isArray(m.parametres.corrections) ? (m.parametres.corrections as unknown[]) : [];
  m.parametres = { ...m.parametres, production: apres, corrections: [...historique, { cycle: m.cyclesCorrection + 1, decideur: d.decideur.trim(), consigne: commentaire, avant: Object.fromEntries(Object.keys(p).map((k) => [k, avant[k] ?? null])), apres: p, le: maintenant() }] };
  appliquerCorrection(c, "manager", commentaire, `humain:${d.decideur.trim()}`);
};

const CIBLE_PAR_DEFAUT: Record<string, string> = { "porte-brief": "strategie", "porte-orientation": "direction-motion", "porte-resultat": "direction-motion" };

export const decider = (id: string, validationId: string, d: Decision) =>
  modifier(id, (c) => {
    const m = c.m;
    const v = m.validations.find((x) => x.id === validationId);
    if (!v) throw new UserError(`Validation inconnue : ${validationId}`, 404);
    if (!d?.decideur?.trim()) throw new UserError("Décideur obligatoire (nom de la personne).", 400);
    if (v.statut === "decidee") {
      if (v.decision?.choix === d.choix) return { deja: true, mission: resume(m) };
      throw new UserError(`Validation déjà décidée (${v.decision?.choix}).`, 409);
    }
    if (v.statut === "obsolete") throw new UserError("Validation obsolète (une correction l'a remplacée).", 409);
    if (!v.options.includes(d.choix)) throw new UserError(`Choix « ${d.choix} » impossible ; options : ${v.options.join(", ")}.`, 400);
    const acteur: Acteur = `humain:${d.decideur.trim()}`;
    const commentaire = (d.commentaire ?? "").trim();
    const porte = m.portes.find((p) => p.id === v.objet);
    let cible: string | null = null;
    switch (d.choix) {
      case "approuver":
        if (porte) porte.statut = "franchie";
        break;
      case "corriger": {
        if (m.typeProduction === PLAN_COMMANDE_MOTION) {
          if (!commentaire) throw new UserError("Une correction exige un commentaire (ce qui ne convient pas).", 400);
          if (m.cyclesCorrection >= LIMITES.maxCyclesCorrection) throw new UserError(`Limite de ${LIMITES.maxCyclesCorrection} cycles de correction atteinte : approuver ou abandonner.`, 409);
          corrigerCommandeMotion(c, d, commentaire);
          cible = "manager";
          break;
        }
        const defaut = CIBLE_PAR_DEFAUT[v.objet];
        // Cible par défaut : celle du plan si elle existe, sinon l'étape de production la plus proche en amont.
        cible = d.cible?.trim() || (defaut && m.etapes.some((x) => x.id === defaut) ? defaut : ascendants(m, v.objet).map((a) => m.etapes.find((x) => x.id === a)).find((x) => x && x.cerveau !== "cr-controle-creatif")?.id ?? null);
        if (!cible || !ascendants(m, v.objet).includes(cible) || !m.etapes.some((e) => e.id === cible)) throw new UserError(`Cible de correction invalide : ${cible} (étapes en amont de ${v.objet} seulement).`, 400);
        if (!commentaire) throw new UserError("Une correction exige un commentaire (consigne pour le cerveau).", 400);
        if (m.cyclesCorrection >= LIMITES.maxCyclesCorrection) throw new UserError(`Limite de ${LIMITES.maxCyclesCorrection} cycles de correction atteinte : approuver ou abandonner.`, 409);
        appliquerCorrection(c, cible, commentaire, acteur);
        break;
      }
      case "abandonner":
        m.statut = "annulee";
        for (const x of m.validations) if (x.statut === "en_attente" && x.id !== v.id) x.statut = "obsolete";
        break;
      case "livrer": {
        const video = m.resultatFinal?.fichier;
        if (!video || !existsSync(video)) throw new UserError("Aucun fichier final à livrer.", 409);
        const dest = path.join(racineMissions(), "livraisons", m.id);
        mkdirSync(dest, { recursive: true });
        const fichier = path.join(dest, path.basename(video));
        copyFileSync(video, fichier);
        m.livraison = { fichier, le: maintenant() };
        if (porte) porte.statut = "franchie";
        break;
      }
      case "archiver_sans_livrer":
        if (porte) porte.statut = "franchie";
        break;
      case "relancer": {
        const e = m.etapes.find((x) => x.id === v.objet);
        if (e) {
          Object.assign(e, { statut: "en_attente", bail: null, maxTentatives: e.tentatives + LIMITES.maxTentatives });
          if (commentaire) e.corrections.push(commentaire);
        }
        break;
      }
      case "autoriser":
      case "refuser":
        break;
    }
    v.statut = "decidee";
    v.decision = { choix: d.choix, commentaire, cible, decideur: d.decideur.trim(), le: maintenant() };
    ev(c, "decision_humaine", acteur, "decision_humaine", { validationId, type: v.type, choix: d.choix, commentaire, cible });
    appliquerEtat(c);
    return { deja: false, mission: resume(m) };
  });

// ---------- Clôture ----------
export const cloturer = (id: string) =>
  modifier(id, (c) => {
    const m = c.m;
    if (m.portes.find((p) => p.type === "livraison")?.statut !== "franchie" && m.statut !== "annulee") throw new UserError("Clôture impossible : la livraison (ou l'archivage sans livraison) n'a pas été décidée par un humain.", 409);
    const synthese = {
      id: m.id, objectif: m.objectif, typeProduction: m.typeProduction, issue: m.statut === "annulee" ? "annulee" : m.livraison ? "livree" : "archivee_sans_livraison",
      resultatFinal: m.resultatFinal, livraison: m.livraison, cyclesCorrection: m.cyclesCorrection, couts: m.couts,
      etapes: m.etapes.map((e) => ({ id: e.id, cerveau: e.cerveau, tentatives: e.tentatives, executions: e.executions, simule: e.simule, statut: e.statut })),
      decisionsHumaines: m.validations.filter((v) => v.decision).map((v) => ({ type: v.type, ...v.decision })), erreurs: m.erreurs.length,
    };
    writeFileSync(path.join(dossier(id), "synthese.json"), JSON.stringify(synthese, null, 1), "utf8");
    appendFileSync(path.join(racineMissions(), "archives.jsonl"), `${JSON.stringify({ le: maintenant(), ...synthese, etapes: undefined, decisionsHumaines: undefined })}\n`, "utf8");
    ev(c, "mission_archivee", "systeme", "fait", { issue: synthese.issue });
    if (transitionPermise(m.statut, "archivee")) m.statut = "archivee";
    m.archiveeLe = maintenant();
    return { synthese };
  });

// ---------- Surveillance ----------
/** Baux expirés (cerveau muet) → échec E_DELAI ; validations sans réponse → expirées et signalées (jamais approuvées). */
export const maintenance = async () => {
  const rapport = { bauxExpires: [] as string[], validationsExpirees: [] as string[], actionnables: [] as string[] };
  for (const id of idsMissions()) {
    const m0 = lireMission(id);
    if (m0.archiveeLe) continue;
    await modifier(id, (c) => {
      for (const e of c.m.etapes) {
        if (e.statut === "en_cours" && e.bail && Date.parse(e.bail.jusqua) < Date.now()) {
          rendreRessource(carteCerveau(e.cerveau).ressource, e.bail.jeton);
          echecTentative(c, e, "E_DELAI", `aucun résultat avant ${e.bail.jusqua}`);
          rapport.bauxExpires.push(`${id}/${e.id}`);
        }
      }
      for (const v of c.m.validations) {
        if (v.statut === "en_attente" && Date.parse(v.echeance) < Date.now()) {
          v.statut = "expiree";
          ev(c, "validation_expiree", "systeme", "fait", { validationId: v.id });
          notifier(id, "validation_expiree", `${id} — validation sans réponse : ${v.question}`, v.id);
          rapport.validationsExpirees.push(`${id}/${v.id}`);
        }
      }
      appliquerEtat(c);
    });
    const m = lireMission(id);
    if (m.statut !== "annulee" && (m.etapes.some((e) => etapePrete(m, e)) || m.portes.some((p) => p.statut === "fermee" && p.dependances.every((d) => noeudFini(m, d))) || m.portes.find((p) => p.type === "livraison")?.statut === "franchie")) rapport.actionnables.push(id);
  }
  return rapport;
};

// ---------- Observation ----------
export const idsMissions = () => (existsSync(racineMissions()) ? readdirSync(racineMissions(), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(fichierMission(d.name))).map((d) => d.name) : []);

export const resume = (m: Mission) => ({
  id: m.id, statut: m.statut, typeProduction: m.typeProduction, objectif: m.objectif, revision: m.revision, majLe: m.majLe,
  etapes: m.etapes.map((e) => ({ id: e.id, cerveau: e.cerveau, statut: e.statut, tentatives: e.tentatives, simule: e.simule })),
  portes: m.portes.map((p) => ({ id: p.id, statut: p.statut, auto: p.auto })),
  validationsEnAttente: m.validations.filter((v) => v.statut === "en_attente" || v.statut === "expiree").map((v) => ({ id: v.id, type: v.type, question: v.question, options: v.options, elements: v.elements, echeance: v.echeance, statut: v.statut })),
  cyclesCorrection: m.cyclesCorrection, erreurs: m.erreurs.length, couts: m.couts, resultatFinal: m.resultatFinal, livraison: m.livraison, archiveeLe: m.archiveeLe,
  simule: Object.keys(m.executeurs).length > 0 || m.etapes.some((e) => e.simule),
});

export const tableauDeBord = () => {
  const missions = idsMissions().map(lireMission);
  const parStatut: Partial<Record<EtatMission, number>> = {};
  for (const m of missions) parStatut[m.statut] = (parStatut[m.statut] ?? 0) + 1;
  return {
    le: maintenant(),
    parStatut,
    enCours: missions.filter((m) => !m.archiveeLe && m.statut !== "annulee").map(resume),
    cerveauxActifs: missions.flatMap((m) => m.etapes.filter((e) => e.statut === "en_cours").map((e) => ({ mission: m.id, etape: e.id, cerveau: e.cerveau, jusqua: e.bail?.jusqua }))),
    validationsEnAttente: missions.flatMap((m) => m.validations.filter((v) => v.statut === "en_attente" || v.statut === "expiree").map((v) => ({ mission: m.id, id: v.id, type: v.type, question: v.question, options: v.options, echeance: v.echeance, statut: v.statut }))),
    erreursRecentes: missions.flatMap((m) => m.erreurs.map((x) => ({ mission: m.id, ...x }))).sort((a, b) => b.le.localeCompare(a.le)).slice(0, 20),
    couts: missions.reduce((t, m) => ({ dureeMs: t.dureeMs + m.couts.dureeMs, appelsLlm: t.appelsLlm + m.couts.appelsLlm, coutUsd: t.coutUsd + m.couts.coutUsd, renduSec: t.renduSec + m.couts.renduSec }), { dureeMs: 0, appelsLlm: 0, coutUsd: 0, renduSec: 0 }),
  };
};

export const evenementsMission = (id: string) => {
  lireMission(id);
  const f = path.join(dossier(id), "evenements.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l) as Evenement) : [];
};

/** Erreur d'un workflow d'orchestration (n8n) : consignée, notifiée, rattachée à la mission si elle est connue. */
export const consignerIncident = (raw: unknown) => {
  const x = (raw ?? {}) as { workflow?: string; noeud?: string; message?: string; missionId?: string; execution?: string };
  const incident = { le: maintenant(), workflow: String(x.workflow ?? "?"), noeud: String(x.noeud ?? "?"), message: String(x.message ?? "").slice(0, 2000), missionId: x.missionId ?? null, execution: x.execution ?? null };
  mkdirSync(racineMissions(), { recursive: true });
  appendFileSync(path.join(racineMissions(), "incidents.jsonl"), `${JSON.stringify(incident)}\n`, "utf8");
  notifier(incident.missionId ?? "-", "incident_orchestration", `${incident.workflow} / ${incident.noeud} : ${incident.message}`);
  return incident;
};

/**
 * Orchestration LOCALE (sans n8n) : exactement les mêmes appels que les workflows 02/03/05 — avancer, réserver,
 * exécuter le cerveau, déposer — jusqu'à une attente humaine ou la clôture. Sert à l'interface quand n8n n'est pas lancé.
 */
export const executerLocalement = async (id: string, executer: (cerveau: string, tache: Tache, executeur: { type: "fixture"; source: string } | null) => Promise<Resultat>) => {
  for (let tour = 0; tour < 30; tour++) {
    const { actions } = await avancer(id);
    if (actions.some((a) => a.type === "cloturer")) return { fin: "cloturee", synthese: (await cloturer(id)).synthese };
    const etapes = actions.filter((a): a is Extract<Action, { type: "executer_etape" }> => a.type === "executer_etape");
    if (!etapes.length) return { fin: "attente", mission: resume(lireMission(id)) };
    await Promise.all(etapes.map(async (a) => {
      let r: { tache: Tache; executeur: { type: "fixture"; source: string } | null };
      try {
        r = await reserverEtape(id, a.etapeId);
      } catch {
        return; // déjà prise ou ressource occupée : un autre passage la traitera
      }
      try {
        await deposerResultat(id, a.etapeId, await executer(r.tache.cerveau, r.tache, r.executeur));
      } catch (e) {
        await signalerEchec(id, a.etapeId, { jeton: r.tache.jeton, code: "E_EXECUTION", message: (e as Error).message });
      }
    }));
  }
  throw new Error(`Orchestration locale de ${id} : 30 passages sans attente ni clôture (boucle suspecte).`);
};
