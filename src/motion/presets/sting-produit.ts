// Prototype « Sting produit » (inspiré de la référence 3, adapté en 2D) — NON généralisé : un seul film de 12 s,
// carré 1080×1080, 30 i/s, images f0–f359. Ce module est pur (aucun React) : tables d'images clés, coupes,
// frappe du prompt, défilement. Tout est une fonction CONTINUE du numéro d'image (pas de Math.random, pas de
// Math.floor sur un mouvement), pour que l'aperçu et le rendu donnent exactement la même image.

export const STING_FPS = 30;
export const STING_SIZE = 1080;
export const STING_FRAMES = 360;

/** Plans : [première image, dernière image]. Coupes sèches à f72, f101, f159 (les autres passent par un flou). */
export const STING_SHOTS = {
  entete: [0, 71],
  icone: [72, 100],
  prompt: [101, 158],
  reponse: [159, 186],
  carte: [187, 214],
  cartes: [215, 244],
  disque: [245, 300],
  fin: [301, 359],
} as const;
export type StingShot = keyof typeof STING_SHOTS;

export const shotAt = (frame: number): { shot: StingShot; local: number } => {
  for (const [shot, [a, b]] of Object.entries(STING_SHOTS) as [StingShot, readonly [number, number]][]) {
    if (frame >= a && frame < b + 1) return { shot, local: frame - a };
  }
  return { shot: "fin", local: frame - STING_SHOTS.fin[0] };
};

/** Textes du film : valeurs DR STUDIO par défaut, aucune marque tierce. */
export type StingTexts = {
  produit: string;
  pastille: string;
  prompt: string;
  fil: string;
  titrePage: string;
  corps: string;
  phraseCle: string;
  carteTitre: string;
  carteSous: string;
  carte1: string;
  carte2: string;
  module1: string;
  module2: string;
  signature: string;
};

export const STING_DEFAULT_TEXTS: StingTexts = {
  produit: "DR STUDIO",
  pastille: "Motion",
  prompt: "Monte ma vidéo de lancement",
  fil: "Motion Library  ›  Leçon 2",
  titrePage: "2.1 Choisir une référence",
  corps: "Chaque mouvement part déjà lancé et ralentit vers sa place. Le flou suit la vitesse. On règle le rythme image par image, puis la musique décide des coupes.",
  phraseCle: "image par image",
  carteTitre: "Lancement",
  carteSous: "Module 3 · 6 leçons",
  carte1: "Rythme",
  carte2: "Son",
  module1: "Module 3",
  module2: "Module 5",
  signature: "DR STUDIO",
};

/** Palette claire « keynote », bleu nuit DR STUDIO en profondeur, jaune DR STUDIO en accent unique. Ni violet ni orange. */
export const STING_PALETTE = {
  page: "#FBFCFE",
  brume: "#BCD2EE",
  glace: "#E7F0FA",
  sol: "#DCEBFB",
  nuit: "#0A1F44",
  nuitClair: "#1E3A6E",
  ciel: ["#1E3A6E", "#6C93C9"] as const,
  bleu: "#2F6BFF",
  cyan: "#3CC8F0",
  jaune: "#FFD23F",
  gris: "#B9BCC2",
  encre: "#0E1320",
  blanc: "#FFFFFF",
};

// ---------------------------------------------------------------- courbes

export type Ease = (t: number) => number;
export const linear: Ease = (t) => t;
export const easeOut: Ease = (t) => 1 - (1 - t) ** 3;
export const easeIn: Ease = (t) => t ** 3;
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Ease-out exponentiel : chaque image parcourt ~15 % de la distance restante (entrée « déjà en mouvement »). */
export const expoOut: Ease = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

/**
 * Table d'images clés : interpolation entre [image, valeur] voisins avec la courbe donnée ; valeur constante
 * avant la première et après la dernière clé. Continue en `frame` (les demi-images donnent une valeur exacte).
 */
export const kf = (frame: number, keys: readonly (readonly [number, number])[], ease: Ease = linear): number => {
  if (frame <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1] = keys[i];
    if (frame <= f1) {
      const [f0, v0] = keys[i - 1];
      return v0 + (v1 - v0) * ease((frame - f0) / (f1 - f0));
    }
  }
  return keys[keys.length - 1][1];
};

/** Hachage déterministe dans [0, 1) — remplace Math.random (même valeur à chaque rendu). */
export const hash01 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- frappe du prompt

/**
 * Nombre de caractères visibles du prompt à l'image `frame` (plan prompt, image locale). Environ un caractère par
 * image de f20 à la fin, avec une pause d'une image tous les 2 ou 3 caractères (rythme de frappe humain, déterministe).
 * Renvoie un entier : c'est un TEXTE, pas un mouvement.
 */
export const typedChars = (local: number, length: number, start = 20, end = 49): number => {
  if (local < start) return 0;
  if (local >= end) return length;
  // Horaire de frappe : pauses aux positions 3, 5, 8, 10, 13… (alternance 3 / 2), puis remise à l'échelle sur [start, end].
  const raw: number[] = [];
  let t = 0;
  for (let i = 0; i < length; i++) {
    raw.push(t);
    t += i % 5 === 2 || i % 5 === 4 ? 2 : 1;
  }
  const scale = (end - start) / Math.max(1, t);
  let n = 0;
  for (const r of raw) if (start + r * scale <= local) n++;
  return n;
};

// ---------------------------------------------------------------- défilement de la page réponse

/** Décalage vertical (px) de la page réponse : arrive 420 px trop bas, se pose à f21 (local), puis glisse de 6 px. */
export const PAGE_SCROLL: readonly (readonly [number, number])[] = [
  [0, 420], [1, 315], [2, 210], [3, 170], [4, 140], [5, 116], [6, 96], [7, 81], [10, 46], [13, 26], [16, 14], [21, 0], [27, -6],
];
export const pageOffset = (local: number) => kf(local, PAGE_SCROLL);
/** Flou de la page (px) : 10 au raccord (24 effaçait le texte), lisible dès l'image 5. */
export const pageBlur = (local: number) => kf(local, [[0, 10], [2, 5], [5, 1.2], [8, 0]], linear);

/** Opacité maximale du voile clair autour de la coupe f158 → f159 : jamais assez pour effacer l'image. */
export const FLASH_MAX = { sortie: 0.45, entree: 0.35 } as const;

/**
 * Découpe le corps de la page en lignes de `maxChars` caractères au plus, sans jamais couper la phrase clé
 * (elle reste un seul jeton). Chaque jeton garde son espace d'avant : une ponctuation collée (« , ») reste collée
 * et ne commence jamais une ligne. Le découpage est fait ICI, pas par le navigateur : on sait donc sur quelle
 * ligne et à quelle colonne tombe la phrase clé, et le curseur peut s'arrêter dessous.
 */
export const wrapWithPhrase = (text: string, phrase: string, maxChars: number): string[][] => {
  const at = phrase ? text.indexOf(phrase) : -1;
  const words = (part: string) => part.match(/\s*\S+/g) ?? [];
  const tokens = at < 0 ? words(text) : [...words(text.slice(0, at)), (/\s$/.test(text.slice(0, at)) ? " " : "") + phrase, ...words(text.slice(at + phrase.length))];
  const lines: string[][] = [[]];
  let len = 0;
  for (const tok of tokens) {
    const line = lines[lines.length - 1];
    const glued = !/^\s/.test(tok);
    if (line.length && !glued && len + tok.length > maxChars) {
      lines.push([tok.trimStart()]);
      len = tok.trimStart().length;
    } else {
      const t = line.length ? tok : tok.trimStart();
      line.push(t);
      len += t.length;
    }
  }
  return lines;
};

/** Position (ligne, caractères avant) de la phrase clé dans les lignes découpées ; null si absente. */
export const phrasePosition = (lines: string[][], phrase: string) => {
  for (let li = 0; li < lines.length; li++) {
    const ti = lines[li].findIndex((tok) => tok.trimStart() === phrase);
    if (ti >= 0) {
      const tok = lines[li][ti];
      return { line: li, charsBefore: lines[li].slice(0, ti).join("").length + (tok.length - tok.trimStart().length) };
    }
  }
  return null;
};

/** Largeur approximative d'un texte Archivo (em moyen par graisse) — ajustement de la ligne d'en-tête seulement. */
export const approxTextWidth = (text: string, size: number, weight: 400 | 500 | 600 | 700 | 800 = 600) =>
  text.length * size * ({ 400: 0.54, 500: 0.56, 600: 0.6, 700: 0.62, 800: 0.65 } as const)[weight];

/** Ligne d'en-tête (disque + nom + pastille) ramenée dans x474–1063 si le nom est long : on réduit le tout. */
export const lockupScale = (name: string, pill: string) => {
  const total = 132 + 26 + approxTextWidth(name, 60, 600) + 22 + (approxTextWidth(pill, 30, 600) + 48);
  return Math.min(1, (1063 - 474) / total);
};
