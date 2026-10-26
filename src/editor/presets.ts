import { SILENCE_MODES } from "./silence.ts";
import type { FormatId, MediaInfo, ProjectSettings, SfxCategory, Theme } from "./types.ts";

export const FORMATS: Record<FormatId, { label: string; width: number; height: number }> = {
  vertical: { label: "Vertical 1080 × 1920 (Reels, TikTok, Shorts)", width: 1080, height: 1920 },
  horizontal: { label: "Horizontal 1920 × 1080", width: 1920, height: 1080 },
  carre: { label: "Carré 1080 × 1080", width: 1080, height: 1080 },
  source: { label: "Résolution de la source", width: 0, height: 0 },
};

/** Dimensions de sortie. Les dimensions sont rendues paires (exigence H.264 / yuv420p). */
export const outputSize = (format: FormatId, info: MediaInfo | null) => {
  if (format !== "source") return { width: FORMATS[format].width, height: FORMATS[format].height };
  const w = info?.width || 1080;
  const h = info?.height || 1920;
  const swap = info && Math.abs(info.rotation) % 180 === 90;
  const even = (x: number) => Math.max(2, Math.round(x / 2) * 2);
  return swap ? { width: even(h), height: even(w) } : { width: even(w), height: even(h) };
};

// Polices système Windows : disponibles hors ligne, aussi bien dans l'aperçu que dans le rendu.
export const FONT_CHOICES = [
  { id: "Segoe UI", label: "Segoe UI (lisible)" },
  { id: "Arial Black", label: "Arial Black (épais)" },
  { id: "Impact", label: "Impact (créateur)" },
  { id: "Georgia", label: "Georgia (éditorial)" },
  { id: "Verdana", label: "Verdana (large)" },
  { id: "Trebuchet MS", label: "Trebuchet MS" },
];

/** Palette de marque par défaut : bleu marine, jaune, blanc, gris neutres. */
export const DOTENDI_THEME: Theme = {
  id: "dotendi",
  name: "DOTENDI (marine et jaune)",
  colors: {
    accent: "#FFD23F",
    accent2: "#9AA3B2",
    background: "#0A1F44",
    text: "#FFFFFF",
    shadow: "rgba(0,0,0,0.75)",
  },
  fonts: { caption: "Arial Black", title: "Segoe UI" },
  logo: { enabled: false, media: null, text: "DOTENDI", position: "hautDroite", sizePx: 38, opacity: 0.85 },
};

export const NEUTRAL_THEME: Theme = {
  id: "neutre",
  name: "Neutre (noir et blanc)",
  colors: { accent: "#FFD400", accent2: "#FFFFFF", background: "#111111", text: "#FFFFFF", shadow: "rgba(0,0,0,0.8)" },
  fonts: { caption: "Segoe UI", title: "Segoe UI" },
  logo: { enabled: false, media: null, text: "", position: "hautDroite", sizePx: 34, opacity: 0.8 },
};

/** Ancienne palette rose, conservée comme choix explicite (plus jamais imposée). */
export const DOTENDI_PINK_THEME: Theme = {
  ...DOTENDI_THEME,
  id: "dotendi-rose",
  name: "DOTENDI rose (ancien)",
  colors: { ...DOTENDI_THEME.colors, accent: "#FF2D95", accent2: "#7A5CFF", background: "#0B1F5C" },
};

export const THEMES: Theme[] = [DOTENDI_THEME, NEUTRAL_THEME, DOTENDI_PINK_THEME];

const allSfx = (on: boolean): Record<SfxCategory, boolean> => ({
  whoosh: on,
  impact: on,
  pop: on,
  click: on,
  transition: on,
  riser: on,
  hit: on,
  swoosh: on,
  notification: on,
  ambiance: on,
  revelation: on,
  validation: on,
});

export const defaultSettings = (): ProjectSettings => ({
  presetId: "facecam-dynamique",
  format: "vertical",
  fps: 30,
  silence: { enabled: true, mode: "prudent", ...SILENCE_MODES.prudent },
  captions: {
    enabled: true,
    style: "karaoke",
    fontFamily: DOTENDI_THEME.fonts.caption,
    fontWeight: 900,
    fontSizePx: 74,
    letterSpacingEm: 0.01,
    positionY: 0.66,
    textColor: "#FFFFFF",
    highlightColor: DOTENDI_THEME.colors.accent,
    keywordColor: "#FFD23F",
    boxColor: DOTENDI_THEME.colors.background,
    shadow: true,
    strokePx: 6,
    uppercase: true,
    maxWordsPerPage: 4,
    maxCharsPerLine: 16,
    maxPageDurationSec: 2.2,
    keywords: [],
    typoPreset: "bold",
    emphasisFontFamily: "",
    strokeColor: "#0A1F44",
    shadowStrength: 0.7,
    glow: 0,
    glowColor: "#FFD23F",
    gloss: 0,
    paletteId: "",
    lineHeight: 1.15,
    keepTogether: [],
    emojis: { enabled: false, maxPerMinute: 3, minGapSec: 8, map: {} },
  },
  zoom: {
    enabled: true,
    intensity: 0.7,
    maxScale: 1.35,
    anchorX: 0.5,
    anchorY: 0.38,
    alternateOnCuts: true,
    alternateScale: 1.12,
    onKeywords: true,
    keywordZoom: "punchline",
    onSentences: true,
    sentenceZoom: "rapideIn",
    rhythm: false,
    rhythmEverySec: 6,
    minGapSec: 2.5,
    manual: [],
    cutTransition: "aucune",
    cutTransitionMinGapSec: 4,
    smoothness: 1,
    recenter: 0.6,
    targetY: 0.36,
    followFace: true,
    faceMode: "manuel",
    faceKeyframes: [],
  },
  effects: {
    enabled: true,
    flashOnPunchline: false,
    shakeOnPunchline: false,
    shakeIntensity: 0.5,
    fadeInSec: 0.15,
    fadeOutSec: 0.4,
    progressBar: false,
    manual: [],
  },
  sfx: {
    enabled: true,
    volume: 0.8,
    categories: allSfx(true),
    onZoom: true,
    onPunchline: true,
    onCaptionPop: false,
    onScenes: true,
    ambianceUnderScenes: false,
    minGapSec: 0.6,
    maxPerMinute: 12,
    offsetSec: 0,
    manual: [],
  },
  music: {
    enabled: false,
    media: null,
    volume: 0.22,
    startOffsetSec: 0,
    durationSec: 0,
    fadeInSec: 1,
    fadeOutSec: 1.5,
    loop: true,
    ducking: true,
    duckLevel: 0.35,
    duckAttackSec: 0.15,
    duckReleaseSec: 0.4,
    dipOnPunchlines: true,
    dipLevel: 0.5,
  },
  // clipGuard : la mesure réelle des exports de test donnait une crête à −0,45 dBTP (risque de
  // saturation après la compression des plateformes) ; le limiteur ne s'applique que si nécessaire.
  audio: { voiceVolume: 1, cutFadeFrames: 1, normalize: false, targetLufs: -14, truePeakDb: -1.5, clipGuard: true, denoise: "off" },
  brolls: [],
  graphics: { enabled: false, preset: "editorialBlanc", palette: null, scenes: [], rejected: [], dedupeCaptions: true, gradient: null, titleFont: null, bodyFont: null },
  manualCuts: { removed: [], restored: [] },
  color: { enabled: false, lut: null, intensity: 1 },
  theme: DOTENDI_THEME,
  export: { fileName: "montage", outputDir: null, crf: 20, x264Preset: "medium", audioBitrate: "192k", previewScale: 0.5 },
});

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (infer U)[] ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] };
export type SettingsPatch = DeepPartial<ProjectSettings>;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Fusion profonde : les tableaux sont remplacés, les objets fusionnés. */
export const mergeSettings = <T>(base: T, patch: unknown): T => {
  if (!isObj(patch) || !isObj(base)) return (patch === undefined ? base : patch) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    out[k] = isObj(v) && isObj(out[k]) ? mergeSettings(out[k], v) : v;
  }
  return out as T;
};

export type EditPreset = { id: string; name: string; description: string; builtin: boolean; patch: SettingsPatch };

/** Profils de montage : des configurations de départ, toujours modifiables. */
export const BUILTIN_PRESETS: EditPreset[] = [
  {
    id: "facecam-dynamique",
    name: "Facecam dynamique",
    description: "Silences coupés prudemment, sous-titres karaoké, zooms d'impact, SFX ponctuels.",
    builtin: true,
    patch: {
      silence: { enabled: true, mode: "prudent", ...SILENCE_MODES.prudent },
      captions: { style: "karaoke", maxWordsPerPage: 4 },
      zoom: { enabled: true, intensity: 0.7, alternateOnCuts: true, onKeywords: true, keywordZoom: "punchline", onSentences: true, sentenceZoom: "rapideIn", rhythm: false, cutTransition: "aucune" },
      sfx: { enabled: true, onZoom: true, onPunchline: true, onCaptionPop: false },
      music: { volume: 0.18 },
    },
  },
  {
    id: "facecam-pedagogique",
    name: "Facecam pédagogique",
    description: "Coupes douces, sous-titres très lisibles, zooms occasionnels.",
    builtin: true,
    patch: {
      silence: { enabled: true, mode: "personnalise", ...SILENCE_MODES.prudent, minSilenceSec: 0.9, paddingAfterSec: 0.35 },
      captions: { style: "simple", uppercase: false, fontFamily: "Segoe UI", fontWeight: 800, maxWordsPerPage: 7, maxCharsPerLine: 22, fontSizePx: 62 },
      zoom: { enabled: true, intensity: 0.4, alternateOnCuts: false, onKeywords: true, keywordZoom: "lentIn", onSentences: true, sentenceZoom: "lentIn", minGapSec: 6 },
      sfx: { enabled: true, onZoom: false, onPunchline: false, onCaptionPop: false },
      effects: { flashOnPunchline: false, shakeOnPunchline: false },
    },
  },
  {
    id: "publicite-courte",
    name: "Publicité courte",
    description: "Rythme serré, mots-clés colorés, transitions sonores, mise en valeur du message.",
    builtin: true,
    patch: {
      silence: { enabled: true, mode: "dynamique", ...SILENCE_MODES.dynamique },
      captions: { style: "createur", maxWordsPerPage: 3, fontFamily: "Impact", fontWeight: 400 },
      zoom: { enabled: true, intensity: 0.9, alternateOnCuts: true, onKeywords: true, keywordZoom: "punchline", onSentences: true, sentenceZoom: "rapideIn", rhythm: true, rhythmEverySec: 4, minGapSec: 1.8, cutTransition: "glissement", cutTransitionMinGapSec: 3 },
      effects: { flashOnPunchline: true, shakeOnPunchline: true, progressBar: true },
      sfx: { enabled: true, onZoom: true, onPunchline: true, onCaptionPop: true, maxPerMinute: 20 },
    },
  },
  {
    id: "sobre",
    name: "Montage sobre",
    description: "Coupes propres, sous-titres simples, peu d'effets.",
    builtin: true,
    patch: {
      silence: { enabled: true, mode: "prudent", ...SILENCE_MODES.prudent },
      captions: { style: "simple", uppercase: false, fontFamily: "Segoe UI", fontWeight: 700, maxWordsPerPage: 6 },
      zoom: { enabled: false },
      effects: { flashOnPunchline: false, shakeOnPunchline: false, progressBar: false },
      sfx: { enabled: false },
    },
  },
];

export const applyPreset = (base: ProjectSettings, preset: EditPreset): ProjectSettings => {
  const merged = mergeSettings(base, preset.patch);
  // Le mode du cadrage et les repères de visage sont propres au projet : un profil ne les change jamais.
  return { ...merged, zoom: { ...merged.zoom, faceMode: base.zoom.faceMode, faceKeyframes: base.zoom.faceKeyframes }, graphics: { ...merged.graphics, scenes: base.graphics.scenes, rejected: base.graphics.rejected }, manualCuts: base.manualCuts, presetId: preset.id };
};

/** Réglages à mémoriser dans un profil : sans ce qui est propre au projet (mode du cadrage). */
export const stripProjectOnlySettings = (settings: ProjectSettings): SettingsPatch => {
  // Mode du cadrage et repères de visage décrivent CETTE vidéo : ils ne vont pas dans un profil.
  const { faceMode: _f, faceKeyframes: _k, ...zoom } = settings.zoom;
  void _f;
  void _k;
  // Les scènes acceptées et les refus sont liés aux mots de CETTE transcription.
  const { scenes: _s, rejected: _r, ...graphics } = settings.graphics;
  void _s;
  void _r;
  // Les coupes manuelles sont des instants de CETTE vidéo : un profil ne les transporte jamais.
  const { manualCuts: _m, ...rest } = settings;
  void _m;
  return { ...rest, zoom, graphics };
};
