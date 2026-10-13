// Bibliothèque typographique des VIDÉOS (sous-titres et titres des scènes), construite à partir du
// catalogue des polices réellement présentes. Module pur : rien n'est supposé disponible si son
// fichier n'existe pas. Les polices de l'INTERFACE du logiciel sont à part (styles/global.css).

export type FontFileLike = {
  id: string;
  path: string;
  origin: "bibliotheque" | "systeme";
  ok: boolean;
  family: string | null;
  weight: number | null;
  italic: boolean;
  license: { status: "documentee" | "inconnue"; name: string | null };
  missingFrenchChars: string[];
};

export type FontUse = "sous-titres" | "titres";

export type FontFamilyEntry = {
  family: string;
  source: "assets" | "systeme";
  weights: number[];
  italic: boolean;
  /** Fichier chargé pour l'aperçu (le même que celui utilisé au rendu). */
  previewFile: { id: string; path: string; weight: number; italic: boolean } | null;
  license: string;
  uses: FontUse[];
  style: string;
  recommended: { sizePx: number; lineHeight: number; letterSpacingEm: number };
  warnings: string[];
};

/** Caractère des familles connues (style, usages, réglages conseillés pour 1080 px de large). */
const KNOWN: Record<string, { style: string; uses: FontUse[]; sizePx: number; lineHeight: number; letterSpacingEm: number }> = {
  Anton: { style: "Sans condensée très grasse", uses: ["sous-titres", "titres"], sizePx: 84, lineHeight: 1.05, letterSpacingEm: 0.01 },
  Archivo: { style: "Sans neutre, 9 graisses", uses: ["sous-titres", "titres"], sizePx: 72, lineHeight: 1.15, letterSpacingEm: 0 },
  "Archivo Condensed": { style: "Sans condensée", uses: ["sous-titres", "titres"], sizePx: 78, lineHeight: 1.1, letterSpacingEm: 0 },
  "Archivo SemiCondensed": { style: "Sans légèrement condensée", uses: ["sous-titres", "titres"], sizePx: 74, lineHeight: 1.12, letterSpacingEm: 0 },
  "Archivo ExtraCondensed": { style: "Sans très condensée", uses: ["titres"], sizePx: 90, lineHeight: 1.05, letterSpacingEm: 0.01 },
  "Archivo SemiExpanded": { style: "Sans légèrement large", uses: ["titres"], sizePx: 64, lineHeight: 1.15, letterSpacingEm: 0 },
  "Archivo Expanded": { style: "Sans large", uses: ["titres"], sizePx: 58, lineHeight: 1.15, letterSpacingEm: 0 },
  "Playfair Display": { style: "Serif à fort contraste", uses: ["titres"], sizePx: 72, lineHeight: 1.15, letterSpacingEm: 0 },
  Cinzel: { style: "Capitales romaines", uses: ["titres"], sizePx: 64, lineHeight: 1.15, letterSpacingEm: 0.04 },
  Caveat: { style: "Manuscrite", uses: ["titres"], sizePx: 84, lineHeight: 1.2, letterSpacingEm: 0 },
  "Shadows Into Light": { style: "Manuscrite légère", uses: ["titres"], sizePx: 80, lineHeight: 1.2, letterSpacingEm: 0 },
  "Eagle Lake": { style: "Calligraphique décorative", uses: ["titres"], sizePx: 60, lineHeight: 1.25, letterSpacingEm: 0 },
  Isometra: { style: "Display géométrique", uses: ["titres"], sizePx: 70, lineHeight: 1.1, letterSpacingEm: 0.02 },
  "Segoe UI": { style: "Sans système Windows", uses: ["sous-titres", "titres"], sizePx: 70, lineHeight: 1.15, letterSpacingEm: 0 },
  Arial: { style: "Sans système Windows", uses: ["sous-titres"], sizePx: 70, lineHeight: 1.15, letterSpacingEm: 0 },
  Verdana: { style: "Sans système large", uses: ["sous-titres"], sizePx: 62, lineHeight: 1.2, letterSpacingEm: 0 },
  "Trebuchet MS": { style: "Sans humaniste système", uses: ["sous-titres"], sizePx: 68, lineHeight: 1.15, letterSpacingEm: 0 },
  Georgia: { style: "Serif système", uses: ["sous-titres", "titres"], sizePx: 66, lineHeight: 1.2, letterSpacingEm: 0 },
  Impact: { style: "Sans condensée système", uses: ["sous-titres", "titres"], sizePx: 84, lineHeight: 1.05, letterSpacingEm: 0.01 },
};
const DEFAULT = { style: "Non classée (à tester)", uses: ["titres"] as FontUse[], sizePx: 70, lineHeight: 1.15, letterSpacingEm: 0 };

/** Graisse disponible la plus proche de celle voulue (évite le faux gras synthétisé par le navigateur). */
export const nearestWeight = (available: number[], wanted: number) =>
  available.length ? available.reduce((best, w) => (Math.abs(w - wanted) < Math.abs(best - wanted) ? w : best), available[0]) : wanted;

export const buildFontLibrary = (files: FontFileLike[]): FontFamilyEntry[] => {
  const groups = new Map<string, FontFileLike[]>();
  for (const f of files) {
    if (!f.ok || !f.family) continue;
    groups.set(f.family, [...(groups.get(f.family) ?? []), f]);
  }
  const out: FontFamilyEntry[] = [];
  for (const [family, list] of groups) {
    const weights = [...new Set(list.map((f) => f.weight ?? 400))].sort((a, b) => a - b);
    const upright = list.filter((f) => !f.italic);
    const pool = upright.length ? upright : list;
    const target = nearestWeight([...new Set(pool.map((f) => f.weight ?? 400))], 400);
    const pf = pool.find((f) => (f.weight ?? 400) === target) ?? null;
    const system = list.every((f) => f.origin === "systeme");
    const known = KNOWN[family] ?? DEFAULT;
    const missing = [...new Set(list.flatMap((f) => f.missingFrenchChars))];
    const warnings: string[] = [];
    let uses = [...known.uses];
    if (missing.length) {
      warnings.push(`Caractères français absents : ${missing.join(", ")} (remplacés par une autre police à l'affichage).`);
      uses = uses.filter((u) => u !== "sous-titres");
    }
    if (system) warnings.push("Police de Windows : présente sur ce PC seulement (pas sur un autre appareil).");
    const docLicense = list.find((f) => f.license.status === "documentee" && f.license.name)?.license.name ?? null;
    out.push({
      family,
      source: system ? "systeme" : "assets",
      weights,
      italic: list.some((f) => f.italic),
      previewFile: pf ? { id: pf.id, path: pf.path, weight: pf.weight ?? 400, italic: pf.italic } : null,
      license: docLicense ?? (system ? "Police fournie avec Windows : utilisable sur ce PC, non redistribuable" : "Licence non documentée : à vérifier avant diffusion"),
      uses,
      style: known.style,
      recommended: { sizePx: known.sizePx, lineHeight: known.lineHeight, letterSpacingEm: known.letterSpacingEm },
      warnings,
    });
  }
  // Polices des assets d'abord (embarquées dans le rendu), puis polices système ; ordre alphabétique.
  return out.sort((a, b) => (a.source === b.source ? a.family.localeCompare(b.family, "fr") : a.source === "assets" ? -1 : 1));
};
