import { clamp } from "./math.ts";
import { FORMATS, defaultSettings, mergeSettings } from "./presets.ts";
import { ZOOM_PRESETS } from "./zoom.ts";
import { CAPTION_PALETTES, GRADIENTS, GRID_IDS } from "./design-system.ts";
import { SCENE_PRESETS, SCENE_PRESET_IDS } from "./scenes.ts";
import { normalizeManualCuts } from "./manual-cuts.ts";
import { isLibraryEmoji } from "./emoji.ts";
import type { CaptionEmojiSettings, CaptionStyleId, MediaRef, ProjectSettings, ScenePalette } from "./types.ts";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const CAPTION_STYLES: CaptionStyleId[] = ["simple", "motParMot", "karaoke", "motsCles", "bandeau", "anime", "createur", "editorial"];
const COLOR = /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\))$/;

const num = (v: unknown, fallback: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
};
const color = (v: unknown, fallback: string) => (typeof v === "string" && COLOR.test(v.trim()) ? v.trim() : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);

/** Une référence média doit rester relative et ne jamais remonter hors de son dossier. */
export const isSafeMediaRef = (m: unknown): m is MediaRef => {
  if (!m || typeof m !== "object") return false;
  const r = m as MediaRef;
  return (r.kind === "project" || r.kind === "builtin") && typeof r.path === "string" && r.path.length > 0 && !r.path.includes("..") && !/^[a-zA-Z]:|^[\\/]/.test(r.path);
};

/**
 * Complète et borne des réglages reçus de l'interface ou d'un fichier : valeurs manquantes →
 * défaut, nombres ramenés dans des plages raisonnables, couleurs et références vérifiées.
 */
export const sanitizeSettings = (raw: unknown): ProjectSettings => {
  const d = defaultSettings();
  const s = mergeSettings(d, raw);
  s.format = oneOf(s.format, Object.keys(FORMATS) as (keyof typeof FORMATS)[], d.format);
  s.fps = num(s.fps, d.fps, 12, 60);

  // Coupes manuelles : absentes des anciens projets → listes vides ; sinon bornées, triées, disjointes.
  s.manualCuts = normalizeManualCuts((raw as { manualCuts?: unknown } | null)?.manualCuts);

  const si = s.silence;
  si.enabled = Boolean(si.enabled);
  si.mode = oneOf(si.mode, ["prudent", "dynamique", "personnalise"] as const, "prudent");
  si.thresholdDb = num(si.thresholdDb, d.silence.thresholdDb, -70, -10);
  si.minSilenceSec = num(si.minSilenceSec, d.silence.minSilenceSec, 0.1, 10);
  si.paddingBeforeSec = num(si.paddingBeforeSec, d.silence.paddingBeforeSec, 0, 2);
  si.paddingAfterSec = num(si.paddingAfterSec, d.silence.paddingAfterSec, 0, 2);
  si.minKeepSec = num(si.minKeepSec, d.silence.minKeepSec, 0, 5);
  si.minCutSec = num(si.minCutSec, d.silence.minCutSec, 0.02, 5);

  const c = s.captions;
  c.style = oneOf(c.style, CAPTION_STYLES, d.captions.style);
  c.fontSizePx = num(c.fontSizePx, d.captions.fontSizePx, 20, 200);
  c.fontWeight = num(c.fontWeight, d.captions.fontWeight, 100, 900);
  c.letterSpacingEm = num(c.letterSpacingEm, 0, -0.1, 0.5);
  c.positionY = num(c.positionY, d.captions.positionY, 0, 1);
  c.textColor = color(c.textColor, d.captions.textColor);
  c.highlightColor = color(c.highlightColor, d.captions.highlightColor);
  c.keywordColor = color(c.keywordColor, d.captions.keywordColor);
  c.boxColor = color(c.boxColor, d.captions.boxColor);
  c.strokePx = num(c.strokePx, d.captions.strokePx, 0, 20);
  c.maxWordsPerPage = Math.round(num(c.maxWordsPerPage, d.captions.maxWordsPerPage, 1, 12));
  c.maxCharsPerLine = Math.round(num(c.maxCharsPerLine, d.captions.maxCharsPerLine, 6, 40));
  c.maxPageDurationSec = num(c.maxPageDurationSec, d.captions.maxPageDurationSec, 0.5, 8);
  c.typoPreset = oneOf(c.typoPreset, ["clean", "bold", "cinematic", "futuristicGloss", "glamGloss", "personnalise"] as const, d.captions.typoPreset);
  c.emphasisFontFamily = typeof c.emphasisFontFamily === "string" && /^[\w\s-]{0,40}$/.test(c.emphasisFontFamily) ? c.emphasisFontFamily : "";
  c.strokeColor = color(c.strokeColor, d.captions.strokeColor);
  c.shadowStrength = num(c.shadowStrength, d.captions.shadowStrength, 0, 1);
  c.glow = num(c.glow, 0, 0, 1);
  c.glowColor = color(c.glowColor, d.captions.glowColor);
  c.gloss = num(c.gloss, 0, 0, 1);
  c.lineHeight = num(c.lineHeight, 1.15, 0.9, 1.8);
  c.paletteId = typeof c.paletteId === "string" && CAPTION_PALETTES.some((p) => p.id === c.paletteId) ? c.paletteId : "";
  c.keywords = Array.isArray(c.keywords) ? c.keywords.filter((k): k is string => typeof k === "string").slice(0, 200) : [];
  c.keepTogether = Array.isArray(c.keepTogether) ? c.keepTogether.filter((k): k is string => typeof k === "string" && k.trim().includes(" ")).map((k) => k.trim().slice(0, 60)).slice(0, 50) : [];
  const em = (isObj(c.emojis) ? c.emojis : {}) as Partial<CaptionEmojiSettings>;
  c.emojis = {
    enabled: em.enabled === true,
    maxPerMinute: Math.round(num(em.maxPerMinute, d.captions.emojis.maxPerMinute, 0, 6)),
    minGapSec: num(em.minGapSec, d.captions.emojis.minGapSec, 2, 60),
    // Seuls les émojis de la bibliothèque contrôlée sont gardés : un caractère inconnu pourrait ne pas s'afficher.
    map: isObj(em.map) ? Object.fromEntries(Object.entries(em.map).filter(([k, v]) => typeof v === "string" && isLibraryEmoji(v) && k.trim()).slice(0, 100)) : {},
  };
  c.fontFamily = typeof c.fontFamily === "string" && /^[\w\s-]{1,40}$/.test(c.fontFamily) ? c.fontFamily : d.captions.fontFamily;

  const z = s.zoom;
  z.intensity = num(z.intensity, d.zoom.intensity, 0, 1.5);
  z.maxScale = num(z.maxScale, d.zoom.maxScale, 1, 2);
  z.anchorX = num(z.anchorX, d.zoom.anchorX, 0, 1);
  z.anchorY = num(z.anchorY, d.zoom.anchorY, 0, 1);
  z.alternateScale = num(z.alternateScale, d.zoom.alternateScale, 1, 1.5);
  z.keywordZoom = oneOf(z.keywordZoom, Object.keys(ZOOM_PRESETS) as (keyof typeof ZOOM_PRESETS)[], d.zoom.keywordZoom);
  z.sentenceZoom = oneOf(z.sentenceZoom, Object.keys(ZOOM_PRESETS) as (keyof typeof ZOOM_PRESETS)[], d.zoom.sentenceZoom);
  z.onSentences = Boolean(z.onSentences);
  z.cutTransition = oneOf(z.cutTransition, ["aucune", "zoom", "glissement"] as const, d.zoom.cutTransition);
  z.cutTransitionMinGapSec = num(z.cutTransitionMinGapSec, d.zoom.cutTransitionMinGapSec, 0.5, 30);
  z.smoothness = num(z.smoothness, d.zoom.smoothness, 0.6, 2.5);
  z.recenter = num(z.recenter, d.zoom.recenter, 0, 1);
  z.targetY = num(z.targetY, d.zoom.targetY, 0.2, 0.6);
  z.followFace = z.followFace === undefined ? d.zoom.followFace : Boolean(z.followFace);
  z.faceMode = oneOf(z.faceMode, ["auto", "manuel"] as const, "manuel");
  z.faceKeyframes = Array.isArray(z.faceKeyframes)
    ? z.faceKeyframes
        .filter((k) => k && [k.t, k.x, k.y, k.h].every((v) => typeof v === "number" && Number.isFinite(v)) && k.t >= 0)
        .map((k) => ({ t: k.t, x: clamp(k.x), y: clamp(k.y), h: clamp(k.h, 0.02, 1) }))
        .slice(0, 500)
    : [];
  z.rhythmEverySec = num(z.rhythmEverySec, d.zoom.rhythmEverySec, 1, 60);
  z.minGapSec = num(z.minGapSec, d.zoom.minGapSec, 0, 30);
  z.manual = Array.isArray(z.manual) ? z.manual.filter((e) => e && Number.isFinite(e.start) && e.kind in ZOOM_PRESETS) : [];

  s.effects.fadeInSec = num(s.effects.fadeInSec, d.effects.fadeInSec, 0, 5);
  s.effects.fadeOutSec = num(s.effects.fadeOutSec, d.effects.fadeOutSec, 0, 5);
  s.effects.shakeIntensity = num(s.effects.shakeIntensity, d.effects.shakeIntensity, 0, 1);
  s.effects.manual = Array.isArray(s.effects.manual)
    ? s.effects.manual
        .filter((e) => e && Number.isFinite(e.start) && Number.isFinite(e.duration))
        .filter((e) => e.kind !== "lottie" || isSafeMediaRef(e.media))
        .map((e) => ({
          ...e,
          values: Array.isArray(e.values) ? e.values.filter((v) => Number.isFinite(v)).slice(0, 8) : undefined,
          media: isSafeMediaRef(e.media) ? e.media : undefined,
          scale: e.scale === undefined ? undefined : num(e.scale, 0.4, 0.05, 1.5),
        }))
    : [];

  s.sfx.volume = num(s.sfx.volume, d.sfx.volume, 0, 2);
  s.sfx.minGapSec = num(s.sfx.minGapSec, d.sfx.minGapSec, 0, 10);
  s.sfx.maxPerMinute = Math.round(num(s.sfx.maxPerMinute, d.sfx.maxPerMinute, 0, 120));
  s.sfx.offsetSec = num(s.sfx.offsetSec, 0, -1, 1);
  s.sfx.onScenes = typeof s.sfx.onScenes === "boolean" ? s.sfx.onScenes : d.sfx.onScenes;
  s.sfx.ambianceUnderScenes = s.sfx.ambianceUnderScenes === true;
  s.sfx.categories = { ...d.sfx.categories, ...(s.sfx.categories ?? {}) };
  s.sfx.manual = Array.isArray(s.sfx.manual)
    ? s.sfx.manual
        .filter((m) => m && Number.isFinite(m.time) && m.category in d.sfx.categories)
        // Un fichier choisi doit être une référence sûre ; sinon on retombe sur la catégorie.
        .map((m) => ({ ...m, volume: num(m.volume, 0.8, 0, 2), media: isSafeMediaRef(m.media) ? m.media : undefined, label: typeof m.label === "string" ? m.label.slice(0, 120) : undefined }))
    : [];

  const m = s.music;
  m.media = isSafeMediaRef(m.media) ? m.media : null;
  m.volume = num(m.volume, d.music.volume, 0, 1);
  m.startOffsetSec = num(m.startOffsetSec, 0, 0, 36000);
  m.durationSec = num(m.durationSec, 0, 0, 36000);
  m.dipOnPunchlines = Boolean(m.dipOnPunchlines);
  m.dipLevel = num(m.dipLevel, d.music.dipLevel, 0, 1);
  m.fadeInSec = num(m.fadeInSec, d.music.fadeInSec, 0, 20);
  m.fadeOutSec = num(m.fadeOutSec, d.music.fadeOutSec, 0, 20);
  m.duckLevel = num(m.duckLevel, d.music.duckLevel, 0, 1);
  m.duckAttackSec = num(m.duckAttackSec, d.music.duckAttackSec, 0, 3);
  m.duckReleaseSec = num(m.duckReleaseSec, d.music.duckReleaseSec, 0, 5);

  s.audio.voiceVolume = num(s.audio.voiceVolume, 1, 0, 2);
  s.audio.cutFadeFrames = Math.round(num(s.audio.cutFadeFrames, 1, 0, 4));
  s.audio.targetLufs = num(s.audio.targetLufs, d.audio.targetLufs, -30, -6);
  s.audio.truePeakDb = num(s.audio.truePeakDb, d.audio.truePeakDb, -9, 0);
  s.audio.clipGuard = Boolean(s.audio.clipGuard);
  s.audio.denoise = oneOf(s.audio.denoise, ["off", "moderee", "forte"] as const, "off");

  s.brolls = Array.isArray(s.brolls)
    ? s.brolls
        .filter((b) => b && isSafeMediaRef(b.media) && Number.isFinite(b.start) && Number.isFinite(b.duration) && b.duration > 0)
        .map((b) => ({
          ...b,
          volume: num(b.volume, 0, 0, 2),
          fadeSec: num(b.fadeSec, 0.2, 0, 3),
          srcIn: num(b.srcIn, 0, 0, 36000),
          corner: oneOf(b.corner, ["hautGauche", "hautDroite", "milieuGauche", "milieuDroite"] as const, "hautDroite"),
        }))
    : [];

  // Étalonnage : une LUT doit être une référence sûre vers un .cube ; intensité 0..1.
  const grade = (g: unknown) => {
    const x = (g ?? {}) as Partial<ProjectSettings["color"]>;
    const lut = isSafeMediaRef(x.lut) && /\.cube$/i.test(x.lut.path) ? x.lut : null;
    return { enabled: Boolean(x.enabled) && lut !== null, lut, intensity: num(x.intensity, 1, 0, 1) };
  };
  s.color = grade(s.color);
  s.brolls = s.brolls.map((b) => (b.color ? { ...b, color: grade(b.color) } : b));
  const t = s.theme;
  // Thème par défaut de la v1.0 : id « dotendi » avec l'accent rose #FF2D95. Hérité sans choix de
  // l'utilisateur (le rose n'a jamais été validé) → charte bleu nuit et jaune. Le rose reste
  // disponible en le choisissant explicitement (« DOTENDI rose (ancien) », id dotendi-rose).
  if (t.id === "dotendi" && String(t.colors.accent).toUpperCase() === "#FF2D95") {
    t.colors = { ...d.theme.colors };
    if (String(s.captions.highlightColor).toUpperCase() === "#FF2D95") s.captions.highlightColor = d.theme.colors.accent;
  }
  for (const k of Object.keys(d.theme.colors) as (keyof typeof d.theme.colors)[]) t.colors[k] = color(t.colors[k], d.theme.colors[k]);
  t.logo.media = isSafeMediaRef(t.logo.media) ? t.logo.media : null;
  t.logo.sizePx = num(t.logo.sizePx, d.theme.logo.sizePx, 10, 400);
  t.logo.opacity = num(t.logo.opacity, d.theme.logo.opacity, 0, 1);
  t.logo.text = typeof t.logo.text === "string" ? t.logo.text.slice(0, 40) : "";

  const g = s.graphics;
  g.enabled = Boolean(g.enabled);
  g.preset = oneOf(g.preset, SCENE_PRESET_IDS, d.graphics.preset);
  g.dedupeCaptions = g.dedupeCaptions !== false;
  const family = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : null);
  g.titleFont = family(g.titleFont);
  g.bodyFont = family(g.bodyFont);
  const gradientIds = GRADIENTS.map((x) => x.id);
  g.gradient = typeof g.gradient === "string" && gradientIds.includes(g.gradient) ? g.gradient : null;
  const palette = (p: unknown, fallback: ScenePalette): ScenePalette => {
    const x = (p ?? {}) as Partial<ScenePalette>;
    return { background: color(x.background, fallback.background), text: color(x.text, fallback.text), accent: color(x.accent, fallback.accent), secondary: color(x.secondary, fallback.secondary) };
  };
  g.palette = g.palette && typeof g.palette === "object" ? palette(g.palette, SCENE_PRESETS[g.preset].palette) : null;
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  g.rejected = Array.isArray(g.rejected) ? g.rejected.filter((x): x is string => typeof x === "string").slice(0, 500) : [];
  g.scenes = Array.isArray(g.scenes)
    ? g.scenes
        .filter((x) => x && typeof x.id === "string" && typeof x.fromWordId === "string" && typeof x.toWordId === "string")
        .slice(0, 200)
        .map((x) => ({
          id: x.id,
          proposalId: typeof x.proposalId === "string" ? x.proposalId : null,
          layout: oneOf(x.layout, ["titre", "motCle", "phrase", "chiffre", "etapes", "carte", "nom", "murCartes", "pageProfil", "manifeste", "chrono", "filConducteur", "logoFin", "depart", "commentaire"] as const, "phrase"),
          preset: x.preset === null ? null : oneOf(x.preset, SCENE_PRESET_IDS, g.preset),
          title: text(x.title, 120),
          subtitle: text(x.subtitle, 160),
          items: Array.isArray(x.items) ? x.items.map((i) => text(i, 60)).filter(Boolean).slice(0, 6) : [],
          media: isSafeMediaRef(x.media) ? x.media : null,
          fromWordId: x.fromWordId,
          toWordId: x.toWordId,
          keepFace: Boolean(x.keepFace),
          palette: x.palette && typeof x.palette === "object" ? Object.fromEntries(Object.entries(x.palette).filter(([k, v]) => ["background", "text", "accent", "secondary"].includes(k) && typeof v === "string" && COLOR.test(v))) : null,
          enter: oneOf(x.enter, ["fondu", "montee", "revelation"] as const, "fondu"),
          exit: oneOf(x.exit, ["fondu", "rapide"] as const, "fondu"),
          gradient: x.gradient === "uni" || (typeof x.gradient === "string" && gradientIds.includes(x.gradient)) ? x.gradient : null,
          grid: typeof x.grid === "string" && (GRID_IDS as string[]).includes(x.grid) ? x.grid : null,
          itemWordIds: Array.isArray(x.itemWordIds) && x.itemWordIds.length <= 6 && x.itemWordIds.every((i) => typeof i === "string") ? x.itemWordIds : null,
        }))
        // Un instant par élément, sinon on revient à l'apparition échelonnée.
        .map((x) => (x.itemWordIds && x.itemWordIds.length !== x.items.length ? { ...x, itemWordIds: null } : x))
    : [];

  const e = s.export;
  e.crf = Math.round(num(e.crf, d.export.crf, 14, 35));
  e.previewScale = num(e.previewScale, d.export.previewScale, 0.25, 1);
  e.x264Preset = oneOf(e.x264Preset, ["ultrafast", "veryfast", "fast", "medium", "slow"] as const, d.export.x264Preset);
  e.audioBitrate = oneOf(e.audioBitrate, ["128k", "192k", "256k"] as const, d.export.audioBitrate);
  e.fileName = typeof e.fileName === "string" && e.fileName.trim() ? e.fileName.trim().slice(0, 100) : d.export.fileName;
  e.outputDir = typeof e.outputDir === "string" && e.outputDir.trim() ? e.outputDir.trim() : null;
  return s;
};
