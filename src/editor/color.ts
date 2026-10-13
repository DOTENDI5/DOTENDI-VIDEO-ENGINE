// Calculs de couleur partagés (module pur) : luminance et contraste WCAG 2.x, mélange, teinte.
// Une seule source de vérité pour les sous-titres, les scènes graphiques et le système de design.

const parse = (hex: string): [number, number, number] | null => {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Luminance relative d'une couleur #RGB ou #RRGGBB ; null si la couleur n'est pas lisible. */
export const luminance = (hex: string): number | null => {
  const c = parse(hex);
  return c ? 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]) : null;
};

/** Rapport de contraste WCAG (1 à 21) ; null si une couleur n'est pas lisible. */
export const contrastRatio = (a: string, b: string): number | null => {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Mélange de deux couleurs (k = part de b), en majuscules ; couleur illisible renvoyée telle quelle. */
export const mixHex = (a: string, b: string, k: number) => {
  const x = parse(a);
  const y = parse(b);
  if (!x || !y) return a;
  const t = Math.min(1, Math.max(0, k));
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};

/** Saturation et clarté HSL (0..1) : distingue une couleur « vive » d'un neutre ou d'un pastel. */
export const hsl = (hex: string): { s: number; l: number } | null => {
  const c = parse(hex);
  if (!c) return null;
  const [r, g, b] = c.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s, l };
};

export const isHex = (v: unknown): v is string => typeof v === "string" && parse(v) !== null;
