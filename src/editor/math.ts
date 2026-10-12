import type { EasingId } from "./types.ts";

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Ressort léger (oscillateur amorti, forme analytique) : dépassement d'environ 9 %,
 * même résultat quel que soit l'ordre de calcul des frames.
 */
const springCurve = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const zeta = 0.6;
  const omega = 13;
  const omegaD = omega * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * omega * t);
  return 1 - decay * (Math.cos(omegaD * t) + ((zeta * omega) / omegaD) * Math.sin(omegaD * t));
};

export const ease = (id: EasingId, t: number): number => {
  const x = clamp(t);
  switch (id) {
    case "linear":
      return x;
    case "easeIn":
      return x * x * x;
    case "easeOut":
      return 1 - (1 - x) ** 3;
    case "easeInOut":
      return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    case "smooth":
      // « smootherstep » : vitesse ET accélération nulles aux deux extrémités (aucun à-coup).
      return x * x * x * (x * (x * 6 - 15) + 10);
    case "spring":
      return springCurve(x);
  }
};

/** Texte comparable : minuscules, sans accents ni ponctuation (pour les mots-clés). */
export const normalizeWord = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9']+/g, "")
    .replace(/^'+|'+$/g, "");

/** Identifiant déterministe court (FNV-1a) : un même plan produit les mêmes identifiants. */
export const stableId = (prefix: string, ...parts: (string | number)[]) => {
  let h = 0x811c9dc5;
  const str = parts.join("|");
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${prefix}_${(h >>> 0).toString(36)}`;
};

export const round3 = (x: number) => Math.round(x * 1000) / 1000;
