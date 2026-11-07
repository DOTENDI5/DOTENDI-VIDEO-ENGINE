// Modèle des missions et machine à états. Logique PURE (aucune entrée/sortie) : le noyau (service.ts) l'applique sous
// verrou, n8n ne fait que demander « que faire maintenant ? » et exécuter la réponse. Une mission est un graphe
// d'étapes (confiées à des cerveaux) et de portes (décisions humaines), parcouru jusqu'à la clôture.

export const ETATS = ["recue", "analyse", "a_clarifier", "planifiee", "en_production", "controle_qualite", "attente_validation", "en_correction", "approuvee", "livree", "bloquee", "annulee", "archivee"] as const;
export type EtatMission = (typeof ETATS)[number];

/** Transitions autorisées (rester dans le même état est toujours permis). Toute autre transition est un défaut. */
export const TRANSITIONS: Record<EtatMission, EtatMission[]> = {
  recue: ["analyse", "bloquee", "annulee"],
  analyse: ["a_clarifier", "planifiee", "en_production", "bloquee", "annulee"],
  a_clarifier: ["analyse", "planifiee", "en_correction", "bloquee", "annulee"],
  planifiee: ["en_production", "controle_qualite", "bloquee", "annulee"],
  en_production: ["controle_qualite", "attente_validation", "en_correction", "bloquee", "annulee"],
  controle_qualite: ["en_production", "attente_validation", "en_correction", "bloquee", "annulee"],
  attente_validation: ["en_production", "controle_qualite", "en_correction", "planifiee", "approuvee", "livree", "bloquee", "annulee"],
  en_correction: ["analyse", "en_production", "controle_qualite", "attente_validation", "a_clarifier", "bloquee", "annulee"],
  approuvee: ["livree", "archivee"],
  livree: ["archivee"],
  bloquee: ["analyse", "a_clarifier", "planifiee", "en_production", "controle_qualite", "attente_validation", "en_correction", "annulee"],
  annulee: ["archivee"],
  archivee: [],
};
export const transitionPermise = (de: EtatMission, vers: EtatMission) => de === vers || TRANSITIONS[de].includes(vers);

export type StatutEtape = "en_attente" | "en_cours" | "terminee" | "attente_humain" | "echouee";
export type Erreur = { le: string; code: string; message: string; tentative: number | null };

export type Etape = {
  id: string;
  cerveau: string;
  mode: string | null;
  /** Étapes ou portes à franchir avant de commencer. */
  dependances: string[];
  phase: "analyse" | "en_production" | "controle_qualite";
  statut: StatutEtape;
  tentatives: number;
  maxTentatives: number;
  bail: { jeton: string; jusqua: string } | null;
  /** Jeton du dernier résultat accepté : un second envoi identique est reconnu (aucun double traitement). */
  dernierJeton: string | null;
  sortie: Record<string, unknown> | null;
  simule: boolean;
  /** Corrections à appliquer à la prochaine tentative (humain ou contrôle qualité). */
  corrections: string[];
  erreurs: Erreur[];
  /** Tentatives réussies dont le résultat a été conservé (historique des cycles de correction). */
  executions: number;
};

export const TYPES_VALIDATION = ["brief", "orientation", "resultat", "livraison", "blocage", "arbitrage", "action_sensible"] as const;
export type TypeValidation = (typeof TYPES_VALIDATION)[number];
export const OPTIONS: Record<TypeValidation, string[]> = {
  brief: ["approuver", "corriger", "abandonner"],
  orientation: ["approuver", "corriger", "abandonner"],
  resultat: ["approuver", "corriger", "abandonner"],
  livraison: ["livrer", "archiver_sans_livrer"],
  blocage: ["relancer", "abandonner"],
  arbitrage: ["approuver", "corriger", "abandonner"],
  action_sensible: ["autoriser", "refuser"],
};

export type Validation = {
  id: string;
  type: TypeValidation;
  /** Porte ou étape concernée. */
  objet: string;
  question: string;
  /** Éléments à examiner (faits, sorties, chemins). */
  elements: string[];
  options: string[];
  statut: "en_attente" | "decidee" | "expiree" | "obsolete";
  creeLe: string;
  echeance: string;
  decision: { choix: string; commentaire: string; cible: string | null; decideur: string; le: string } | null;
  /** Vrai dès qu'une action « demander_validation » a été remise à l'orchestrateur : une seule notification. */
  notifiee?: boolean;
};

export type Porte = { id: string; type: "brief" | "orientation" | "resultat" | "livraison" | "distribution"; dependances: string[]; statut: "fermee" | "en_attente_humain" | "franchie"; validationId: string | null; auto: string | null };

export type Mission = {
  version: 1;
  id: string;
  cleIdempotence: string;
  typeProduction: string;
  objectif: string;
  demande: string;
  references: string[];
  /** Paramètres structurés de la demande (ex. style, couleurs, format pour le motion design). */
  parametres: Record<string, unknown>;
  statut: EtatMission;
  revision: number;
  creeLe: string;
  majLe: string;
  etapes: Etape[];
  portes: Porte[];
  validations: Validation[];
  /** Cycles de correction déjà faits (contrôle qualité automatique + humains). */
  cyclesCorrection: number;
  correctionActive: { cible: string; origine: string } | null;
  /** Remplacements de moteur d'exécution par cerveau (ex. rejeu « fixture » pour un test) : toujours visibles. */
  executeurs: Record<string, { type: "fixture"; source: string }>;
  erreurs: Erreur[];
  couts: { dureeMs: number; appelsLlm: number; coutUsd: number; renduSec: number };
  livraison: { fichier: string; le: string } | null;
  resultatFinal: { fichier: string; etape: string } | null;
  archiveeLe: string | null;
};

export const LIMITES = { maxTentatives: 3, maxCyclesCorrection: 3, echeanceValidationH: 48 };

// ---------- Plans de production ----------
type NoeudPlan = { id: string; cerveau: string; mode?: string; dependances: string[]; phase: Etape["phase"] } | { porte: Porte["type"]; id: string; dependances: string[] };

/**
 * Plans connus. « motion-preset » : seul format que le moteur sait produire de bout en bout aujourd'hui. Le contrôle
 * du script tourne EN PARALLÈLE de la direction motion (indépendants, mêmes entrées).
 */
export const PLANS: Record<string, { format: string; noeuds: NoeudPlan[] }> = {
  /**
   * Pilotage d'une commande Motion Design (socle de l'orchestrateur central) : le manager analyse la commande, vérifie
   * les ressources et prépare la distribution. Il ne produit rien ; la production est une mission « motion-design » distincte.
   */
  "pilotage-motion-design": {
    format: "motion",
    noeuds: [{ id: "manager", cerveau: "mg-motion-design", dependances: [], phase: "analyse" }],
  },
  /**
   * Commande Motion Design complète : le manager analyse et prépare la distribution ; la porte « distribution » ne
   * s'ouvre que si sa décision est « pret » (sinon blocage humain, aucune production) ; le worker cr-motion-design
   * produit avec les paramètres préparés par le manager ; le contrôle vérifie ; l'humain décide du résultat puis de la livraison.
   */
  "commande-motion-design": {
    format: "motion",
    noeuds: [
      { id: "manager", cerveau: "mg-motion-design", dependances: [], phase: "analyse" },
      { porte: "distribution", id: "porte-distribution", dependances: ["manager"] },
      { id: "motion-design", cerveau: "cr-motion-design", dependances: ["porte-distribution"], phase: "en_production" },
      { id: "controle-motion", cerveau: "cr-controle-creatif", mode: "motion-design", dependances: ["motion-design"], phase: "controle_qualite" },
      { porte: "resultat", id: "porte-resultat", dependances: ["controle-motion"] },
      { porte: "livraison", id: "porte-livraison", dependances: ["porte-resultat"] },
    ],
  },
  /** Bibliothèque Motion Design (20 styles du pack) : un cerveau produit, le contrôle vérifie, l'humain décide. */
  "motion-design": {
    format: "motion",
    noeuds: [
      { id: "motion-design", cerveau: "cr-motion-design", dependances: [], phase: "en_production" },
      { id: "controle-motion", cerveau: "cr-controle-creatif", mode: "motion-design", dependances: ["motion-design"], phase: "controle_qualite" },
      { porte: "resultat", id: "porte-resultat", dependances: ["controle-motion"] },
      { porte: "livraison", id: "porte-livraison", dependances: ["porte-resultat"] },
    ],
  },
  "motion-preset": {
    format: "motion",
    noeuds: [
      { id: "strategie", cerveau: "cr-stratege", dependances: [], phase: "analyse" },
      { porte: "brief", id: "porte-brief", dependances: ["strategie"] },
      { id: "scenario", cerveau: "cr-scenariste", dependances: ["porte-brief"], phase: "en_production" },
      { id: "direction-motion", cerveau: "cr-directeur-motion", dependances: ["scenario"], phase: "en_production" },
      { id: "controle-script", cerveau: "cr-controle-creatif", mode: "script", dependances: ["scenario"], phase: "controle_qualite" },
      { porte: "orientation", id: "porte-orientation", dependances: ["direction-motion", "controle-script"] },
      { id: "production", cerveau: "cr-production", dependances: ["porte-orientation"], phase: "en_production" },
      { id: "controle-video", cerveau: "cr-controle-creatif", mode: "video", dependances: ["production"], phase: "controle_qualite" },
      { porte: "resultat", id: "porte-resultat", dependances: ["controle-video"] },
      { porte: "livraison", id: "porte-livraison", dependances: ["porte-resultat"] },
    ],
  },
};

export const nouvelleMission = (o: { id: string; cleIdempotence: string; typeProduction: string; objectif: string; demande: string; references: string[]; parametres?: Record<string, unknown>; executeurs: Mission["executeurs"]; le: string }): Mission => {
  const plan = PLANS[o.typeProduction];
  const etapes: Etape[] = [];
  const portes: Porte[] = [];
  for (const n of plan?.noeuds ?? []) {
    if ("porte" in n) portes.push({ id: n.id, type: n.porte, dependances: n.dependances, statut: "fermee", validationId: null, auto: null });
    else etapes.push({ id: n.id, cerveau: n.cerveau, mode: n.mode ?? null, dependances: n.dependances, phase: n.phase, statut: "en_attente", tentatives: 0, maxTentatives: LIMITES.maxTentatives, bail: null, dernierJeton: null, sortie: null, simule: false, corrections: [], erreurs: [], executions: 0 });
  }
  return { version: 1, id: o.id, cleIdempotence: o.cleIdempotence, typeProduction: o.typeProduction, objectif: o.objectif, demande: o.demande, references: o.references, parametres: o.parametres ?? {}, statut: "recue", revision: 0, creeLe: o.le, majLe: o.le, etapes, portes, validations: [], cyclesCorrection: 0, correctionActive: null, executeurs: o.executeurs, erreurs: [], couts: { dureeMs: 0, appelsLlm: 0, coutUsd: 0, renduSec: 0 }, livraison: null, resultatFinal: null, archiveeLe: null };
};

// ---------- Lecture du graphe ----------
export const noeudFini = (m: Mission, id: string) => m.etapes.find((e) => e.id === id)?.statut === "terminee" || m.portes.find((p) => p.id === id)?.statut === "franchie";
export const etapePrete = (m: Mission, e: Etape) => e.statut === "en_attente" && e.dependances.every((d) => noeudFini(m, d));
export const sortieDe = (m: Mission, etapeId: string) => m.etapes.find((e) => e.id === etapeId)?.sortie ?? null;

/** Descendants d'un nœud (étapes et portes qui en dépendent, directement ou non). */
export const descendants = (m: Mission, id: string): string[] => {
  const out = new Set<string>();
  const visit = (x: string) => {
    for (const n of [...m.etapes, ...m.portes]) {
      if (n.dependances.includes(x) && !out.has(n.id)) {
        out.add(n.id);
        visit(n.id);
      }
    }
  };
  visit(id);
  return [...out];
};
/** Ascendants d'un nœud : cibles autorisées pour une correction demandée à une porte. */
export const ascendants = (m: Mission, id: string): string[] => {
  const out = new Set<string>();
  const visit = (x: string) => {
    const n = [...m.etapes, ...m.portes].find((y) => y.id === x);
    for (const d of n?.dependances ?? []) {
      if (!out.has(d)) {
        out.add(d);
        visit(d);
      }
    }
  };
  visit(id);
  return [...out];
};

/** Paramètres de production : ceux distribués par le manager s'il y en a un, sinon ceux de la mission. */
const demandeMotion = (m: Mission): Record<string, unknown> => {
  const d = (sortieDe(m, "manager")?.distribution as { parametres: Record<string, unknown> }[] | undefined)?.[0];
  return d ? d.parametres : m.parametres;
};

/** Entrée minimale d'un cerveau, construite UNIQUEMENT à partir des sorties terminées dont il dépend. */
export const entreeEtape = (m: Mission, e: Etape): Record<string, unknown> => {
  const s = (id: string) => sortieDe(m, id) ?? {};
  switch (e.id) {
    case "manager": return { commandeId: m.parametres.commandeId, service: m.parametres.service, client: m.parametres.client, objectif: m.objectif, brief: m.demande, parametres: m.parametres.production ?? {} };
    case "strategie": return { demande: m.demande, objectif: m.objectif, typeProduction: m.typeProduction, format: PLANS[m.typeProduction]?.format ?? null, missionId: m.id };
    case "scenario": return { brief: s("strategie").brief };
    case "direction-motion": return { brief: s("strategie").brief, script: s("scenario").script, preset: "recette-etapes" };
    case "controle-script": return { brief: s("strategie").brief, script: s("scenario").script };
    case "production": return { params: s("direction-motion").params };
    // Commande : le worker reçoit les paramètres préparés par le manager (profil client appliqué), pas la commande brute.
    case "motion-design": return { ...demandeMotion(m), brief: m.demande, objectif: m.objectif };
    case "controle-motion": return { demande: { ...demandeMotion(m), brief: m.demande, objectif: m.objectif }, production: s("motion-design") };
    case "controle-video": return { brief: s("strategie").brief, script: s("scenario").script, params: s("direction-motion").params, video: s("production").video, rapportExport: s("production").rapportExport, livraison: s("production").livraison };
    default: return {};
  }
};

/** Phase courante de la mission, déduite du graphe (priorités : terminal, blocage, attente humaine, correction, travail). */
export const etatDeduit = (m: Mission): EtatMission => {
  if (m.archiveeLe) return "archivee";
  if (m.statut === "annulee") return "annulee";
  if (m.livraison) return "livree";
  if (m.portes.find((p) => p.type === "livraison")?.statut === "franchie") return "approuvee";
  const attente = m.validations.filter((v) => (v.statut === "en_attente" || v.statut === "expiree") && v.type !== "action_sensible");
  if (m.etapes.some((e) => e.statut === "echouee") || attente.some((v) => v.type === "blocage" || v.statut === "expiree")) return "bloquee";
  if (attente.some((v) => v.type === "brief")) return "a_clarifier";
  if (attente.length) return "attente_validation";
  if (m.correctionActive) return "en_correction";
  const actives = m.etapes.filter((e) => e.statut === "en_cours" || etapePrete(m, e));
  // Plan sans porte entièrement exécuté (pilotage d'une commande) : la suite est planifiée, rien ne reste à faire ici.
  if (!m.portes.length && m.etapes.length && m.etapes.every((e) => e.statut === "terminee")) return "planifiee";
  if (!actives.length) return m.etapes.every((e) => e.statut === "en_attente") ? "recue" : m.statut;
  if (actives.some((e) => e.phase === "analyse")) return "analyse";
  // Plan figé (brief accepté) mais aucune étape de production encore commencée : planifiée.
  const productionCommencee = m.etapes.some((e) => e.phase !== "analyse" && (e.tentatives > 0 || e.statut !== "en_attente"));
  if (!productionCommencee) return "planifiee";
  return actives.some((e) => e.phase === "en_production") ? "en_production" : "controle_qualite";
};
