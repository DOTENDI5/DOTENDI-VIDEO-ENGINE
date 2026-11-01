// Scènes graphiques : presets, palettes, lisibilité et placement dans le montage.
// Module pur et déterministe : mêmes réglages → mêmes scènes, dans l'aperçu comme à l'export.
import { contrastRatio } from "./color.ts";
import { GRADIENTS, GRAPHIC_PALETTES, THEMATIC_PALETTES, gradientCss, pickGrid, textOnGradient } from "./design-system.ts";

/** Mises en page qui reçoivent le dégradé du projet ; les autres restent sobres (fond uni). */
export const GRADIENT_LAYOUTS = new Set(["titre", "chiffre", "motCle"]);
/** Scènes signature (composition dédiée, texte déjà mis en scène) : les sous-titres s'y effacent toujours. */
export const SIGNATURE_LAYOUTS = new Set(["murCartes", "pageProfil", "manifeste", "chrono", "filConducteur", "logoFin", "depart", "commentaire"]);
export const signatureIntervals = (scenes: PlannedScene[]): Interval[] => scenes.filter((s) => SIGNATURE_LAYOUTS.has(s.layout)).map((s) => ({ start: s.start, end: s.start + s.duration }));

/** Seuil d'ALERTE (pas une règle) : au-delà d'un tiers de la durée en scènes plein écran, la facecam s'efface. */
export const INSERT_SHARE_ALERT = 1 / 3;
/** En dessous de cet écart, deux scènes plein écran s'enchaînent sans vrai retour au visage. */
export const MIN_FACECAM_BETWEEN_INSERTS_SEC = 1.5;
/** Éléments réellement affichés par les scènes signature (au-delà, ils sont ignorés). */
const SIGNATURE_ITEM_LIMITS: Record<string, number> = { murCartes: 6, pageProfil: 3, manifeste: 2, chrono: 1, filConducteur: 6, logoFin: 5, depart: 5, commentaire: 2 };

/** Rythme des inserts : part de la durée, enchaînements sans facecam, éléments au-delà de la capacité d'une scène. */
export const insertRhythmWarnings = (scenes: Pick<PlannedScene, "start" | "duration" | "fullScreen" | "layout" | "title" | "items">[], totalSec: number): string[] => {
  const out: string[] = [];
  const full = scenes.filter((s) => s.fullScreen).sort((a, b) => a.start - b.start);
  const share = totalSec > 0 ? full.reduce((n, s) => n + s.duration, 0) / totalSec : 0;
  if (share > INSERT_SHARE_ALERT) out.push(`Inserts plein écran : ${Math.round(share * 100)} % de la durée (seuil d'alerte : un tiers). Vérifiez que la facecam reste dominante.`);
  for (let i = 1; i < full.length; i++) {
    const gap = full[i].start - (full[i - 1].start + full[i - 1].duration);
    if (gap < MIN_FACECAM_BETWEEN_INSERTS_SEC) out.push(`Scènes « ${full[i - 1].title || full[i - 1].layout} » et « ${full[i].title || full[i].layout} » enchaînées avec ${Math.max(0, gap).toFixed(1)} s de facecam entre elles : retour au visage insuffisant.`);
  }
  for (const s of scenes) {
    const max = SIGNATURE_ITEM_LIMITS[s.layout];
    if (max !== undefined && s.items.length > max) out.push(`Scène « ${s.layout} » : ${s.items.length} éléments, ${max} affichés au plus — les suivants ne sont pas montrés.`);
  }
  return out;
};
import { normalizeWord } from "./math.ts";
import { mapInterval } from "./timeline.ts";
import type { CaptionPage, GraphicScene, GraphicsSettings, Interval, PlannedScene, ScenePalette, ScenePresetId, SceneStyle, Timeline, Word } from "./types.ts";

type PresetDef = Omit<SceneStyle, "palette" | "preset"> & { label: string; description: string; palette: ScenePalette };

/**
 * Six familles de composition. Polices : uniquement celles présentes dans public/assets/fonts
 * (Playfair Display, Cinzel, Anton, Archivo, Archivo Condensed), avec une police système en secours.
 */
export const SCENE_PRESETS: Record<ScenePresetId, PresetDef> = {
  editorialBlanc: {
    label: "Éditorial blanc",
    description: "Blanc cassé, texte sombre, accent discret, beaucoup d'espace.",
    palette: { background: "#F6F3EC", text: "#16181D", accent: "#A8823A", secondary: "#6B6F78" },
    titleFont: "Playfair Display",
    bodyFont: "Archivo",
    titleWeight: 400,
    bodyWeight: 400,
    uppercaseTitle: false,
    align: "gauche",
    ornament: "lignes",
  },
  premiumSombre: {
    label: "Premium sombre",
    description: "Bleu nuit, texte blanc, accents dorés, arcs fins dans les angles.",
    palette: { background: "#0E1A2B", text: "#F5F3EE", accent: "#E2B53E", secondary: "#8FA3BF" },
    titleFont: "Cinzel",
    bodyFont: "Archivo",
    titleWeight: 600,
    bodyWeight: 300,
    uppercaseTitle: false,
    align: "centre",
    ornament: "arcs",
  },
  information: {
    label: "Information / éducation",
    description: "Fond clair, chiffres et mots-clés lisibles, formes géométriques simples.",
    palette: { background: "#EAF1F8", text: "#102033", accent: "#2563C9", secondary: "#E39B2D" },
    titleFont: "Archivo",
    bodyFont: "Archivo",
    titleWeight: 800,
    bodyWeight: 500,
    uppercaseTitle: false,
    align: "gauche",
    ornament: "blocs",
  },
  typoDynamique: {
    label: "Typographie dynamique",
    description: "Un mot ou une phrase courte domine l'écran, hiérarchie forte.",
    palette: { background: "#111214", text: "#F4F4F2", accent: "#F2C230", secondary: "#8A8D93" },
    titleFont: "Anton",
    bodyFont: "Archivo Condensed",
    titleWeight: 400,
    bodyWeight: 500,
    uppercaseTitle: true,
    align: "centre",
    ornament: "aucun",
  },
  chronologie: {
    label: "Chronologie / parcours",
    description: "Dates et étapes reliées par une ligne, pour les récits et les parcours.",
    palette: { background: "#F3F0E8", text: "#1C2430", accent: "#2E7D6B", secondary: "#8C96A3" },
    titleFont: "Archivo",
    bodyFont: "Archivo",
    titleWeight: 700,
    bodyWeight: 400,
    uppercaseTitle: false,
    align: "gauche",
    ornament: "frise",
  },
  carteIllustree: {
    label: "Carte illustrée",
    description: "Vraie image ou vrai logo quand il existe, titre et information secondaire.",
    palette: { background: "#FFFFFF", text: "#1A1C20", accent: "#1F3A5F", secondary: "#6B6F78" },
    titleFont: "Playfair Display",
    bodyFont: "Archivo",
    titleWeight: 400,
    bodyWeight: 400,
    uppercaseTitle: false,
    align: "centre",
    ornament: "cadre",
  },
};

export const SCENE_PRESET_IDS = Object.keys(SCENE_PRESETS) as ScenePresetId[];

/** Palettes cohérentes proposées (aucune n'est imposée ; chaque couleur reste modifiable). */
export const SCENE_PALETTES: { id: string; label: string; palette: ScenePalette }[] = [
  { id: "creme-encre", label: "Crème et encre", palette: SCENE_PRESETS.editorialBlanc.palette },
  { id: "nuit-or", label: "Bleu nuit et or", palette: SCENE_PRESETS.premiumSombre.palette },
  { id: "ciel-cobalt", label: "Ciel et cobalt", palette: SCENE_PRESETS.information.palette },
  { id: "graphite-citron", label: "Graphite et citron", palette: SCENE_PRESETS.typoDynamique.palette },
  { id: "sable-foret", label: "Sable et forêt", palette: SCENE_PRESETS.chronologie.palette },
  { id: "blanc-marine", label: "Blanc et marine", palette: SCENE_PRESETS.carteIllustree.palette },
  { id: "ardoise-corail", label: "Ardoise et corail", palette: { background: "#23272F", text: "#F3F1EC", accent: "#E8735A", secondary: "#9AA3B0" } },
  { id: "olive-lin", label: "Olive et lin", palette: { background: "#ECE6D8", text: "#2B2A22", accent: "#5E6B2E", secondary: "#8A8270" } },
  // Palettes thématiques DR STUDIO (identité bleu nuit / jaune).
  ...THEMATIC_PALETTES.map((p) => ({ id: p.id, label: p.name, palette: p.palette })),
  // Palettes graphiques du système de design (rôles calculés par contraste).
  ...GRAPHIC_PALETTES.map((p) => ({ id: p.id, label: p.name, palette: p.palette })),
];

/** Police système de secours quand la police du preset n'est pas installée. */
export const fallbackStack = (family: string) => (/Playfair|Cinzel/.test(family) ? `"${family}", Georgia, "Times New Roman", serif` : `"${family}", "Segoe UI", Arial, sans-serif`);

// ---------- Lisibilité (contraste WCAG 2.x) ----------
// Calculs partagés avec les sous-titres et le système de design (src/editor/color.ts).
export { contrastRatio, luminance } from "./color.ts";

/** Problèmes de lisibilité d'une palette (texte : 4,5:1 ; accent, élément graphique : 3:1). */
export const paletteProblems = (p: ScenePalette): string[] => {
  const out: string[] = [];
  const text = contrastRatio(p.text, p.background);
  if (text !== null && text < 4.5) out.push(`texte peu lisible sur le fond (contraste ${text.toFixed(1)}:1, minimum 4,5:1)`);
  const accent = contrastRatio(p.accent, p.background);
  if (accent !== null && accent < 3) out.push(`accent peu visible sur le fond (contraste ${accent.toFixed(1)}:1, minimum 3:1)`);
  return out;
};

/** Apparence finale : preset de la scène (ou du projet), palette du projet, retouches de la scène. */
export const sceneStyle = (g: Pick<GraphicsSettings, "preset" | "palette"> & Partial<Pick<GraphicsSettings, "titleFont" | "bodyFont">>, scene: Pick<GraphicScene, "preset" | "palette">): SceneStyle => {
  const preset = scene.preset ?? g.preset;
  const def = SCENE_PRESETS[preset];
  const { label: _l, description: _d, palette: presetPalette, ...rest } = def;
  void _l;
  void _d;
  // Polices choisies dans la bibliothèque : elles remplacent celles du style pour toutes les scènes.
  return { ...rest, titleFont: g.titleFont ?? rest.titleFont, bodyFont: g.bodyFont ?? rest.bodyFont, preset, palette: { ...(g.palette ?? presetPalette), ...(scene.palette ?? {}) } };
};

// ---------- Placement dans le montage ----------
/** La scène apparaît un peu avant le premier mot et reste un peu après le dernier. */
export const SCENE_LEAD_SEC = 0.12;
export const SCENE_HOLD_SEC = 0.3;
export const SCENE_MIN_SEC = 1.2;
export const SCENE_MAX_SEC = 8;
/** Plus court que ceci après résolution d'un chevauchement : la scène est retirée. */
const SCENE_DROP_SEC = 0.6;

/**
 * Place les scènes acceptées dans le montage d'après leurs mots (chronologie source).
 * Une scène dont un mot a été coupé est retirée et signalée ; deux scènes ne se chevauchent
 * jamais (la plus tardive commence à la fin de la précédente).
 */
export const planScenes = (g: GraphicsSettings, words: Word[], tl: Timeline, totalSec: number, frame: { width: number; height: number } = { width: 1080, height: 1920 }): { scenes: PlannedScene[]; warnings: string[] } => {
  const warnings: string[] = [];
  if (!g.enabled) return { scenes: [], warnings };
  const byId = new Map(words.map((w) => [w.id, w]));
  const placed: PlannedScene[] = [];
  for (const s of g.scenes) {
    if (s.keepFace) continue;
    const a = byId.get(s.fromWordId);
    const b = byId.get(s.toWordId);
    const ia = a ? mapInterval(tl, a.start, a.end) : null;
    const ib = b ? mapInterval(tl, b.start, b.end) : null;
    const label = s.title || s.subtitle || s.layout;
    if (!ia || !ib) {
      warnings.push(`Scène « ${label} » retirée : ses mots ont été coupés ou ne sont plus dans la transcription.`);
      continue;
    }
    const start = Math.max(0, Math.min(ia.start, ib.start) - SCENE_LEAD_SEC);
    let end = Math.max(ia.end, ib.end) + SCENE_HOLD_SEC;
    end = Math.min(totalSec, Math.max(end, start + SCENE_MIN_SEC), start + SCENE_MAX_SEC);
    if (end - start < SCENE_DROP_SEC) {
      warnings.push(`Scène « ${label} » retirée : trop courte à la fin du montage.`);
      continue;
    }
    let style = sceneStyle(g, s);
    const fullScreen = s.layout !== "nom";
    // Fond : un dégradé seulement là où il sert (titres, chiffres, mots-clés) ou si la scène le demande.
    const gid = !fullScreen || s.gradient === "uni" ? null : (s.gradient ?? (GRADIENT_LAYOUTS.has(s.layout) ? g.gradient : null));
    const grad = gid ? GRADIENTS.find((x) => x.id === gid) : undefined;
    let background: PlannedScene["background"] = { kind: "uni" };
    if (grad) {
      const t = textOnGradient(grad, [style.palette.text, "#FFFFFF", "#111111"]);
      const accentOk = Math.min(...grad.stops.map((c) => contrastRatio(style.palette.accent, c) ?? 1)) >= 3;
      style = { ...style, palette: { ...style.palette, text: t.color, accent: accentOk ? style.palette.accent : t.color, secondary: t.color } };
      background = { kind: "degrade", id: grad.id, css: gradientCss(grad), minContrast: t.minContrast };
      if (t.minContrast < 4.5) warnings.push(`Scène « ${label} » : dégradé « ${grad.name} » peu contrasté (${t.minContrast.toFixed(1)}:1) : texte agrandi avec une ombre légère, à réserver aux titres courts.`);
    } else {
      for (const p of paletteProblems(style.palette)) warnings.push(`Scène « ${label} » : ${p}.`);
    }
    const grid = !fullScreen ? "hierarchique" : (s.grid ?? pickGrid({ layout: s.layout, items: s.items.length, hasTitle: !!s.title, hasMedia: !!s.media, durationSec: end - start, landscape: frame.width > frame.height * 1.2, preset: style.preset, enter: s.enter }));
    // Énumération synchronisée : chaque élément apparaît quand son mot est prononcé (dans le montage).
    let itemTimes: number[] | null = null;
    if (s.itemWordIds && s.itemWordIds.length === s.items.length && s.items.length) {
      const times = s.itemWordIds.map((id) => {
        const w = byId.get(id);
        const iv = w ? mapInterval(tl, w.start, w.end) : null;
        return iv ? Math.max(0, iv.start - start) : null;
      });
      // Un mot coupé ou absent : apparition échelonnée pour toute la liste (pas de trou dans la liste).
      if (times.every((x): x is number => x !== null)) itemTimes = times;
      else warnings.push(`Scène « ${label} » : un élément de l'énumération a été coupé ; apparition échelonnée.`);
    }
    placed.push({ id: s.id, layout: s.layout, title: s.title, subtitle: s.subtitle, items: s.items, media: s.media, start, duration: end - start, fullScreen, captionsBand: null, style, enter: s.enter, exit: s.exit, background, grid, itemTimes });
  }
  placed.sort((x, y) => x.start - y.start || x.id.localeCompare(y.id));
  const out: PlannedScene[] = [];
  for (const p of placed) {
    const prev = out.at(-1);
    const prevEnd = prev ? prev.start + prev.duration : 0;
    if (prev && p.start < prevEnd) {
      const end = p.start + p.duration;
      if (end - prevEnd < SCENE_DROP_SEC) {
        warnings.push(`Scène « ${p.title || p.layout} » retirée : elle recouvre presque entièrement la scène précédente.`);
        continue;
      }
      // Les éléments synchronisés restent calés sur leurs mots : leurs instants sont relatifs au DÉBUT de la scène,
      // qui vient d'être repoussé (sinon chaque élément apparaissait en retard d'autant, constaté le 22/10).
      const shift = prevEnd - p.start;
      out.push({ ...p, start: prevEnd, duration: end - prevEnd, itemTimes: p.itemTimes ? p.itemTimes.map((x) => Math.max(0, x - shift)) : null });
    } else out.push(p);
  }
  return { scenes: out, warnings };
};

/**
 * Intervalles où les sous-titres font doublon avec une scène plein écran : la scène affiche
 * déjà au moins 70 % des mots prononcés pendant qu'elle est visible.
 */
export const duplicateCaptionIntervals = (scenes: PlannedScene[], pages: CaptionPage[]): Interval[] => {
  const out: Interval[] = [];
  for (const s of scenes) {
    if (!s.fullScreen) continue;
    const shown = new Set([s.title, s.subtitle, ...s.items].join(" ").split(/\s+/).map(normalizeWord).filter(Boolean));
    const spoken = pages
      .flatMap((p) => p.words)
      .filter((w) => (w.start + w.end) / 2 >= s.start && (w.start + w.end) / 2 < s.start + s.duration)
      .map((w) => normalizeWord(w.text))
      .filter(Boolean);
    if (spoken.length && spoken.filter((w) => shown.has(w)).length / spoken.length >= 0.7) out.push({ start: s.start, end: s.start + s.duration });
  }
  return out;
};

/** Retire des sous-titres les mots situés dans ces intervalles (les pages vides disparaissent). */
export const hideCaptionsIn = (pages: CaptionPage[], hidden: Interval[]): CaptionPage[] => {
  if (!hidden.length) return pages;
  const inside = (t: number) => hidden.some((h) => t >= h.start && t < h.end);
  return pages
    .map((p) => {
      const words = p.words.filter((w) => !inside((w.start + w.end) / 2));
      return words.length === p.words.length ? p : words.length ? { ...p, words, start: words[0].start, end: words.at(-1)!.end } : null;
    })
    .filter((p): p is CaptionPage => p !== null);
};

/** Familles de polices utilisées par les scènes (à charger avant le rendu). */
// ---------- Taille des titres ----------
/**
 * Largeur moyenne d'un caractère (en em) du mot le plus large d'un échantillon français, MESURÉE le 18/10/2026
 * dans Chrome (canvas measureText, fichiers de public/assets/fonts et polices Windows), graisse de titre la plus
 * forte utilisée. [minuscules, majuscules].
 */
const CHAR_WIDTH_EM: Record<string, [number, number]> = {
  Anton: [0.49, 0.489],
  Archivo: [0.651, 0.797],
  "Archivo Condensed": [0.458, 0.582],
  "Archivo ExtraCondensed": [0.396, 0.507],
  "Archivo Expanded": [0.726, 0.94],
  "Playfair Display": [0.564, 0.729],
  Cinzel: [0.7, 0.752],
  Isometra: [0.799, 1.017],
  "Eagle Lake": [0.685, 0.865],
  Caveat: [0.413, 0.551],
  "Shadows Into Light": [0.454, 0.55],
  "Segoe UI": [0.595, 0.725],
  "Arial Black": [0.651, 0.793],
  Impact: [0.502, 0.519],
  Georgia: [0.625, 0.796],
  Verdana: [0.67, 0.783],
  "Trebuchet MS": [0.552, 0.638],
};
/** Police non mesurée : on prend la plus large mesurée (Isometra), pour ne jamais déborder. */
const UNKNOWN_WIDTH_EM: [number, number] = [0.8, 1.02];

export const charWidthEm = (family: string, uppercase: boolean) => (CHAR_WIDTH_EM[family] ?? UNKNOWN_WIDTH_EM)[uppercase ? 1 : 0];

/** Les espaces à l'intérieur d'un nombre (« 1 250 000 € ») deviennent insécables : un nombre ne se coupe pas. */
export const keepNumbersTogether = (title: string) => title.replace(/(\d)[ \u202f](?=\d|€|%)/g, "$1\u00a0");

/**
 * Taille d'un titre : la taille voulue, réduite si besoin pour que le mot le plus long tienne sur une ligne
 * dans la largeur disponible (marge de 6 % pour l'interlettrage et l'arrondi). Ne grossit jamais un titre.
 */
export const fitTitleSize = (title: string, preferredPx: number, availableWidthPx: number, family: string, uppercase: boolean, singleLine = false) => {
  // Une ligne imposée (liste d'étapes) : c'est le texte entier qui doit tenir, pas seulement son mot le plus long.
  const tokens = singleLine ? [title.trim()].filter(Boolean) : keepNumbersTogether(title).split(/[ \t\r\n]+/).filter(Boolean);
  if (!tokens.length) return preferredPx;
  const longest = Math.max(...tokens.map((w) => [...w].length));
  const fit = (Math.max(0, availableWidthPx) * 0.94) / (longest * charWidthEm(family, uppercase));
  return Math.min(preferredPx, fit);
};

/** Taille voulue des éléments d'une liste en ligne (avant ajustement à la largeur) ; échelle 1 = valeurs historiques. */
export const clampItemScale = (scale?: number) => Math.min(2, Math.max(1, scale ?? 1));
/**
 * Largeur de la plus longue ligne d'une liste dont chaque élément occupe `lines[i]` lignes (1 ou 2) équilibrées : sur
 * deux lignes, coupure entre deux mots qui minimise la plus longue des deux (comme `text-wrap: balance`). `measure` :
 * largeur réelle d'un texte (canvas au rendu). Bornée par la largeur disponible. Sert seulement à centrer le bloc :
 * la largeur de mise en page (donc les retours à la ligne) ne change pas, une erreur décale sans jamais couper.
 */
export const listContentWidth = (items: string[], lines: number[], measure: (text: string) => number, avail: number, scales: number[] = []) =>
  Math.min(avail, Math.max(0, ...items.map((it, i) => {
    const words = it.split(" ");
    const k = scales[i] ?? 1;
    if ((lines[i] ?? 1) < 2 || words.length < 2) return measure(it) * k;
    return k * Math.min(...words.slice(1).map((_, k) => Math.max(measure(words.slice(0, k + 1).join(" ")), measure(words.slice(k + 1).join(" ")))));
  })));

export const listItemPreferredSize =(longest: string, k: number, scale?: number) => (longest.length <= 12 ? 60 : 46) * k * clampItemScale(scale);

export const sceneFontFamilies = (scenes: PlannedScene[]) => [...new Set(scenes.flatMap((s) => [s.style.titleFont, s.style.bodyFont]))];

// ---------- Animation (temps en secondes depuis le début de la scène) ----------
/** Durées d'entrée et de sortie, bornées par la durée réelle de la scène (lisibles, jamais envahissantes). */
export const sceneTimings = (durationSec: number, enter: PlannedScene["enter"], exit: PlannedScene["exit"]) => ({
  inSec: Math.min(enter === "revelation" ? 0.5 : 0.4, durationSec * 0.25),
  outSec: Math.min(exit === "rapide" ? 0.15 : 0.3, durationSec * 0.15),
  /** Décalage du texte secondaire et des éléments suivants (apparition progressive). */
  staggerSec: Math.min(0.12, durationSec * 0.05),
});

const easeOut = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

/**
 * État de la scène à l'instant t : opacité d'ensemble (fondu d'entrée et de sortie) et
 * progression d'apparition de l'élément n° `index` (0 = titre). Aucun mouvement permanent :
 * une fois entré, tout reste immobile jusqu'à la sortie.
 */
export const sceneEnvelope = (t: number, durationSec: number, enter: PlannedScene["enter"], exit: PlannedScene["exit"], index = 0) => {
  const { inSec, outSec, staggerSec } = sceneTimings(durationSec, enter, exit);
  const opacity = Math.min(easeOut(t / Math.max(1e-3, inSec)), easeOut((durationSec - t) / Math.max(1e-3, outSec)));
  const reveal = easeOut((t - index * staggerSec) / Math.max(1e-3, inSec));
  return { opacity: Math.max(0, Math.min(1, opacity)), reveal };
};

/**
 * Progression d'apparition de l'élément n° i d'une liste : à son instant prononcé si la scène en a un
 * (énumération synchronisée), sinon échelonnée comme avant (index + 1). Une fois apparu, il reste affiché.
 */
export const itemReveal = (t: number, i: number, scene: Pick<PlannedScene, "duration" | "enter" | "exit" | "itemTimes">) => {
  const at = scene.itemTimes?.[i];
  if (at === undefined) return sceneEnvelope(t, scene.duration, scene.enter, scene.exit, i + 1).reveal;
  return easeOut((t - at) / ITEM_REVEAL_SEC);
};
/** Durée d'apparition d'un élément synchronisé sur la parole. */
export const ITEM_REVEAL_SEC = 0.3;

/** Couleur lisible pour un texte secondaire : la couleur voulue si son contraste suffit (4,5:1), sinon celle du texte. */
export const readableOn = (wanted: string, background: string, fallback: string) => ((contrastRatio(wanted, background) ?? 0) >= 4.5 ? wanted : fallback);

/**
 * Effets dessinés POUR la vidéo de la personne (cadres, flèches, textes, Lottie…) : sans objet
 * pendant une scène plein écran, qui remplace cette image. Les effets globaux restent
 * (barre de progression, fondus, flash).
 */
export const SCENE_KEEPS_EFFECTS = new Set(["barreProgression", "fondu", "flash", "shake", "flou"]);
export const effectsOutsideScenes = <E extends { kind: string; start: number; duration: number }>(effects: E[], scenes: PlannedScene[]) => {
  const full = scenes.filter((s) => s.fullScreen);
  const hidden: E[] = [];
  const kept = effects.filter((e) => {
    if (SCENE_KEEPS_EFFECTS.has(e.kind)) return true;
    const clash = full.some((s) => e.start < s.start + s.duration && s.start < e.start + e.duration);
    if (clash) hidden.push(e);
    return !clash;
  });
  return { kept, hidden };
};
