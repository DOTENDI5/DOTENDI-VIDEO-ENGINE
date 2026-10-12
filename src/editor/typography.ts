// Presets typographiques et calcul des styles de texte (reflet, contour, ombre, lueur).
// Fonctions pures : la composition Remotion et l'aperçu de l'interface utilisent les mêmes styles.
import type { CaptionSettings, TypoPresetId } from "./types.ts";

export const BRAND = { navy: "#0A1F44", yellow: "#FFD23F", white: "#FFFFFF", grey: "#9AA3B2", greyLight: "#D5D9E0", ink: "#0B0F17" };

type TypoPatch = Pick<CaptionSettings, "fontFamily" | "fontWeight" | "letterSpacingEm" | "uppercase" | "textColor" | "highlightColor" | "strokePx" | "strokeColor" | "shadowStrength" | "glow" | "glowColor" | "gloss" | "emphasisFontFamily">;

/**
 * Presets. Les effets brillants (gloss / lueur) ne sont activés QUE par les deux presets « Gloss » :
 * jamais imposés. Polices : uniquement des familles disponibles sur ce PC (polices système).
 */
export const TYPO_PRESETS: Record<Exclude<TypoPresetId, "personnalise">, { label: string; description: string; patch: TypoPatch }> = {
  clean: {
    label: "Clean",
    description: "Sobre et très lisible : texte blanc, contour fin, ombre douce.",
    patch: { fontFamily: "Segoe UI", fontWeight: 700, letterSpacingEm: 0, uppercase: false, textColor: BRAND.white, highlightColor: BRAND.yellow, strokePx: 3, strokeColor: BRAND.ink, shadowStrength: 0.55, glow: 0, glowColor: BRAND.yellow, gloss: 0, emphasisFontFamily: "" },
  },
  bold: {
    label: "Bold",
    description: "Épais, majuscules, contour marqué : lisible sur fond chargé.",
    patch: { fontFamily: "Arial Black", fontWeight: 900, letterSpacingEm: 0.01, uppercase: true, textColor: BRAND.white, highlightColor: BRAND.yellow, strokePx: 7, strokeColor: BRAND.navy, shadowStrength: 0.7, glow: 0, glowColor: BRAND.yellow, gloss: 0, emphasisFontFamily: "" },
  },
  cinematic: {
    label: "Cinematic",
    // Contour fin + ombre dense : le texte fin à empattements restait illisible sur un fond clair
    // (vérifié sur un rendu : chemise blanche). Texte blanc plutôt que gris clair pour le contraste.
    description: "Empattements, espacement large, contour fin et ombre profonde.",
    patch: { fontFamily: "Georgia", fontWeight: 700, letterSpacingEm: 0.05, uppercase: false, textColor: BRAND.white, highlightColor: BRAND.yellow, strokePx: 2.5, strokeColor: BRAND.ink, shadowStrength: 1, glow: 0, glowColor: BRAND.yellow, gloss: 0, emphasisFontFamily: "" },
  },
  futuristicGloss: {
    label: "Futuristic Gloss",
    description: "Brillance subtile : léger reflet, contour maîtrisé, ombre douce, petite lueur.",
    patch: { fontFamily: "Segoe UI", fontWeight: 900, letterSpacingEm: 0.03, uppercase: true, textColor: BRAND.white, highlightColor: BRAND.yellow, strokePx: 3, strokeColor: BRAND.navy, shadowStrength: 0.5, glow: 0.2, glowColor: BRAND.yellow, gloss: 0.35, emphasisFontFamily: "" },
  },
  glamGloss: {
    label: "Glam Gloss",
    description: "Plus brillant et décoratif (choix explicite) : reflet marqué, lueur, mots-clés en Georgia.",
    patch: { fontFamily: "Arial Black", fontWeight: 900, letterSpacingEm: 0.02, uppercase: true, textColor: BRAND.white, highlightColor: BRAND.yellow, strokePx: 4, strokeColor: BRAND.navy, shadowStrength: 0.6, glow: 0.55, glowColor: BRAND.yellow, gloss: 0.8, emphasisFontFamily: "Georgia" },
  },
};

export const applyTypoPreset = (c: CaptionSettings, id: Exclude<TypoPresetId, "personnalise">): CaptionSettings => ({ ...c, ...TYPO_PRESETS[id].patch, typoPreset: id });

const hex = (c: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};
/** Mélange de deux couleurs #rrggbb (k = part de b). Couleur non hexadécimale : renvoyée telle quelle. */
export const mix = (a: string, b: string, k: number) => {
  const x = hex(a);
  const y = hex(b);
  if (!x || !y) return a;
  const c = x.map((v, i) => Math.round(v + (y[i] - v) * Math.min(1, Math.max(0, k))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const rgba = (c: string, alpha: number) => {
  const x = hex(c);
  return x ? `rgba(${x[0]},${x[1]},${x[2]},${Math.min(1, Math.max(0, alpha)).toFixed(3)})` : c;
};

export type TextLayers = {
  /** Calque de contour + ombres (dessous). null = pas de calque séparé. */
  under: Record<string, string | number> | null;
  /** Calque de remplissage (dessus). */
  fill: Record<string, string | number>;
};

/**
 * Styles CSS d'un mot. Sans reflet : un seul calque (contour peint sous le remplissage).
 * Avec reflet : deux calques — dessous le contour, l'ombre et la lueur ; dessus un dégradé
 * (reflet clair en haut, légère bande plus sombre au milieu) découpé à la forme du texte.
 * `scale` adapte les tailles à la largeur de sortie (1 = 1080 px).
 */
export const textLayers = (s: Pick<CaptionSettings, "strokePx" | "strokeColor" | "shadowStrength" | "glow" | "glowColor" | "gloss">, color: string, scale: number, onBox = false): TextLayers => {
  const stroke = onBox ? 0 : s.strokePx * scale;
  const shadows: string[] = [];
  if (s.shadowStrength > 0) shadows.push(`0 ${4 * scale}px ${14 * scale}px ${rgba("#000000", 0.85 * s.shadowStrength)}`);
  if (s.glow > 0) shadows.push(`0 0 ${(6 + 22 * s.glow) * scale}px ${rgba(s.glowColor, 0.25 + 0.6 * s.glow)}`);
  const textShadow = shadows.length ? shadows.join(", ") : "none";
  if (s.gloss <= 0) {
    return { under: null, fill: { color, WebkitTextStroke: stroke > 0 ? `${stroke}px ${s.strokeColor}` : "0", paintOrder: "stroke fill", textShadow } };
  }
  const g = Math.min(1, s.gloss);
  const top = mix(color, "#ffffff", 0.75 * g);
  const band = mix(color, "#000000", 0.18 * g);
  return {
    // Le contour est doublé (moitié cachée sous le remplissage) pour garder l'épaisseur visible voulue.
    under: { color: s.strokeColor, WebkitTextStroke: stroke > 0 ? `${stroke * 2}px ${s.strokeColor}` : "0", textShadow },
    fill: {
      color: "transparent",
      backgroundImage: `linear-gradient(180deg, ${top} 0%, ${color} 46%, ${band} 52%, ${color} 70%, ${mix(color, "#ffffff", 0.2 * g)} 100%)`,
      WebkitBackgroundClip: "text",
      backgroundClip: "text",
    },
  };
};

/**
 * Vérifie qu'une police est réellement disponible dans le navigateur (aperçu ou rendu Chrome) :
 * on compare la largeur d'un texte accentué avec et sans la police demandée. Identique à la
 * police de secours → police absente. (document.fonts.check() ne voit pas les polices système.)
 */
export const fontIsAvailable = (family: string, weight = 400): boolean => {
  if (typeof document === "undefined") return true;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return true;
  const sample = "Été 1 250 € « l’œil » çàéèùÉ";
  return ["monospace", "serif"].some((fallback) => {
    ctx.font = `${weight} 48px ${fallback}`;
    const base = ctx.measureText(sample).width;
    ctx.font = `${weight} 48px "${family}", ${fallback}`;
    return Math.abs(ctx.measureText(sample).width - base) > 0.5;
  });
};
