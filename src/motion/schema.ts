// DR STUDIO Motion Library — schéma versionné des presets motion design.
// Données déclaratives uniquement : un preset ne contient JAMAIS de code. Les valeurs reçues (interface,
// fichier) passent par `validateMotionParams`, qui refuse ce que le moteur ne sait pas rendre.
// Les couleurs DR STUDIO (bleu nuit / jaune) sont une valeur par défaut, jamais une obligation.
import { contrastRatio } from "../editor/color.ts";
import { FORMATS } from "../editor/presets.ts";
import type { FormatId, ScenePalette } from "../editor/types.ts";

export const MOTION_SCHEMA_VERSION = 1;

/** Niveau de prise en charge d'une référence par NOTRE moteur (Remotion 2D, CPU, sans WebGL). */
export type SupportLevel = "executable" | "partiel" | "reference-seule" | "experimental";

/** Primitives que le moteur sait réellement dessiner (composant ScenesLayer existant). */
export const MOTION_PRIMITIVES = ["titre", "phrase", "motCle", "chiffre", "etapes", "carte", "nom"] as const;
export type MotionPrimitive = (typeof MOTION_PRIMITIVES)[number];

/** Transitions disponibles : entrées / sorties des scènes existantes. Pas de morphing ni de caméra 3D. */
export const MOTION_ENTERS = ["fondu", "montee", "revelation"] as const;
export const MOTION_EXITS = ["fondu", "rapide"] as const;

/** Polices locales (public/assets/fonts, licence OFL) utilisables par un preset ; rien n'est téléchargé. */
export const MOTION_FONTS = ["Archivo", "Archivo Condensed", "Anton", "Playfair Display", "Cinzel"] as const;
export type MotionFont = (typeof MOTION_FONTS)[number];

export const MOTION_FORMATS: FormatId[] = ["vertical", "horizontal", "carre"];
export const MOTION_FPS = [24, 25, 30] as const;

/** Paramètres modifiables par l'utilisateur, indépendants de toute marque. */
export type MotionParams = {
  version: typeof MOTION_SCHEMA_VERSION;
  presetId: string;
  format: FormatId;
  fps: (typeof MOTION_FPS)[number];
  /** Durée totale en secondes (bornée par le preset). */
  durationSec: number;
  /** Textes nommés déclarés par le preset (ex. « titre », « resultat »). */
  texts: Record<string, string>;
  /** Liste déclarée par le preset (ex. ingrédients), éléments courts. */
  items: string[];
  palette: ScenePalette;
  titleFont: MotionFont;
  bodyFont: MotionFont;
  /** Rythme : 1 = normal ; < 1 plus posé, > 1 plus nerveux (écarts entre apparitions). */
  tempo: number;
  /** Signature de marque facultative (texte), affichée à la fin si non vide. */
  brand: string;
  /** Alignement des textes (facultatif) ; absent = alignement du style de scène. */
  align?: MotionAlign;
  /** Musique de fond facultative : fichier de la bibliothèque public/assets/music, volume 0 à 1. */
  music?: MotionMusic | null;
};

export const MOTION_ALIGNS = ["gauche", "centre"] as const;
export type MotionAlign = (typeof MOTION_ALIGNS)[number];
/** startSec : point de départ dans le fichier (certains fichiers commencent par un silence). */
export type MotionMusic = { path: string; volume: number; startSec?: number };
/** Seuls les fichiers audio de la bibliothèque (public/assets/music) sont acceptés : pas de chemin libre. */
const MUSIC_PATH = /^assets\/music\/(?!.*\.\.)[^\\:*?"<>|]+\.(mp3|wav|m4a|ogg)$/i;

/** Identité DR STUDIO : valeur par défaut seulement. */
export const DR_STUDIO_PALETTE: ScenePalette = { background: "#0A1F44", text: "#FFFFFF", accent: "#FFD23F", secondary: "#9AA3B2" };

export const MOTION_LIMITS = { textMax: 60, itemMax: 32, itemsMax: 6, tempo: [0.7, 1.5] as const, brandMax: 30 };

const HEX = /^#[0-9a-fA-F]{6}$/;

export type ValidationResult = { ok: true; params: MotionParams; warnings: string[] } | { ok: false; errors: string[] };

/**
 * Validation stricte : types, bornes, valeurs autorisées, contraste. Une valeur non prise en charge est
 * REFUSÉE (erreur), pas corrigée en silence ; seuls les espaces superflus sont nettoyés.
 */
export const validateMotionParams = (raw: unknown, preset: { id: string; durationSec: [number, number]; texts: Record<string, { max: number; required: boolean }>; items: { min: number; max: number } | null }): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { ok: false, errors: ["Paramètres absents ou invalides."] };
  const r = raw as Record<string, unknown>;
  if (r.version !== MOTION_SCHEMA_VERSION) errors.push(`Version de schéma non prise en charge : ${String(r.version)} (attendue ${MOTION_SCHEMA_VERSION}).`);
  if (r.presetId !== preset.id) errors.push(`Preset « ${String(r.presetId)} » différent de « ${preset.id} ».`);
  if (!MOTION_FORMATS.includes(r.format as FormatId)) errors.push(`Format non pris en charge : ${String(r.format)}.`);
  if (!MOTION_FPS.includes(r.fps as 30)) errors.push(`Cadence non prise en charge : ${String(r.fps)} i/s.`);
  const d = Number(r.durationSec);
  if (!Number.isFinite(d) || d < preset.durationSec[0] || d > preset.durationSec[1]) errors.push(`Durée hors limites (${preset.durationSec[0]} à ${preset.durationSec[1]} s).`);
  const tempo = Number(r.tempo);
  if (!Number.isFinite(tempo) || tempo < MOTION_LIMITS.tempo[0] || tempo > MOTION_LIMITS.tempo[1]) errors.push(`Rythme hors limites (${MOTION_LIMITS.tempo[0]} à ${MOTION_LIMITS.tempo[1]}).`);

  const texts: Record<string, string> = {};
  const rt = (typeof r.texts === "object" && r.texts !== null ? r.texts : {}) as Record<string, unknown>;
  for (const key of Object.keys(rt)) if (!(key in preset.texts)) errors.push(`Texte « ${key} » inconnu pour ce preset.`);
  for (const [key, rule] of Object.entries(preset.texts)) {
    const v = typeof rt[key] === "string" ? (rt[key] as string).trim().replace(/\s+/g, " ") : "";
    if (rule.required && !v) errors.push(`Texte « ${key} » obligatoire.`);
    if (v.length > rule.max) errors.push(`Texte « ${key} » trop long (${v.length} > ${rule.max} caractères).`);
    texts[key] = v;
  }

  const items = Array.isArray(r.items) ? r.items.map((x) => (typeof x === "string" ? x.trim().replace(/\s+/g, " ") : "")) : [];
  if (preset.items) {
    if (items.some((x) => !x)) errors.push("Élément de liste vide ou invalide.");
    if (items.length < preset.items.min || items.length > preset.items.max) errors.push(`Liste : ${preset.items.min} à ${preset.items.max} éléments.`);
    for (const it of items) if (it.length > MOTION_LIMITS.itemMax) errors.push(`Élément « ${it.slice(0, 20)}… » trop long (> ${MOTION_LIMITS.itemMax} caractères).`);
  } else if (items.length) errors.push("Ce preset n'accepte pas de liste.");

  const p = (typeof r.palette === "object" && r.palette !== null ? r.palette : {}) as Record<string, unknown>;
  const palette = { background: p.background, text: p.text, accent: p.accent, secondary: p.secondary } as ScenePalette;
  for (const [k, v] of Object.entries(palette)) if (typeof v !== "string" || !HEX.test(v)) errors.push(`Couleur « ${k} » invalide (format #RRGGBB attendu).`);
  if (!errors.some((e) => e.startsWith("Couleur"))) {
    if ((contrastRatio(palette.text, palette.background) ?? 0) < 4.5) errors.push("Contraste texte / fond insuffisant (< 4,5:1) : texte illisible.");
    if ((contrastRatio(palette.accent, palette.background) ?? 0) < 3) warnings.push("Accent peu contrasté avec le fond (< 3:1) : réservé aux formes.");
  }
  if (!MOTION_FONTS.includes(r.titleFont as MotionFont)) errors.push(`Police de titre non disponible : ${String(r.titleFont)}.`);
  if (!MOTION_FONTS.includes(r.bodyFont as MotionFont)) errors.push(`Police de texte non disponible : ${String(r.bodyFont)}.`);
  const brand = typeof r.brand === "string" ? r.brand.trim() : "";
  if (brand.length > MOTION_LIMITS.brandMax) errors.push(`Signature trop longue (> ${MOTION_LIMITS.brandMax} caractères).`);
  if (r.align !== undefined && !MOTION_ALIGNS.includes(r.align as MotionAlign)) errors.push(`Alignement non pris en charge : ${String(r.align)} (gauche ou centre).`);
  let music: MotionMusic | null = null;
  if (r.music !== undefined && r.music !== null) {
    const m = r.music as Record<string, unknown>;
    const vol = Number(m.volume);
    if (typeof m.path !== "string" || !MUSIC_PATH.test(m.path)) errors.push(`Musique refusée : fichier attendu dans assets/music/ (reçu ${String(m.path)}).`);
    else if (!Number.isFinite(vol) || vol < 0 || vol > 1) errors.push(`Volume de musique hors limites (0 à 1) : ${String(m.volume)}.`);
    else if (m.startSec !== undefined && !(Number.isFinite(Number(m.startSec)) && Number(m.startSec) >= 0 && Number(m.startSec) <= 600)) errors.push(`Départ de musique hors limites (0 à 600 s) : ${String(m.startSec)}.`);
    else {
      music = { path: m.path, volume: vol, ...(m.startSec !== undefined ? { startSec: Number(m.startSec) } : {}) };
      // L'inventaire classe les musiques de la bibliothèque « à vérifier » : rien n'est publié sans licence confirmée.
      warnings.push("Musique de la bibliothèque : vérifier son statut de droits avant publication (licence vérifiée, ou autorisation du propriétaire, qui n'est pas une vérification juridique).");
    }
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    warnings,
    params: { version: MOTION_SCHEMA_VERSION, presetId: preset.id, format: r.format as FormatId, fps: r.fps as 30, durationSec: d, texts, items, palette, titleFont: r.titleFont as MotionFont, bodyFont: r.bodyFont as MotionFont, tempo, brand, ...(r.align !== undefined ? { align: r.align as MotionAlign } : {}), ...(music ? { music } : {}) },
  };
};

export const formatSize = (f: FormatId) => ({ width: FORMATS[f].width, height: FORMATS[f].height });
