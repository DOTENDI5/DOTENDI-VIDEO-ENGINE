// Agents créatifs DOTENDI — contrats des sorties (brief, script). Données déclaratives : chaque sortie d'agent passe
// par son validateur, qui renvoie la liste des problèmes (vide = conforme). Rien n'est corrigé en silence.
// Règles reprises de Notion (« Projet Agents IA Marketing », « Motion design — cahier des charges ») : distinguer faits,
// hypothèses et informations manquantes ; aucun prix dans une sortie créative (le devis vient du catalogue validé).

export const CREATIF_VERSION = 1;

export const FORMATS_CREATIFS = ["motion", "affiche", "avatar", "video-produit"] as const;
export type FormatCreatif = (typeof FORMATS_CREATIFS)[number];

/** Intentions de voix off (Notion, cahier motion §4.4) ; « neutre » pour une réplique sans intention particulière. */
export const INTENTIONS_VOIX = ["enthousiasme", "confiance", "suspense", "urgence", "proximite", "gravite", "neutre"] as const;
export type IntentionVoix = (typeof INTENTIONS_VOIX)[number];

export type Brief = {
  version: typeof CREATIF_VERSION;
  dossierId: string;
  /** Demande d'origine, mot pour mot (peut citer un budget : ce sont les mots du client). */
  demande: string;
  format: FormatCreatif;
  objectif: string;
  cible: string;
  tension: string;
  promesse: string;
  preuves: string[];
  objections: string[];
  cta: string;
  canaux: string[];
  faits: string[];
  hypotheses: string[];
  /** Informations à demander au client ; obligatoire dès qu'un champ essentiel est vide. */
  manquants: string[];
};

export type Replique = { texte: string; intention: IntentionVoix; voixOff: boolean };

export type Script = {
  version: typeof CREATIF_VERSION;
  dossierId: string;
  format: FormatCreatif;
  hook: string;
  repliques: Replique[];
  cta: string;
  dureeCibleSec: number;
};

export const DOSSIER_ID = /^[a-z0-9][a-z0-9-]{2,59}$/;

const MONTANT = /\d[\d\s.,]*\s?(?:f\s?cfa|xof|€|eur(?:os?)?\b|usd\b|\$|francs?\b)|(?:€|\$)\s?\d[\d\s.,]*/gi;

/** Montants avec devise trouvés dans un texte (vide = aucun prix). */
export const detecterPrix = (texte: string): string[] => (texte.match(MONTANT) ?? []).map((m) => m.trim());

const isObject = (raw: unknown): raw is Record<string, unknown> => typeof raw === "object" && raw !== null && !Array.isArray(raw);
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** Vérifie les champs communs ; renvoie les problèmes. */
const checkCommon = (r: Record<string, unknown>, problems: string[]) => {
  if (r.version !== CREATIF_VERSION) problems.push(`Version non prise en charge : ${String(r.version)} (attendue ${CREATIF_VERSION}).`);
  if (typeof r.dossierId !== "string" || !DOSSIER_ID.test(r.dossierId)) problems.push(`Identifiant de dossier invalide : « ${String(r.dossierId)} » (minuscules, chiffres, tirets).`);
  if (!FORMATS_CREATIFS.includes(r.format as FormatCreatif)) problems.push(`Format inconnu : ${String(r.format)}.`);
};

/** Signale tout montant dans les textes produits par un agent. */
const checkPrix = (champs: Record<string, string | string[]>, problems: string[]) => {
  for (const [nom, v] of Object.entries(champs)) {
    const prix = (Array.isArray(v) ? v : [v]).flatMap(detecterPrix);
    if (prix.length) problems.push(`Champ « ${nom} » : prix interdit dans une sortie créative (${prix.join(", ")}).`);
  }
};

const ESSENTIELS = ["objectif", "cible", "promesse", "cta"] as const;
const TEXTES_BRIEF = ["demande", "objectif", "cible", "tension", "promesse", "cta"] as const;
const LISTES_BRIEF = ["preuves", "objections", "canaux", "faits", "hypotheses", "manquants"] as const;

export const validateBrief = (raw: unknown): string[] => {
  if (!isObject(raw)) return ["Brief absent ou invalide."];
  const problems: string[] = [];
  checkCommon(raw, problems);
  for (const k of TEXTES_BRIEF) if (typeof raw[k] !== "string") problems.push(`Champ « ${k} » : texte attendu.`);
  for (const k of LISTES_BRIEF) if (!isStringArray(raw[k])) problems.push(`Champ « ${k} » : liste de textes attendue.`);
  if (problems.length) return problems;
  const b = raw as Brief;
  if (!b.demande.trim()) problems.push("La demande d'origine du client est vide.");
  const vides = ESSENTIELS.filter((k) => !b[k].trim());
  if (vides.length && !b.manquants.length) problems.push(`Champs vides (${vides.join(", ")}) sans liste « manquants » : dire ce qu'il faut demander au client.`);
  // La demande d'origine est exclue : ce sont les mots du client, qui peut citer son budget.
  checkPrix({ objectif: b.objectif, cible: b.cible, tension: b.tension, promesse: b.promesse, cta: b.cta, preuves: b.preuves, objections: b.objections, faits: b.faits, hypotheses: b.hypotheses }, problems);
  return problems;
};

export const validateScript = (raw: unknown): string[] => {
  if (!isObject(raw)) return ["Script absent ou invalide."];
  const problems: string[] = [];
  checkCommon(raw, problems);
  if (typeof raw.hook !== "string" || !raw.hook.trim()) problems.push("Hook vide.");
  if (typeof raw.cta !== "string" || !raw.cta.trim()) problems.push("Appel à l'action vide.");
  const d = Number(raw.dureeCibleSec);
  if (!Number.isFinite(d) || d <= 0 || d > 120) problems.push(`Durée cible invalide : ${String(raw.dureeCibleSec)} s (1 à 120).`);
  if (!Array.isArray(raw.repliques) || !raw.repliques.length) {
    problems.push("Aucune réplique.");
    return problems;
  }
  raw.repliques.forEach((x: unknown, i: number) => {
    if (!isObject(x) || typeof x.texte !== "string" || !x.texte.trim()) problems.push(`Réplique ${i + 1} : texte vide.`);
    else if (!INTENTIONS_VOIX.includes(x.intention as IntentionVoix)) problems.push(`Réplique ${i + 1} : intention inconnue « ${String(x.intention)} ».`);
    else if (typeof x.voixOff !== "boolean") problems.push(`Réplique ${i + 1} : voixOff doit être vrai ou faux.`);
  });
  if (problems.length) return problems;
  const s = raw as Script;
  checkPrix({ hook: s.hook, cta: s.cta, repliques: s.repliques.map((x) => x.texte) }, problems);
  return problems;
};
