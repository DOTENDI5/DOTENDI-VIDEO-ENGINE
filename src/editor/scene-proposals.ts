// Propositions de scènes à partir de la transcription.
// HEURISTIQUE : des règles sur le texte (expressions, majuscules, chiffres, ponctuation), pas une
// compréhension du sens. Chaque proposition dit quelle règle l'a déclenchée ; rien n'est appliqué
// au montage sans validation. En cas de doute, on propose une pause typographique plutôt qu'une
// illustration, et on n'invente jamais d'image : une image n'est proposée que si un fichier local
// porte le nom prononcé.
import { normalizeWord, stableId } from "./math.ts";
import { mapInterval } from "./timeline.ts";
import type { GraphicScene, MediaRef, SceneLayout, Timeline, Word } from "./types.ts";

export type SceneVisual = "visage" | "graphique" | "pause";

export type SceneProposal = {
  id: string;
  visual: SceneVisual;
  /** Règle qui a déclenché la proposition, en clair. */
  reason: string;
  /** 0..1 : confiance de la règle (pas une probabilité mesurée). */
  confidence: number;
  /** Phrase prononcée concernée et son intervalle (source et montage). */
  sentence: string;
  src: { start: number; end: number };
  edit: { start: number; end: number };
  /** Scène prête à accepter ; null pour un moment où l'on garde simplement le visage. */
  scene: GraphicScene | null;
};

export type MediaCandidate = { media: MediaRef; name: string };

type Sentence = { words: Word[]; text: string };

/** Découpe en phrases : ponctuation finale, ou pause de plus d'une seconde. */
export const splitSentences = (words: Word[]): Sentence[] => {
  const out: Sentence[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ words: cur, text: cur.map((w) => w.text).join(" ").replace(/\s+([,.!?…;:])/g, "$1").trim() });
    cur = [];
  };
  words.forEach((w, i) => {
    const next = words[i + 1];
    cur.push(w);
    if (/[.!?…]["»”]?$/.test(w.text.trim()) || (next && next.start - w.end > 1)) flush();
  });
  flush();
  return out;
};

const FILLERS = /^(voil[aà]|donc|bref|alors|bon|et|mais|en fait|du coup|enfin)[,\s]+/i;
const cleanEnd = (s: string) => s.replace(/[\s,;:]+$/, "").replace(/\.$/, "").trim();
/** Unité de sens courte : sans mot de liaison initial, au plus `max` mots. null si trop long. */
export const shortPhrase = (text: string, max = 7): string | null => {
  let t = text.trim();
  for (let i = 0; i < 3 && FILLERS.test(t); i++) t = t.replace(FILLERS, "");
  t = cleanEnd(t);
  if (!t) return null;
  const n = t.split(/\s+/).length;
  if (n > max) return null;
  return t.charAt(0).toLocaleUpperCase("fr-FR") + t.slice(1);
};

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase("fr-FR") + s.slice(1);
const NAME = "[A-ZÀ-ÖØ-Þ0-9][\\p{L}0-9'’-]*";
// Sans drapeau « i » : le nom doit commencer par une majuscule (« je suis content » n'est pas un nom).
const INTRO = new RegExp(String.raw`(?:^|\s)(?:[Jj]e m['’]appelle|[Mm]on nom est|[Mm]oi c['’]est|[Jj]e suis)\s+(${NAME}(?:\s+${NAME}){0,2})`, "u");
const PLACE = new RegExp(String.raw`(?:^|\s)([Ll]yc[ée]e|[Cc]oll[èe]ge|[ÉéEe]cole|[Uu]niversit[ée]|[Ff]acult[ée]|[Ii]nstitut|[Ee]ntreprise|[Ss]oci[ée]t[ée]|[Aa]ssociation|[Cc]lub|[Hh][ôo]pital|[Vv]ille)\s+(?:de\s+|du\s+|des\s+|d['’])?(${NAME}(?:\s+${NAME}){0,3})`, "u");
const YEAR = /\b(19|20)\d{2}\b/g;
const NUMBER = /(\d[\d\s.,]*\d|\d)\s*(%|€|euros?|ans|clients?|personnes|fois|millions?|milliards?|k)?/i;
const STEP = /^(d'abord|d’abord|premi[èe]rement|deuxi[èe]mement|ensuite|puis|enfin|et enfin|troisi[èe]mement)\b/i;
const EMOTION = /\b(belle|beau|magnifique|incroyable|[ée]mouvant|fi[eè]re?|heureux|heureuse|triste|difficile|ador[ée]|aim[ée]|passion|exp[ée]rience|merci|touch[ée])\b/i;
const CONCLUSION = /\b(voil[aà]|en r[ée]sum[ée]|pour conclure|en conclusion|retenez|c'est tout|c’est tout|bref)\b/i;
const DEFINITION = /\b(c'est-à-dire|c’est-à-dire|signifie|veut dire|on appelle|qu'est-ce que|qu’est-ce que)\b/i;
const CONTRAST = /\b(pas seulement|pas uniquement|ce n'est pas|ce n’est pas|n'est pas|n’est pas|transforme\w*|la diff[ée]rence)\b/i;
const STRONG = /(!|\bil faut\b|\btr[èe]s important\b|\bjamais\b|\btoujours\b|\bsurtout\b)/i;

/** Fichier local dont le nom contient le nom prononcé (ex. « lycee-victor-hugo.png »). */
export const findMedia = (name: string, media: MediaCandidate[]): MediaCandidate | null => {
  const tokens = name.split(/[\s'’-]+/).map(normalizeWord).filter(Boolean);
  if (!tokens.length) return null;
  const fileTokens = (f: string) => new Set(f.replace(/\.[^.]+$/, "").split(/[\s_\-.]+/).map(normalizeWord));
  return media.find((m) => {
    const ft = fileTokens(m.name);
    return tokens.every((t) => ft.has(t));
  }) ?? null;
};

const baseScene = (layout: SceneLayout, words: Word[], o: Partial<GraphicScene>): GraphicScene => ({
  id: stableId("sc", layout, words[0].id, words.at(-1)!.id),
  proposalId: null,
  layout,
  preset: null,
  title: "",
  subtitle: "",
  items: [],
  media: null,
  fromWordId: words[0].id,
  toWordId: words.at(-1)!.id,
  keepFace: false,
  palette: null,
  enter: "montee",
  exit: "fondu",
  ...o,
});

type Draft = { visual: SceneVisual; reason: string; confidence: number; scene: GraphicScene | null };

/** Règles appliquées à une phrase, de la plus spécifique à la plus générale. */
const ruleFor = (s: Sentence, isLast: boolean, media: MediaCandidate[]): Draft | null => {
  const text = s.text;
  const intro = text.match(INTRO);
  if (intro) {
    return { visual: "visage", reason: "Présentation (« je m'appelle… ») : le visage reste visible, le nom s'affiche en bandeau.", confidence: 0.8, scene: baseScene("nom", s.words, { title: intro[1], enter: "revelation" }) };
  }
  const place = text.match(PLACE);
  if (place) {
    const title = `${capitalize(place[1])} ${place[2]}`;
    // Le nom complet (« lycée » + « X ») doit figurer dans le nom du fichier : pas de rapprochement sur une seule lettre.
    const found = findMedia(`${place[1]} ${place[2]}`, media);
    return found
      ? { visual: "graphique", reason: `Établissement ou lieu nommé (« ${title} ») ; image locale trouvée : ${found.name}.`, confidence: 0.75, scene: baseScene("carte", s.words, { title, media: found.media, preset: "carteIllustree", enter: "fondu" }) }
      : { visual: "graphique", reason: `Établissement ou lieu nommé (« ${title} ») ; aucun logo ni photo locale à ce nom : composition typographique, rien d'inventé.`, confidence: 0.7, scene: baseScene("carte", s.words, { title, enter: "fondu" }) };
  }
  const years = [...text.matchAll(YEAR)].map((m) => m[0]);
  if (years.length >= 2) {
    return { visual: "graphique", reason: `Plusieurs dates (${years.join(", ")}) : chronologie.`, confidence: 0.7, scene: baseScene("etapes", s.words, { items: [...new Set(years)], preset: "chronologie", subtitle: shortPhrase(text.replace(YEAR, "").replace(/\s+/g, " "), 8) ?? "" }) };
  }
  const num = text.match(NUMBER);
  if (num && /\d/.test(num[0])) {
    const value = num[0].trim();
    const rest = shortPhrase(text.replace(num[0], " ").replace(/\s+/g, " "), 8);
    return { visual: "graphique", reason: `Chiffre prononcé (« ${value} »).`, confidence: 0.65, scene: baseScene("chiffre", s.words, { title: value, subtitle: rest ?? "", preset: "information" }) };
  }
  // Règles « pause » : si la phrase est trop longue pour être affichée, on passe à la règle suivante.
  if (DEFINITION.test(text)) {
    const p = shortPhrase(text, 8);
    if (p) return { visual: "pause", reason: "Explication ou définition : pause typographique sur la phrase courte.", confidence: 0.5, scene: baseScene("phrase", s.words, { title: p, enter: "fondu" }) };
  }
  if (/\?["»”]?$/.test(text)) {
    const p = shortPhrase(text, 10);
    if (p) return { visual: "pause", reason: "Question posée au spectateur : pause éditoriale sur la question.", confidence: 0.55, scene: baseScene("phrase", s.words, { title: `${p.replace(/\?$/, "")} ?`, enter: "fondu" }) };
  }
  if (CONCLUSION.test(text) || isLast) {
    const p = shortPhrase(text, 8);
    if (p) return { visual: "pause", reason: isLast && !CONCLUSION.test(text) ? "Phrase finale : pause éditoriale sobre." : "Conclusion (« voilà », « en résumé »…) : pause éditoriale.", confidence: isLast && !CONCLUSION.test(text) ? 0.45 : 0.6, scene: baseScene("phrase", s.words, { title: p, enter: "fondu", exit: "fondu" }) };
  }
  if (EMOTION.test(text)) {
    return { visual: "visage", reason: "Phrase émotionnelle : on garde le visage, l'expression compte plus qu'un graphique.", confidence: 0.6, scene: null };
  }
  if (CONTRAST.test(text)) {
    const p = shortPhrase(text, 10);
    if (p) return { visual: "pause", reason: "Affirmation construite sur un contraste (« pas seulement », « transforme »…) : phrase mise en avant.", confidence: 0.5, scene: baseScene("phrase", s.words, { title: p, preset: "typoDynamique", enter: "revelation" }) };
  }
  if (STRONG.test(text)) {
    const p = shortPhrase(text, 6);
    if (p) return { visual: "pause", reason: "Affirmation forte (« ! », « il faut »…) : mot-clé en typographie dynamique.", confidence: 0.45, scene: baseScene("motCle", s.words, { title: p, preset: "typoDynamique", enter: "revelation", exit: "rapide" }) };
  }
  return null;
};

/** Suites d'étapes (« d'abord… ensuite… enfin… ») : une seule scène pour toute la suite. */
const stepGroups = (sentences: Sentence[]) => {
  const groups: Sentence[][] = [];
  let cur: Sentence[] = [];
  for (const s of sentences) {
    if (STEP.test(s.text)) cur.push(s);
    else {
      if (cur.length >= 2) groups.push(cur);
      cur = [];
    }
  }
  if (cur.length >= 2) groups.push(cur);
  return groups;
};

export type ProposalOptions = {
  /** Écart minimal entre deux scènes, dans le montage. */
  minGapSec: number;
  /** Part maximale du montage occupée par des scènes plein écran. */
  maxCoverage: number;
  /** Rien de plein écran au tout début : on voit d'abord la personne. */
  introSec: number;
};
export const DEFAULT_PROPOSAL_OPTIONS: ProposalOptions = { minGapSec: 1.5, maxCoverage: 0.45, introSec: 1 };

/**
 * Propose des scènes pour les moments où un changement visuel apporte quelque chose.
 * Pas une scène par phrase : écart minimal, part maximale du montage, rien de plein écran
 * pendant l'introduction ; à conflit égal, la règle la plus sûre gagne.
 */
export const proposeScenes = (words: Word[], tl: Timeline, media: MediaCandidate[], opts: ProposalOptions = DEFAULT_PROPOSAL_OPTIONS): SceneProposal[] => {
  const total = tl.totalFrames / tl.fps;
  const sentences = splitSentences(words);
  const drafts: { s: Sentence; d: Draft }[] = [];
  const grouped = new Set<Sentence>();
  for (const g of stepGroups(sentences)) {
    g.forEach((s) => grouped.add(s));
    const all = g.flatMap((s) => s.words);
    const items = g.map((s) => shortPhrase(s.text.replace(STEP, ""), 5) ?? s.text.replace(STEP, "").trim().split(/\s+/).slice(0, 5).join(" "));
    drafts.push({ s: { words: all, text: g.map((s) => s.text).join(" ") }, d: { visual: "graphique", reason: `Suite d'étapes (${g.length}) annoncée par « d'abord / ensuite / enfin ».`, confidence: 0.7, scene: baseScene("etapes", all, { items, preset: "chronologie" }) } });
  }
  sentences.forEach((s, i) => {
    if (grouped.has(s)) return;
    const d = ruleFor(s, i === sentences.length - 1 && sentences.length > 1, media);
    if (d) drafts.push({ s, d });
  });

  const located = drafts
    .map(({ s, d }) => {
      const iv = mapInterval(tl, s.words[0].start, s.words.at(-1)!.end);
      return iv ? { s, d, iv } : null; // phrase entièrement coupée au montage
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // Sélection : les plus sûres d'abord, puis contraintes d'espacement et de couverture.
  const kept: typeof located = [];
  let covered = 0;
  for (const x of [...located].sort((a, b) => b.d.confidence - a.d.confidence || a.iv.start - b.iv.start)) {
    const full = x.d.scene !== null && x.d.scene.layout !== "nom";
    if (full) {
      if (x.iv.end <= opts.introSec) continue;
      const len = x.iv.end - x.iv.start;
      if (covered + len > opts.maxCoverage * total) continue;
      const clash = kept.some((k) => k.d.scene && k.d.scene.layout !== "nom" && x.iv.start < k.iv.end + opts.minGapSec && k.iv.start < x.iv.end + opts.minGapSec);
      if (clash) continue;
      covered += len;
    }
    kept.push(x);
  }
  return kept
    .sort((a, b) => a.iv.start - b.iv.start)
    .map(({ s, d, iv }) => {
      const id = d.scene ? d.scene.id : stableId("sc", "visage", s.words[0].id);
      return {
        id,
        visual: d.visual,
        reason: d.reason,
        confidence: d.confidence,
        sentence: s.text,
        src: { start: s.words[0].start, end: s.words.at(-1)!.end },
        edit: iv,
        scene: d.scene ? { ...d.scene, proposalId: id } : null,
      };
    });
};

/** Indices de sens partagés avec la bibliothèque B-roll (mêmes règles, une seule définition). */
export const SENTENCE_CUES = { intro: INTRO, place: PLACE, year: YEAR, number: NUMBER, step: STEP, conclusion: CONCLUSION, definition: DEFINITION, strong: STRONG, emotion: EMOTION };
