// Bibliothèque B-roll graphique : modèles de scènes classés par catégorie, recherche, filtres et
// suggestion d'après le sens de la phrase. Chaque modèle produit une GraphicScene ordinaire (même
// rendu, mêmes réglages, rattachée aux mots : elle suit les coupes). Module pur, testé.
// Suggestion = règles sur le texte (chiffres, dates, lieux, étapes…), pas une compréhension du sens.
import { type GridId, THEMATIC_PALETTES } from "./design-system.ts";
import { stableId } from "./math.ts";
import { SENTENCE_CUES as C, shortPhrase, splitSentences } from "./scene-proposals.ts";
import type { GraphicScene, SceneEnter, SceneExit, SceneLayout, ScenePresetId, Word } from "./types.ts";

export type BrollCategoryId = "data" | "kinetic" | "processus" | "produit" | "cartes" | "ui" | "transitions";

export const BROLL_CATEGORIES: { id: BrollCategoryId; label: string; available: boolean; note?: string }[] = [
  { id: "data", label: "Data & chiffres", available: true },
  { id: "kinetic", label: "Kinetic Typography", available: true },
  { id: "processus", label: "Explications & processus", available: true },
  { id: "produit", label: "Produit & 3D", available: false, note: "Pas encore disponible : demande une mise en page produit (image détourée) ; la 3D temps réel est écartée (pas de GPU)." },
  { id: "cartes", label: "Cartes & contextes", available: true },
  { id: "ui", label: "UI & technologie", available: false, note: "Pas encore disponible : demande une mise en page « fenêtre d'interface » à créer." },
  { id: "transitions", label: "Transitions éditoriales", available: true },
];

export type BrollTemplate = {
  id: string;
  category: BrollCategoryId;
  name: string;
  description: string;
  /** Intention visuelle : quand l'utiliser. */
  intent: string;
  tags: string[];
  layout: SceneLayout;
  preset: ScenePresetId;
  paletteId: string;
  enter: SceneEnter;
  exit: SceneExit;
  /** Grille imposée (sinon choisie automatiquement). */
  grid?: GridId;
};

export const BROLL_TEMPLATES: BrollTemplate[] = [
  { id: "chiffre-cle", category: "data", name: "Chiffre clé", description: "Le chiffre en très grand, la phrase courte dessous.", intent: "Un résultat, un prix, un pourcentage prononcé.", tags: ["chiffre", "statistique", "pourcentage", "prix", "résultat"], layout: "chiffre", preset: "information", paletteId: "dr-finance", enter: "montee", exit: "fondu" },
  { id: "chiffre-premium", category: "data", name: "Chiffre premium", description: "Chiffre révélé sur fond encre, accent or.", intent: "Un chiffre de prestige (années d'expérience, clients).", tags: ["chiffre", "luxe", "expérience", "clients"], layout: "chiffre", preset: "premiumSombre", paletteId: "dr-luxe", enter: "revelation", exit: "fondu" },
  { id: "mot-impact", category: "kinetic", name: "Mot-clé percutant", description: "Quelques mots en typographie dynamique, sortie rapide.", intent: "Une affirmation forte, une promesse.", tags: ["mot-clé", "impact", "affirmation", "typographie"], layout: "motCle", preset: "typoDynamique", paletteId: "dr-identite", enter: "revelation", exit: "rapide" },
  { id: "phrase-editoriale", category: "kinetic", name: "Phrase éditoriale", description: "La phrase courte, posée sur fond crème, beaucoup d'espace.", intent: "Une idée à retenir, une définition.", tags: ["phrase", "citation", "définition", "éditorial"], layout: "phrase", preset: "editorialBlanc", paletteId: "dr-editorial", enter: "fondu", exit: "fondu" },
  { id: "etapes", category: "processus", name: "Étapes numérotées", description: "Jusqu'à quatre étapes qui apparaissent l'une après l'autre.", intent: "Une méthode, une suite d'actions.", tags: ["étapes", "méthode", "processus", "liste", "comment"], layout: "etapes", preset: "information", paletteId: "dr-technologie", enter: "montee", exit: "fondu" },
  { id: "enumeration", category: "processus", name: "Énumération synchronisée", description: "Les éléments d'une liste apparaissent un à un, au moment où ils sont prononcés.", intent: "Une liste dite à voix haute : produits, services, arguments.", tags: ["liste", "énumération", "produits", "services", "arguments", "synchronisé"], layout: "etapes", preset: "information", paletteId: "dr-identite", enter: "fondu", exit: "fondu", grid: "baseline" },
  { id: "chronologie", category: "processus", name: "Chronologie", description: "Dates alignées sur un axe.", intent: "Un parcours, une histoire datée.", tags: ["dates", "années", "histoire", "parcours"], layout: "etapes", preset: "chronologie", paletteId: "dr-documentaire", enter: "montee", exit: "fondu" },
  { id: "lieu", category: "cartes", name: "Lieu et contexte", description: "Le nom du lieu ou de l'établissement, avec son image locale si elle existe.", intent: "Situer : une ville, une école, une entreprise.", tags: ["lieu", "ville", "école", "entreprise", "carte"], layout: "carte", preset: "carteIllustree", paletteId: "dr-documentaire", enter: "fondu", exit: "fondu" },
  { id: "bandeau-nom", category: "cartes", name: "Bandeau nom", description: "Nom en bandeau, le visage reste visible.", intent: "Présenter la personne qui parle.", tags: ["nom", "présentation", "bandeau", "intervenant"], layout: "nom", preset: "premiumSombre", paletteId: "dr-identite", enter: "revelation", exit: "fondu" },
  { id: "titre-chapitre", category: "transitions", name: "Titre de chapitre", description: "Titre plein écran qui ouvre une nouvelle partie.", intent: "Changer de sujet, annoncer une partie.", tags: ["titre", "chapitre", "transition", "partie"], layout: "titre", preset: "editorialBlanc", paletteId: "dr-narration", enter: "fondu", exit: "fondu" },
  { id: "question", category: "transitions", name: "Question au spectateur", description: "La question seule, en grand.", intent: "Relancer l'attention avant une réponse.", tags: ["question", "relance", "transition"], layout: "phrase", preset: "typoDynamique", paletteId: "dr-narration", enter: "revelation", exit: "fondu" },
];

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Recherche (sans accents, sur nom, description, intention et mots-clés) et filtre par catégorie. */
export const searchTemplates = (query: string, category: BrollCategoryId | null = null): BrollTemplate[] => {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  return BROLL_TEMPLATES.filter((t) => (!category || t.category === category) && terms.every((q) => fold([t.name, t.description, t.intent, ...t.tags].join(" ")).includes(q)));
};

export const MAX_SCENE_WORDS = 14;

/** Bloc qui contient l'instant t (ou le plus proche qui précède). */
const blockAt = (blocks: Word[][], srcSec: number): Word[] | null => {
  let best: Word[] | null = null;
  for (const b of blocks) {
    if (b[0].start <= srcSec + 1e-6) best = b;
    if (srcSec < b.at(-1)!.end) break;
  }
  return best ?? blocks[0] ?? null;
};

/** Passage d'au moins MIN_PASSAGE_WORDS mots : « Attention, » seul ne fait pas une scène. */
export const MIN_PASSAGE_WORDS = 3;

/**
 * Phrase de la transcription qui contient l'instant source t (ou la plus proche qui précède).
 * Transcription peu ponctuée (fréquent avec whisper) : une « phrase » peut couvrir toute la vidéo. Au-delà
 * de MAX_SCENE_WORDS, on redécoupe sur des limites faibles (pause ≥ 0,3 s, virgule, majuscule qui ouvre
 * une proposition — sauf après un sigle : « DR Studio » reste entier), on rattache les morceaux de moins
 * de MIN_PASSAGE_WORDS mots au suivant, puis on borne à MAX_SCENE_WORDS mots autour de la tête de lecture.
 */
export const sentenceAt = (words: Word[], srcSec: number): Word[] | null => {
  const sentence = blockAt(splitSentences(words).map((s) => s.words), srcSec);
  if (!sentence || sentence.length <= MAX_SCENE_WORDS) return sentence;
  const raw: Word[][] = [[]];
  sentence.forEach((w, i) => {
    const prev = sentence[i - 1];
    const acronym = !!prev && /^\p{Lu}{2,}$/u.test(prev.text);
    const weak = prev && (w.start - prev.end >= 0.3 || /[,;:]$/.test(prev.text) || (!acronym && /^\p{Lu}\p{Ll}/u.test(w.text)));
    if (weak && raw.at(-1)!.length) raw.push([]);
    raw.at(-1)!.push(w);
  });
  // Morceaux trop courts rattachés au suivant (ou au précédent pour le dernier), sans dépasser MAX_SCENE_WORDS.
  const chunks: Word[][] = [];
  for (const c of raw) {
    const last = chunks.at(-1);
    if (last && last.length < MIN_PASSAGE_WORDS && last.length + c.length <= MAX_SCENE_WORDS) last.push(...c);
    else chunks.push([...c]);
  }
  const tail = chunks.at(-1)!;
  if (chunks.length > 1 && tail.length < MIN_PASSAGE_WORDS && chunks.at(-2)!.length + tail.length <= MAX_SCENE_WORDS) chunks.splice(-2, 2, [...chunks.at(-2)!, ...tail]);
  const chunk = blockAt(chunks, srcSec)!;
  if (chunk.length <= MAX_SCENE_WORDS) return chunk;
  const i = Math.max(0, chunk.findIndex((w) => srcSec < w.end));
  const from = Math.min(Math.max(0, i - 4), chunk.length - MAX_SCENE_WORDS);
  return chunk.slice(from, from + MAX_SCENE_WORDS);
};

const textOf = (words: Word[]) => words.map((w) => w.text).join(" ");

// ---------- Énumération synchronisée ----------
/** Propositions de la transcription : limites sur ponctuation, pause ≥ 0,3 s ou majuscule qui ouvre une proposition (pas après un sigle). */
const SUBJECTS = new Set(["je", "tu", "il", "elle", "on", "nous", "vous", "ils", "elles"]);
/** Pronom sujet, élidé ou non (« je », « j'analyse », « nous »). */
const isSubject = (text: string) => {
  const t = text.toLocaleLowerCase("fr-FR").replace(/[’]/g, "'");
  return SUBJECTS.has(t.replace(/[.,;:!?]/g, "")) || /^j'\p{L}/u.test(t);
};
/** Conjonction de coordination en tête de proposition, ignorée pour comparer et afficher les éléments. */
const CONJ = /^(et|puis)$/i;
const body = (c: Word[]) => (c.length > 1 && CONJ.test(c[0].text) ? c.slice(1) : c);

export const clauses = (words: Word[]): Word[][] => {
  const out: Word[][] = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const acronym = !!prev && /^\p{Lu}{2,}$/u.test(prev.text);
    // Une proposition peut s'ouvrir sur une majuscule ou un sigle (« DR Studio ») ; jamais au milieu d'un sigle.
    // « …une stratégie et je mesure… » : « et » / « puis » suivi d'un pronom sujet ouvre une nouvelle proposition.
    const next = words[i + 1];
    const coordinated = !!next && /^(et|puis)$/i.test(w.text) && isSubject(next.text);
    const cut = !prev || w.start - prev.end >= 0.3 || /[,;:.!?]$/.test(prev.text) || (!acronym && /^\p{Lu}/u.test(w.text)) || coordinated;
    if (cut) out.push([]);
    out.at(-1)!.push(w);
  });
  return out;
};

const DETERMINERS = new Set(["le", "la", "les", "l'", "un", "une", "des", "du", "votre", "vos", "ton", "ta", "tes", "notre", "nos", "son", "sa", "ses", "leur", "leurs", "mon", "ma", "mes"]);
const lead = (c: Word[]) => body(c)[0].text.toLocaleLowerCase("fr-FR").replace(/[.,;:!?«»"]/g, "");
export const MAX_ENUM_ITEMS = 6;
const MAX_ITEM_WORDS = 5;

/**
 * Énumération prononcée autour de l'instant t : au moins deux propositions courtes (≤ 5 mots) qui se suivent
 * et commencent par le même mot (« montrez votre équipe, montrez vos produits… ») ou toutes par un
 * déterminant (« votre équipe, vos produits, vos locaux »). Règle sur le texte, pas une compréhension du sens.
 */
export const enumerationAt = (words: Word[], srcSec: number): Word[][] | null => {
  const cs = clauses(words);
  const at = cs.findIndex((c, i) => srcSec >= c[0].start - 1e-6 && srcSec < (cs[i + 1]?.[0].start ?? Infinity));
  if (at < 0) return null;
  const fits = (c: Word[]) => c.length <= MAX_ITEM_WORDS && c.length >= 1;
  // Même premier mot, tous un déterminant, ou tous un pronom sujet (« J'analyse, j'identifie…, je construis… »).
  const sameKind = (a: Word[], b: Word[]) =>
    lead(a) === lead(b) || (DETERMINERS.has(lead(a)) && DETERMINERS.has(lead(b))) || (isSubject(body(a)[0].text) && isSubject(body(b)[0].text));
  if (!fits(cs[at])) return null;
  let from = at;
  let to = at;
  while (from > 0 && fits(cs[from - 1]) && sameKind(cs[from - 1], cs[at])) from--;
  while (to < cs.length - 1 && fits(cs[to + 1]) && sameKind(cs[to + 1], cs[at])) to++;
  const group = cs.slice(from, to + 1).slice(0, MAX_ENUM_ITEMS);
  return group.length >= 2 ? group : null;
};

/** Contenu d'une énumération : verbe commun en sous-titre (« Montrez »), éléments sans ce mot répété. */
const enumerationContent = (group: Word[][]): Content & { itemWordIds: string[] } => {
  const common = group.every((c) => lead(c) === lead(group[0])) && !DETERMINERS.has(lead(group[0])) && group.every((c) => c.length >= 2);
  const items = group.map((c) => {
    const ws = common ? body(c).slice(1) : body(c);
    const t = textOf(ws).replace(/[\s,;:.]+$/, "");
    return t.charAt(0).toLocaleUpperCase("fr-FR") + t.slice(1);
  });
  const subtitle = common ? `${group[0][0].text.replace(/[.,;:]+$/, "").replace(/^./, (x) => x.toLocaleUpperCase("fr-FR"))}…` : "";
  return { title: "", subtitle, items, itemWordIds: group.map((c) => (common ? body(c)[1] : body(c)[0]).id) };
};

/** Modèles conseillés pour une phrase, du plus pertinent au moins pertinent, avec la règle appliquée. */
export const suggestTemplates = (text: string): { id: string; reason: string }[] => {
  const out: { id: string; reason: string }[] = [];
  const add = (id: string, reason: string) => out.some((o) => o.id === id) || out.push({ id, reason });
  if (C.intro.test(text)) add("bandeau-nom", "Présentation d'une personne.");
  if (C.place.test(text)) add("lieu", "Lieu ou établissement nommé.");
  if ((text.match(new RegExp(C.year.source, "g")) ?? []).length >= 2) add("chronologie", "Plusieurs dates.");
  const num = text.match(C.number);
  if (num && /\d/.test(num[0])) add("chiffre-cle", `Chiffre prononcé (« ${num[0].trim()} »).`);
  if (C.step.test(text) || /\b(étapes?|méthode|comment)\b/i.test(text)) add("etapes", "Méthode ou suite d'actions.");
  if (/\?["»”]?\s*$/.test(text)) add("question", "Question posée au spectateur.");
  if (C.definition.test(text) || C.conclusion.test(text)) add("phrase-editoriale", "Définition ou conclusion à retenir.");
  if (C.strong.test(text)) add("mot-impact", "Affirmation forte.");
  // Repli : une phrase éditoriale sobre plutôt qu'un effet gratuit.
  add("phrase-editoriale", "Aucun indice précis : mise en avant sobre de la phrase.");
  return out;
};

/** Nombre maximal de mots affichés par mise en page : au-delà, le modèle ne s'applique pas (jamais de phrase tronquée). */
export const MAX_TITLE_WORDS: Partial<Record<SceneLayout, number>> = { motCle: 5, titre: 6, phrase: 10 };
const MAX_QUESTION_WORDS = 12;

type Content = Pick<GraphicScene, "title" | "subtitle" | "items">;

/**
 * Contenu tiré de la phrase pour un modèle : on n'invente rien et on ne tronque jamais (couper « ne décident
 * pas » en « ne décident » inverse le sens). Si la phrase ne contient pas ce que le modèle montre, ou si elle
 * est trop longue pour la mise en page, on renvoie la raison au lieu d'une scène approximative.
 */
const contentFor = (t: BrollTemplate, text: string, words: Word[] = []): (Content & { itemWordIds?: string[] }) | { reason: string } => {
  if (t.id === "enumeration") {
    const group = words.length ? enumerationAt(words, words[0].start) : null;
    return group ? enumerationContent(group) : { reason: "Aucune énumération prononcée ici (au moins deux éléments courts qui se suivent)." };
  }
  const tooLong = (n: number) => ({ reason: `Phrase trop longue pour ce modèle (plus de ${n} mots) : choisissez un passage plus court.` });
  switch (t.layout) {
    case "chiffre": {
      const num = text.match(C.number);
      if (!num || !/\d/.test(num[0])) return { reason: "Aucun chiffre prononcé dans ce passage." };
      return { title: num[0].trim(), subtitle: shortPhrase(text.replace(num[0], " ").replace(/\s+/g, " "), 8) ?? "", items: [] };
    }
    case "etapes": {
      if (t.id === "chronologie") {
        const years = [...new Set(text.match(new RegExp(C.year.source, "g")) ?? [])];
        if (years.length < 2) return { reason: "Il faut au moins deux dates prononcées pour une chronologie." };
        return { title: "", subtitle: shortPhrase(text.replace(new RegExp(C.year.source, "g"), "").replace(/\s+/g, " "), 8) ?? "", items: years.slice(0, 4) };
      }
      const parts = text.split(/,|;|\bpuis\b|\bensuite\b|\bet enfin\b|\benfin\b/i).filter((p) => p.trim());
      const items = parts.map((p) => shortPhrase(p, 5));
      if (parts.length < 2) return { reason: "Il faut au moins deux étapes dans le passage (séparées par une virgule, « puis », « ensuite »…)." };
      if (items.some((x) => !x)) return { reason: "Une des étapes dépasse 5 mots : elle serait tronquée." };
      return { title: "", subtitle: "", items: (items as string[]).slice(0, 4) };
    }
    case "nom": {
      const m = text.match(C.intro);
      return m ? { title: m[1], subtitle: "", items: [] } : { reason: "Aucune présentation (« je m'appelle… ») dans ce passage." };
    }
    case "carte": {
      const m = text.match(C.place);
      return m ? { title: `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}`, subtitle: "", items: [] } : { reason: "Aucun lieu ni établissement nommé dans ce passage." };
    }
    default: {
      const max = t.id === "question" ? MAX_QUESTION_WORDS : (MAX_TITLE_WORDS[t.layout] ?? 10);
      const title = shortPhrase(text, max);
      if (!title) return tooLong(max);
      if (t.id === "question") {
        if (!/\?["»”]?$/.test(title)) return { reason: "Ce passage n'est pas une question." };
        // Typographie française : espace avant le point d'interrogation.
        return { title: title.replace(/\s*\?(["»”]?)$/, " ?$1"), subtitle: "", items: [] };
      }
      return { title, subtitle: "", items: [] };
    }
  }
};

/** Le modèle peut-il illustrer ce passage ? null si oui, sinon la raison (affichée dans la bibliothèque). */
export const templateUnfitReason = (t: BrollTemplate, words: Word[]): string | null => {
  const c = contentFor(t, textOf(words), words);
  return "reason" in c ? c.reason : null;
};

/**
 * Scène prête à prévisualiser ou insérer, rattachée aux mots de la phrase ; null si le modèle ne convient pas.
 * Fond uni : la palette thématique du modèle n'est pas remplacée par le dégradé du projet.
 */
export const sceneFromTemplate = (t: BrollTemplate, words: Word[]): GraphicScene | null => {
  const c = contentFor(t, textOf(words), words);
  if ("reason" in c) return null;
  const palette = THEMATIC_PALETTES.find((p) => p.id === t.paletteId)?.palette ?? null;
  return {
    id: stableId("lib", t.id, words[0].id, words.at(-1)!.id),
    proposalId: null,
    layout: t.layout,
    preset: t.preset,
    ...c,
    media: null,
    fromWordId: words[0].id,
    toWordId: words.at(-1)!.id,
    keepFace: false,
    palette,
    enter: t.enter,
    exit: t.exit,
    gradient: "uni",
    ...(t.grid ? { grid: t.grid } : {}),
  };
};

/** Mots que le modèle illustre autour de l'instant t : l'énumération entière pour ce modèle, sinon le passage. */
export const passageFor = (t: BrollTemplate, words: Word[], srcSec: number): Word[] | null =>
  (t.id === "enumeration" ? enumerationAt(words, srcSec)?.flat() : null) ?? sentenceAt(words, srcSec);
