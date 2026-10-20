// Morphing 2D, pur et testé : formes décrites par leur rayon en fonction de l'angle (mêmes angles d'échantillonnage
// pour toutes les formes, donc correspondance point à point garantie), et texte en cellules dont les lettres
// communes glissent d'un mot à l'autre. Aucune opacité : une lettre qui naît ou disparaît se déplie ou se replie.

export const SHAPE_POINTS = 96;
export type ShapeKind = "cercle" | "carre" | "triangle" | "losange";

/** Rayon d'un polygone régulier à k côtés (rayon circonscrit 1) dans la direction th, premier sommet à th0. */
const regular = (k: number, th: number, th0: number) => {
  const seg = (2 * Math.PI) / k;
  const a = (((th - th0) % seg) + seg) % seg;
  return Math.cos(Math.PI / k) / Math.cos(a - Math.PI / k);
};

/** Rayon unitaire de la forme dans la direction th. Carré = super-ellipse (coins arrondis), triangle pointé à droite. */
export const unitRadius = (kind: ShapeKind, th: number): number => {
  switch (kind) {
    case "cercle":
      return 1;
    case "carre": {
      const n = 8;
      return (Math.abs(Math.cos(th)) ** n + Math.abs(Math.sin(th)) ** n) ** (-1 / n);
    }
    case "triangle":
      return regular(3, th, 0) * 1.25;
    case "losange":
      return regular(4, th, 0) * 1.1;
  }
};

export type ShapeMorph = { from: ShapeKind; to: ShapeKind; p: number; cx: number; cy: number; rx: number; ry: number; rot: number };

/** Points de la forme intermédiaire (p = 0 : `from`, p = 1 : `to`). */
export const morphPoints = (m: ShapeMorph): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < SHAPE_POINTS; i++) {
    const th = (2 * Math.PI * i) / SHAPE_POINTS;
    const r = unitRadius(m.from, th) * (1 - m.p) + unitRadius(m.to, th) * m.p;
    pts.push([m.cx + m.rx * r * Math.cos(th + m.rot), m.cy + m.ry * r * Math.sin(th + m.rot)]);
  }
  return pts;
};

export const pointsAttr = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// ---------------------------------------------------------------- texte

/** Approche des capitales (em) ajoutée à chaque lettre. */
export const TRACKING_EM = 0.06;
/** Largeurs approximatives des capitales Archivo ExtraBold (em) : les lettres étroites ne laissent plus de trou. */
const CAP_EM: Record<string, number> = {
  A: 0.72, B: 0.7, C: 0.72, D: 0.74, E: 0.62, F: 0.58, G: 0.76, H: 0.76, I: 0.32, J: 0.54, K: 0.72, L: 0.58, M: 0.92,
  N: 0.76, O: 0.78, P: 0.68, Q: 0.78, R: 0.7, S: 0.66, T: 0.64, U: 0.74, V: 0.7, W: 1.0, X: 0.7, Y: 0.68, Z: 0.64, " ": 0.3,
};
export const charEm = (c: string) => CAP_EM[c.normalize("NFD")[0].toUpperCase()] ?? 0.7;

/** En dessous, une lettre repliée n'est plus dessinée (sinon un trait d'un pixel reste visible). */
export const MIN_SCALE = 0.02;

export type Glyph = { key: string; char: string; x: number; baseline: number; size: number; scaleY: number };

/** Paires (i, j) de lettres identiques gardées d'un mot à l'autre (plus longue sous-suite commune, ordre conservé). */
export const lcsPairs = (a: string[], b: string[]): [number, number][] => {
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] && a[i] !== " " ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j] && a[i] !== " ") {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return pairs;
};

export const wordWidth = (word: string, size: number) => [...word].reduce((w, c) => w + (charEm(c) + TRACKING_EM) * size, 0);
/** Centre horizontal de la lettre i d'un mot centré en cx. */
export const letterCenter = (word: string, i: number, cx: number, size: number) => {
  const chars = [...word];
  const before = chars.slice(0, i).reduce((w, c) => w + (charEm(c) + TRACKING_EM) * size, 0);
  return cx - wordWidth(word, size) / 2 + before + ((charEm(chars[i]) + TRACKING_EM) * size) / 2;
};
const cellX = letterCenter;

/**
 * Morphing de mot : à p = 0 le mot `a` (taille sa), à p = 1 le mot `b` (taille sb). Les lettres communes glissent,
 * les autres se replient (a) ou se déplient (b) depuis la ligne de base. `a` vide = apparition, `b` vide = disparition.
 */
export const morphText = (a: string, b: string, p: number, cx: number, baseline: number, sa: number, sb: number): Glyph[] => {
  const A = [...a];
  const B = [...b];
  const pairs = lcsPairs(A, B);
  const inA = new Map(pairs.map(([i, j]) => [i, j]));
  const inB = new Set(pairs.map(([, j]) => j));
  const size = sa + (sb - sa) * p;
  const out: Glyph[] = [];
  A.forEach((char, i) => {
    if (char === " ") return;
    const j = inA.get(i);
    if (j !== undefined) out.push({ key: `a${i}`, char, x: cellX(a, i, cx, sa) * (1 - p) + cellX(b, j, cx, sb) * p, baseline, size, scaleY: 1 });
    else if (1 - p >= MIN_SCALE) out.push({ key: `a${i}`, char, x: cellX(a, i, cx, sa), baseline, size: sa, scaleY: 1 - p });
  });
  B.forEach((char, j) => {
    if (char === " " || inB.has(j) || p < MIN_SCALE) return;
    out.push({ key: `b${j}`, char, x: cellX(b, j, cx, sb), baseline, size: sb, scaleY: p });
  });
  return out;
};
