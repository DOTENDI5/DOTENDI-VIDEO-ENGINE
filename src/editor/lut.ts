// LUT 3D au format .cube (Adobe / Resolve) : lecture, validation, application.
// La même formule sert à l'aperçu (navigateur) et est reproduite par FFmpeg au rendu
// (lut3d interp=trilinear + mélange linéaire en RVB) : un test vérifie que les deux concordent.

export type CubeLut = {
  title: string | null;
  size: number;
  domainMin: [number, number, number];
  domainMax: [number, number, number];
  /** size³ triplets RVB (0..1 en principe), rouge variant le plus vite (convention .cube). */
  data: Float32Array;
};

export class LutError extends Error {}

/**
 * Lit un fichier .cube. Refuse explicitement : LUT 1D (non prise en charge ici), taille absente
 * ou hors limites, nombre de valeurs incorrect, valeurs non numériques.
 */
export const parseCube = (text: string): CubeLut => {
  let title: string | null = null;
  let size = 0;
  let has1d = false;
  const domainMin: [number, number, number] = [0, 0, 0];
  const domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n].trim();
    if (!line || line.startsWith("#")) continue;
    const [key, ...rest] = line.split(/\s+/);
    if (key === "TITLE") title = line.slice(5).trim().replace(/^"|"$/g, "") || null;
    else if (key === "LUT_3D_SIZE") size = Number(rest[0]);
    else if (key === "LUT_1D_SIZE") has1d = true;
    else if (key === "DOMAIN_MIN" || key === "DOMAIN_MAX") {
      const v = rest.slice(0, 3).map(Number);
      if (v.length !== 3 || !v.every(Number.isFinite)) throw new LutError(`Ligne ${n + 1} : ${key} invalide.`);
      (key === "DOMAIN_MIN" ? domainMin : domainMax).splice(0, 3, ...v);
    } else if (/^[A-Z_0-9]+$/.test(key) && Number.isNaN(Number(key))) {
      // Mot-clé inconnu (LUT_3D_INPUT_RANGE…) : ignoré.
    } else {
      const v = [key, ...rest].slice(0, 3).map(Number);
      if (v.length !== 3 || !v.every(Number.isFinite)) throw new LutError(`Ligne ${n + 1} : valeurs RVB invalides (« ${line.slice(0, 40)} »).`);
      values.push(v[0], v[1], v[2]);
    }
  }
  if (has1d && !size) throw new LutError("LUT 1D (LUT_1D_SIZE) : non prise en charge, utilisez une LUT 3D.");
  if (!size) throw new LutError("LUT_3D_SIZE absent : ce fichier n'est pas une LUT 3D .cube.");
  if (!Number.isInteger(size) || size < 2 || size > 129) throw new LutError(`LUT_3D_SIZE ${size} hors limites (2 à 129).`);
  if (values.length !== size ** 3 * 3) throw new LutError(`Nombre de valeurs incorrect : ${values.length / 3} triplets pour ${size ** 3} attendus.`);
  if (domainMax.some((m, i) => m <= domainMin[i])) throw new LutError("DOMAIN_MIN doit être inférieur à DOMAIN_MAX.");
  return { title, size, domainMin, domainMax, data: Float32Array.from(values) };
};

/** Applique la LUT à une couleur (0..1), interpolation trilinéaire (comme lut3d interp=trilinear). */
export const lookup = (lut: CubeLut, r: number, g: number, b: number): [number, number, number] => {
  const n = lut.size - 1;
  const norm = (v: number, i: number) => Math.min(1, Math.max(0, (v - lut.domainMin[i]) / (lut.domainMax[i] - lut.domainMin[i]))) * n;
  const fr = norm(r, 0);
  const fg = norm(g, 1);
  const fb = norm(b, 2);
  const r0 = Math.min(n - 1, Math.floor(fr));
  const g0 = Math.min(n - 1, Math.floor(fg));
  const b0 = Math.min(n - 1, Math.floor(fb));
  const dr = fr - r0;
  const dg = fg - g0;
  const db = fb - b0;
  const s = lut.size;
  const d = lut.data;
  const at = (ri: number, gi: number, bi: number, c: number) => d[((bi * s + gi) * s + ri) * 3 + c];
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const c00 = at(r0, g0, b0, c) * (1 - dr) + at(r0 + 1, g0, b0, c) * dr;
    const c10 = at(r0, g0 + 1, b0, c) * (1 - dr) + at(r0 + 1, g0 + 1, b0, c) * dr;
    const c01 = at(r0, g0, b0 + 1, c) * (1 - dr) + at(r0 + 1, g0, b0 + 1, c) * dr;
    const c11 = at(r0, g0 + 1, b0 + 1, c) * (1 - dr) + at(r0 + 1, g0 + 1, b0 + 1, c) * dr;
    out[c] = (c00 * (1 - dg) + c10 * dg) * (1 - db) + (c01 * (1 - dg) + c11 * dg) * db;
  }
  return out;
};

/**
 * Applique la LUT à des pixels RVB(A) 8 bits avec une intensité 0..1 :
 * résultat = original × (1 − k) + corrigé × k, calculé en RVB (même espace que FFmpeg au rendu).
 * k = 0 renvoie exactement l'original ; k = 1 le look complet.
 */
export const applyLutToPixels = (pixels: Uint8ClampedArray | Uint8Array, channels: 3 | 4, lut: CubeLut, intensity: number) => {
  const k = Math.min(1, Math.max(0, intensity));
  if (k === 0) return pixels;
  for (let i = 0; i < pixels.length; i += channels) {
    const r = pixels[i] / 255;
    const g = pixels[i + 1] / 255;
    const b = pixels[i + 2] / 255;
    const [lr, lg, lb] = lookup(lut, r, g, b);
    pixels[i] = Math.round(Math.min(1, Math.max(0, r + (lr - r) * k)) * 255);
    pixels[i + 1] = Math.round(Math.min(1, Math.max(0, g + (lg - g) * k)) * 255);
    pixels[i + 2] = Math.round(Math.min(1, Math.max(0, b + (lb - b) * k)) * 255);
  }
  return pixels;
};

/** Génère une LUT .cube à partir d'une fonction couleur → couleur (utile pour les LUTs de test). */
export const writeCube = (title: string, size: number, fn: (r: number, g: number, b: number) => [number, number, number]) => {
  const lines = [`TITLE "${title}"`, `LUT_3D_SIZE ${size}`, "DOMAIN_MIN 0.0 0.0 0.0", "DOMAIN_MAX 1.0 1.0 1.0"];
  for (let b = 0; b < size; b++)
    for (let g = 0; g < size; g++)
      for (let r = 0; r < size; r++) {
        const o = fn(r / (size - 1), g / (size - 1), b / (size - 1)).map((v) => Math.min(1, Math.max(0, v)).toFixed(6));
        lines.push(o.join(" "));
      }
  return `${lines.join("\n")}\n`;
};

/**
 * LUT pré-mélangée à l'intensité k : L'(c) = c × (1 − k) + L(c) × k sur chaque nœud de la grille.
 * L'interpolation trilinéaire étant exacte pour l'identité (fonction linéaire), appliquer L' donne
 * EXACTEMENT le mélange original/corrigé — en un seul passage FFmpeg (bien plus rapide).
 */
export const blendLut = (lut: CubeLut, k: number): CubeLut => {
  const t = Math.min(1, Math.max(0, k));
  const s = lut.size;
  const data = new Float32Array(lut.data.length);
  for (let b = 0; b < s; b++)
    for (let g = 0; g < s; g++)
      for (let r = 0; r < s; r++) {
        const i = ((b * s + g) * s + r) * 3;
        const id = [r, g, b].map((v, c) => lut.domainMin[c] + (v / (s - 1)) * (lut.domainMax[c] - lut.domainMin[c]));
        for (let c = 0; c < 3; c++) data[i + c] = id[c] * (1 - t) + lut.data[i + c] * t;
      }
  return { ...lut, data };
};

/** Texte .cube d'une LUT (en mémoire). */
export const cubeToText = (lut: CubeLut) => {
  const lines = [`TITLE "${(lut.title ?? "LUT").replace(/"/g, "'")}"`, `LUT_3D_SIZE ${lut.size}`, `DOMAIN_MIN ${lut.domainMin.join(" ")}`, `DOMAIN_MAX ${lut.domainMax.join(" ")}`];
  for (let i = 0; i < lut.data.length; i += 3) lines.push(`${lut.data[i].toFixed(6)} ${lut.data[i + 1].toFixed(6)} ${lut.data[i + 2].toFixed(6)}`);
  return `${lines.join("\n")}\n`;
};

/** Hypothèse de catégorie d'après le nom (à confirmer) : conversion technique vs créative. */
export const guessLutCategory = (fileName: string): { category: "conversion technique" | "transformation de gamut" | "créative"; reason: string } | null => {
  const n = fileName.toLowerCase();
  if (/(slog|s-log|logc|log-c|clog|c-log|vlog|v-log|flog|f-log|nlog|dlog|log3g10|redlog|to.?709|rec.?709|2.?709|cineon)/.test(n)) return { category: "conversion technique", reason: "nom évoquant une courbe Log ou une conversion vers Rec.709" };
  if (/(gamut|p3|2020|aces|sgamut|awg)/.test(n)) return { category: "transformation de gamut", reason: "nom évoquant un espace de couleurs (P3, 2020, ACES, gamut)" };
  return null;
};
