import { clamp, ease, lerp, stableId } from "./math.ts";
import type { CameraState, CaptionPage, EasingId, Timeline, ZoomEvent, ZoomKind, ZoomSettings } from "./types.ts";

type ZoomShape = {
  duration: number;
  /** Amplitude à intensité 1 (0.15 = +15 %). */
  amount: number;
  /** "in" : 1 → 1+a ; "out" : 1+a → 1. */
  direction: "in" | "out";
  easing: EasingId;
  hold: number;
  returnDuration: number;
  returnEasing: EasingId;
  panX?: number;
  panY?: number;
};

/** Bibliothèque des mouvements. Les valeurs sont volontairement modérées. */
export const ZOOM_PRESETS: Record<ZoomKind, ZoomShape & { label: string }> = {
  lentIn: { label: "Zoom in lent", duration: 3, amount: 0.08, direction: "in", easing: "easeInOut", hold: 0.5, returnDuration: 1.2, returnEasing: "easeInOut" },
  rapideIn: { label: "Zoom in rapide", duration: 0.25, amount: 0.15, direction: "in", easing: "easeOut", hold: 1.2, returnDuration: 0.45, returnEasing: "easeInOut" },
  lentOut: { label: "Zoom out progressif", duration: 2.5, amount: 0.1, direction: "out", easing: "easeInOut", hold: 0, returnDuration: 0, returnEasing: "linear" },
  rapideOut: { label: "Zoom out rapide", duration: 0.3, amount: 0.15, direction: "out", easing: "easeOut", hold: 0, returnDuration: 0, returnEasing: "linear" },
  revelation: { label: "Zoom de révélation", duration: 1.2, amount: 0.25, direction: "out", easing: "easeOut", hold: 0, returnDuration: 0, returnEasing: "linear" },
  reaction: { label: "Zoom de réaction", duration: 0.12, amount: 0.2, direction: "in", easing: "easeOut", hold: 0.5, returnDuration: 0.3, returnEasing: "easeInOut" },
  punchline: { label: "Zoom punchline", duration: 0.18, amount: 0.18, direction: "in", easing: "spring", hold: 1, returnDuration: 0.5, returnEasing: "easeInOut" },
  alterne: { label: "Alterné rapproché / normal", duration: 0, amount: 0.12, direction: "in", easing: "linear", hold: 1.5, returnDuration: 0, returnEasing: "linear" },
  panoramique: { label: "Zoom avec déplacement", duration: 2, amount: 0.1, direction: "in", easing: "easeInOut", hold: 0.3, returnDuration: 0.8, returnEasing: "easeInOut", panX: 0.03 },
  microRythme: { label: "Micro-zoom rythmique", duration: 0.25, amount: 0.03, direction: "in", easing: "easeOut", hold: 0.05, returnDuration: 0.35, returnEasing: "easeInOut" },
  rebond: { label: "Zoom avec rebond", duration: 0.4, amount: 0.14, direction: "in", easing: "spring", hold: 0.8, returnDuration: 0.4, returnEasing: "easeInOut" },
  cameraDynamique: { label: "Caméra dynamique", duration: 0.6, amount: 0.12, direction: "in", easing: "easeOut", hold: 1, returnDuration: 0.6, returnEasing: "easeInOut", panX: -0.02, panY: 0.01 },
  retourFluide: { label: "Retour fluide au cadrage", duration: 0.6, amount: 0.12, direction: "out", easing: "easeInOut", hold: 0, returnDuration: 0, returnEasing: "linear" },
};

export const makeZoom = (
  kind: ZoomKind,
  start: number,
  intensity: number,
  anchor: { x: number; y: number },
  source: ZoomEvent["source"],
): ZoomEvent => {
  const p = ZOOM_PRESETS[kind];
  const a = p.amount * clamp(intensity, 0, 1.5);
  const big = 1 + a;
  return {
    id: stableId("z", kind, start.toFixed(3), source),
    kind,
    start,
    duration: p.duration,
    fromScale: p.direction === "in" ? 1 : big,
    toScale: p.direction === "in" ? big : 1,
    anchorX: anchor.x,
    anchorY: anchor.y,
    panX: (p.panX ?? 0) * intensity,
    panY: (p.panY ?? 0) * intensity,
    easing: p.easing,
    hold: p.hold,
    returnDuration: p.returnDuration,
    returnEasing: p.returnEasing,
    intensity,
    source,
  };
};

/** Fin totale d'un événement (entrée + maintien + retour). Sans retour, il dure jusqu'au suivant. */
export const zoomEnd = (z: ZoomEvent) => z.start + z.duration + z.hold + z.returnDuration;

/** Valeur relative (échelle, déplacement) d'un événement à l'instant t, ou null s'il est inactif. */
const evalEvent = (z: ZoomEvent, t: number): { scale: number; panX: number; panY: number } | null => {
  if (t < z.start) return null;
  const u = t - z.start;
  const inEnd = z.duration;
  const holdEnd = inEnd + z.hold;
  const retEnd = holdEnd + z.returnDuration;
  if (u < inEnd) {
    const k = ease(z.easing, u / inEnd);
    return { scale: lerp(z.fromScale, z.toScale, k), panX: z.panX * k, panY: z.panY * k };
  }
  if (z.returnDuration <= 0) return { scale: z.toScale, panX: z.panX, panY: z.panY };
  if (u < holdEnd) return { scale: z.toScale, panX: z.panX, panY: z.panY };
  if (u < retEnd) {
    const k = ease(z.returnEasing, (u - holdEnd) / z.returnDuration);
    return { scale: lerp(z.toScale, 1, k), panX: z.panX * (1 - k), panY: z.panY * (1 - k) };
  }
  return null;
};

/**
 * État de la caméra virtuelle à l'instant t (montage). Fonction pure : ne dépend que de t et
 * des événements, jamais de la frame précédente (rendu en parallèle possible).
 * - baseScale : cadrage du segment courant (alternance aux coupes).
 * - le dernier événement commencé l'emporte ; un événement "sans retour" persiste jusqu'au suivant.
 * - l'échelle ne descend jamais sous 1 et le déplacement est borné : jamais de bande noire.
 */
export const cameraAt = (
  t: number,
  events: ZoomEvent[],
  baseScale: number,
  opts: { maxScale: number; anchorX: number; anchorY: number },
): CameraState => {
  let active: { scale: number; panX: number; panY: number } | null = null;
  let anchorX = opts.anchorX;
  let anchorY = opts.anchorY;
  for (let i = events.length - 1; i >= 0; i--) {
    const z = events[i];
    if (z.start > t) continue;
    active = evalEvent(z, t);
    if (active) {
      anchorX = z.anchorX;
      anchorY = z.anchorY;
    }
    break; // seul le dernier événement commencé compte
  }
  const rel = active ?? { scale: 1, panX: 0, panY: 0 };
  const scale = clamp(baseScale * rel.scale, 1, opts.maxScale);
  // Bornes du déplacement pour que l'image agrandie couvre toujours tout le cadre.
  const maxRight = anchorX * (scale - 1);
  const maxLeft = (1 - anchorX) * (scale - 1);
  const maxDown = anchorY * (scale - 1);
  const maxUp = (1 - anchorY) * (scale - 1);
  return {
    scale,
    anchorX,
    anchorY,
    translateX: clamp(rel.panX, -maxLeft, maxRight),
    translateY: clamp(rel.panY, -maxUp, maxDown),
  };
};

/** Demi-durée d'une transition de coupe (elle est centrée sur la coupe). */
export const CUT_TRANSITION_HALF_SEC = 0.12;

/**
 * Coupes qui reçoivent une transition : une coupe sur deux au plus, en respectant un écart
 * minimal, pour ne pas transformer chaque jump cut en effet.
 */
export const pickCutTransitions = (tl: Timeline, s: ZoomSettings): { time: number; kind: "zoom" | "glissement" }[] => {
  if (!s.enabled || s.cutTransition === "aucune") return [];
  const kind = s.cutTransition;
  const out: { time: number; kind: "zoom" | "glissement" }[] = [];
  let last = -Infinity;
  for (const seg of tl.segments.slice(1)) {
    const t = seg.editStartFrame / tl.fps;
    if (t - last >= s.cutTransitionMinGapSec) {
      out.push({ time: t, kind });
      last = t;
    }
  }
  return out;
};

/**
 * Effet de caméra d'une transition à l'instant t (fonction pure) :
 * - « zoom » : poussée d'échelle qui culmine sur la coupe ;
 * - « glissement » : déplacement horizontal rapide + flou de mouvement, sortie d'un côté, entrée de l'autre.
 */
export const cutTransitionAt = (t: number, transitions: { time: number; kind: "zoom" | "glissement" }[], intensity: number, anchorX = 0.5) => {
  for (const tr of transitions) {
    const u = (t - tr.time) / CUT_TRANSITION_HALF_SEC; // -1 .. 1 autour de la coupe
    if (u < -1 || u > 1) continue;
    const bump = 1 - Math.abs(u); // 0 → 1 (coupe) → 0
    const k = ease("easeOut", bump);
    if (tr.kind === "zoom") return { scaleMul: 1 + 0.12 * intensity * k, shiftX: 0, blurPx: 6 * intensity * k };
    // Avant la coupe l'image part vers la gauche, après elle arrive depuis la droite.
    const dir = u < 0 ? -1 : 1;
    const scaleMul = 1 + 0.14 * k;
    // Décalage borné à la plus petite marge créée par l'agrandissement autour du point
    // d'ancrage : aucune bande noire, même avec un cadrage décentré.
    const shift = Math.min(0.06 * intensity * k, Math.min(anchorX, 1 - anchorX) * (scaleMul - 1));
    return { scaleMul, shiftX: -dir * shift, blurPx: 14 * intensity * k };
  }
  return { scaleMul: 1, shiftX: 0, blurPx: 0 };
};

/** Échelle de base de chaque segment : alterne normal / rapproché à chaque coupe. */
export const alternateBaseScales = (tl: Timeline, s: ZoomSettings): number[] =>
  tl.segments.map((_, i) => (s.enabled && s.alternateOnCuts && i % 2 === 1 ? 1 + (s.alternateScale - 1) * Math.max(0.3, s.intensity) : 1));

/**
 * Zooms automatiques :
 * - sur les mots-clés (premier mot mis en évidence d'une page) ;
 * - au début de chaque phrase (structure réelle du discours, issue de la ponctuation) ;
 * - micro-zooms rythmiques réguliers, seulement là où rien d'autre ne se passe ;
 * en respectant un écart minimal pour ne pas fatiguer le spectateur.
 * Les zooms manuels sont toujours conservés.
 */
export const buildZoomEvents = (pages: CaptionPage[], totalSec: number, s: ZoomSettings): ZoomEvent[] => {
  const anchor = { x: s.anchorX, y: s.anchorY };
  const manual = s.manual.map((z) => ({ ...z, source: "manuel" as const }));
  if (!s.enabled) return [];
  const events: ZoomEvent[] = [...manual];
  const busy = (t: number, gap: number) => events.some((z) => t >= z.start - gap && t <= zoomEnd(z) + gap);

  if (s.onKeywords) {
    for (const p of pages) {
      const w = p.words.find((x) => x.emphasis);
      if (!w) continue;
      const t = Math.max(0, w.start - 0.05);
      if (!busy(t, s.minGapSec)) events.push(makeZoom(s.keywordZoom, t, s.intensity, anchor, "auto-mot-cle"));
    }
  }
  if (s.onSentences) {
    // Début de phrase = première page, ou page qui suit une page terminée par . ! ? …
    pages.forEach((p, i) => {
      const prev = pages[i - 1];
      const startsSentence = !prev || /[.!?…]$/.test(prev.words[prev.words.length - 1]?.text ?? "");
      if (!startsSentence || !p.words.length) return;
      const t = Math.max(0, p.words[0].start - 0.05);
      if (!busy(t, s.minGapSec)) events.push(makeZoom(s.sentenceZoom, t, s.intensity, anchor, "auto-phrase"));
    });
  }
  if (s.rhythm && s.rhythmEverySec > 0) {
    for (let t = s.rhythmEverySec; t < totalSec - 1; t += s.rhythmEverySec) {
      if (!busy(t, s.minGapSec / 2)) events.push(makeZoom("microRythme", t, s.intensity, anchor, "auto-rythme"));
    }
  }
  return events.filter((z) => z.start < totalSec).sort((a, b) => a.start - b.start);
};
