import { clamp, ease, lerp, stableId } from "./math.ts";
import { sentenceEndAt, splitSentences } from "./sentences.ts";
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

/**
 * Bibliothèque des mouvements. Valeurs modérées ; entrées ≥ 0,3 s et retours ≥ 0,5 s pour éviter
 * les mouvements trop rapides. Courbe « smooth » (smootherstep) : vitesse et accélération nulles au
 * départ et à l'arrivée (pas d'à-coup, contrairement à easeOut qui part à pleine vitesse), aucun dépassement.
 * Seul « rebond » utilise un ressort qui dépasse légèrement : c'est un choix explicite.
 */
export const ZOOM_PRESETS: Record<ZoomKind, ZoomShape & { label: string }> = {
  lentIn: { label: "Zoom in lent", duration: 3, amount: 0.08, direction: "in", easing: "smooth", hold: 0.5, returnDuration: 1.2, returnEasing: "smooth" },
  // Entrées « rapides » à 0,45 s et retours à 0,8 s (23/10) : à 0,32 s l'entrée du zoom punchline montait de
  // +2 % d'échelle par image avec 14 px de recadrage par image (mesuré sur VIDEO 16) — un à-coup sur l'accroche.
  rapideIn: { label: "Zoom in rapide", duration: 0.45, amount: 0.14, direction: "in", easing: "smooth", hold: 1.2, returnDuration: 0.8, returnEasing: "smooth" },
  lentOut: { label: "Zoom out progressif (après un zoom avant)", duration: 2.5, amount: 0.1, direction: "out", easing: "smooth", hold: 0, returnDuration: 0, returnEasing: "linear" },
  rapideOut: { label: "Zoom out rapide (après un zoom avant)", duration: 0.45, amount: 0.15, direction: "out", easing: "smooth", hold: 0, returnDuration: 0, returnEasing: "linear" },
  revelation: { label: "Zoom de révélation (sur une coupe)", duration: 1.2, amount: 0.25, direction: "out", easing: "easeOut", hold: 0, returnDuration: 0, returnEasing: "linear" },
  reaction: { label: "Zoom de réaction", duration: 0.3, amount: 0.18, direction: "in", easing: "smooth", hold: 0.5, returnDuration: 0.5, returnEasing: "smooth" },
  punchline: { label: "Zoom punchline", duration: 0.45, amount: 0.16, direction: "in", easing: "smooth", hold: 1, returnDuration: 0.8, returnEasing: "smooth" },
  alterne: { label: "Alterné rapproché / normal", duration: 0, amount: 0.12, direction: "in", easing: "linear", hold: 1.5, returnDuration: 0, returnEasing: "linear" },
  panoramique: { label: "Zoom avec déplacement", duration: 2, amount: 0.1, direction: "in", easing: "smooth", hold: 0.3, returnDuration: 0.8, returnEasing: "smooth", panX: 0.03 },
  microRythme: { label: "Micro-zoom rythmique", duration: 0.35, amount: 0.03, direction: "in", easing: "smooth", hold: 0.05, returnDuration: 0.5, returnEasing: "smooth" },
  rebond: { label: "Zoom avec rebond (dépasse légèrement)", duration: 0.45, amount: 0.14, direction: "in", easing: "spring", hold: 0.8, returnDuration: 0.5, returnEasing: "smooth" },
  cameraDynamique: { label: "Caméra dynamique", duration: 0.6, amount: 0.12, direction: "in", easing: "smooth", hold: 1, returnDuration: 0.6, returnEasing: "smooth", panX: -0.02, panY: 0.01 },
  retourFluide: { label: "Retour fluide au cadrage", duration: 0.8, amount: 0.12, direction: "out", easing: "smooth", hold: 0, returnDuration: 0, returnEasing: "linear" },
};

export const isOutKind = (k: ZoomKind) => ZOOM_PRESETS[k].direction === "out";

export const makeZoom = (
  kind: ZoomKind,
  start: number,
  intensity: number,
  anchor: { x: number; y: number },
  source: ZoomEvent["source"],
  opts: { smoothness?: number; hold?: number } = {},
): ZoomEvent => {
  const p = ZOOM_PRESETS[kind];
  const a = p.amount * clamp(intensity, 0, 1.5);
  const big = 1 + a;
  // Fluidité : allonge (> 1) ou raccourcit (< 1) les mouvements, sans descendre sous les minimums.
  const sm = clamp(opts.smoothness ?? 1, 0.6, 2.5);
  return {
    id: stableId("z", kind, start.toFixed(3), source),
    kind,
    start,
    duration: p.duration === 0 ? 0 : Math.max(0.3, p.duration * sm),
    fromScale: p.direction === "in" ? 1 : big,
    toScale: p.direction === "in" ? big : 1,
    anchorX: anchor.x,
    anchorY: anchor.y,
    panX: (p.panX ?? 0) * intensity,
    panY: (p.panY ?? 0) * intensity,
    easing: p.easing,
    hold: opts.hold ?? p.hold,
    returnDuration: p.returnDuration === 0 ? 0 : Math.max(0.5, p.returnDuration * sm),
    returnEasing: p.returnEasing,
    intensity,
    source,
  };
};

/**
 * Continuité : chaque mouvement part de l'échelle RÉELLE à son début (calculée à partir des
 * mouvements précédents), au lieu d'une valeur fixe. Supprime les sauts quand deux zooms se
 * chevauchent et quand un zoom arrière démarre alors que l'image n'est pas zoomée.
 * - Zoom avant : de l'échelle courante vers max(courante, cible).
 * - Zoom arrière : de l'échelle courante vers 1. S'il n'y a rien à dézoomer, il est sans effet
 *   (et signalé), SAUF s'il commence sur une coupe : le saut vers le plan serré est alors masqué
 *   par le changement de plan (usage « révélation »).
 */
export const resolveZoomContinuity = (events: ZoomEvent[], cutTimes: number[], fps: number) => {
  const sorted = [...events].sort((a, b) => a.start - b.start);
  const resolved: ZoomEvent[] = [];
  const noops: ZoomEvent[] = [];
  for (const z of sorted) {
    const current = relativeScaleAt(z.start, resolved);
    const out = isOutKind(z.kind);
    const onCut = cutTimes.some((c) => Math.abs(c - z.start) <= 1 / fps + 1e-6);
    if (out) {
      if (current > 1.005) resolved.push({ ...z, fromScale: current, toScale: 1 });
      else if (onCut) resolved.push({ ...z, toScale: 1 }); // part du plan serré prévu, saut masqué par la coupe
      else noops.push(z);
    } else {
      resolved.push({ ...z, fromScale: current, toScale: Math.max(current, z.toScale) });
    }
  }
  return { events: resolved, noops };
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

/** Durée du fondu entre un mouvement en cours et le suivant (continuité de la VITESSE). */
const BLEND_SEC = 0.5;

/**
 * Événement actif à l'instant t : le dernier commencé (continuité résolue au préalable).
 * S'il commence pendant qu'un autre est encore en mouvement, les deux trajectoires sont fondues
 * sur BLEND_SEC (0,5 s : un demi-tour de zoom reste doux) avec un poids « smooth » : position ET
 * vitesse restent continues.
 */
const activeAt = (t: number, events: ZoomEvent[]): { scale: number; panX: number; panY: number } | null => {
  for (let i = events.length - 1; i >= 0; i--) {
    const z = events[i];
    if (z.start > t) continue;
    const cur = evalEvent(z, t);
    const u = t - z.start;
    // Fondu seulement si un mouvement précédent était actif au début de celui-ci. S'il se termine
    // pendant le fondu, il vaut l'état de repos (échelle 1) : il ne « disparaît » pas d'un coup.
    if (i > 0 && cur && u < BLEND_SEC && activeAt(z.start, events.slice(0, i))) {
      const prev = activeAt(t, events.slice(0, i)) ?? { scale: 1, panX: 0, panY: 0 };
      {
        const w = ease("smooth", u / BLEND_SEC);
        return { scale: lerp(prev.scale, cur.scale, w), panX: lerp(prev.panX, cur.panX, w), panY: lerp(prev.panY, cur.panY, w) };
      }
    }
    return cur;
  }
  return null;
};

/** Échelle relative (hors cadrage de base) à l'instant t. */
export const relativeScaleAt = (t: number, events: ZoomEvent[]) => activeAt(t, events)?.scale ?? 1;

/**
 * Zoom de la caméra virtuelle à l'instant t (montage). Fonction pure : ne dépend que de t et
 * des événements (déjà passés par resolveZoomContinuity), jamais de l'image précédente.
 * Le cadrage (position) est calculé séparément par computeFraming, autour du visage.
 */
export const cameraAt = (t: number, events: ZoomEvent[], baseScale: number, opts: { maxScale: number }): CameraState => {
  const rel = activeAt(t, events) ?? { scale: 1, panX: 0, panY: 0 };
  return { scale: clamp(baseScale * rel.scale, 1, opts.maxScale), panX: rel.panX, panY: rel.panY };
};

export type FramingInput = {
  /** Échelle demandée (zoom × cadrage de base × transition). */
  scale: number;
  maxScale: number;
  panX: number;
  panY: number;
  /** Décalage horizontal de transition (fraction de largeur). */
  shiftX: number;
  /** Visage en coordonnées du calque vidéo (0..1). */
  face: { x: number; y: number; h: number; known: boolean };
  /** Où placer le visage à l'écran quand on zoome (0..1). */
  target: { x: number; y: number };
  /** 0 = le visage reste où il est, 1 = il rejoint la cible quand le zoom est installé. */
  recenter: number;
};

/**
 * Cadrage final (transform-origin en haut à gauche) : écran = s × point + t, en fractions du cadre.
 * - Le zoom est centré sur le visage : à échelle 1 rien ne bouge ; plus on zoome, plus le visage
 *   glisse vers la cible (recentrage proportionnel au zoom → pas de saut de centre).
 * - L'échelle est plafonnée pour que front et menton restent visibles (visage connu).
 * - Le front et le menton sont gardés dans le cadre si possible.
 * - Enfin, le déplacement est borné pour que l'image couvre toujours tout le cadre : jamais de
 *   bande noire, quelles que soient les entrées.
 * Toutes les opérations sont continues : des entrées qui varient doucement donnent un cadrage doux.
 */
export const computeFraming = (f: FramingInput) => {
  let s = clamp(f.scale, 1, Math.max(1, f.maxScale));
  // Visage (front → menton) ≈ 1,5 × la hauteur détectée ; il doit tenir dans 80 % du cadre.
  if (f.face.known && f.face.h > 0) s = Math.min(s, Math.max(1, 0.8 / (f.face.h * 1.5)));
  const k = clamp((s - 1) / 0.12) * clamp(f.recenter);
  const sx = f.face.x + (f.target.x - f.face.x) * k;
  const sy = f.face.y + (f.target.y - f.face.y) * k;
  let tx = sx - s * f.face.x + f.panX + f.shiftX;
  let ty = sy - s * f.face.y + f.panY;
  if (f.face.known) {
    const top = s * (f.face.y - 0.75 * f.face.h) + ty;
    if (top < 0.03) ty += 0.03 - top;
    const bottom = s * (f.face.y + 0.75 * f.face.h) + ty;
    if (bottom > 0.97) ty -= bottom - 0.97;
  }
  // Couverture du cadre : 1 − s ≤ t ≤ 0 sur chaque axe.
  tx = clamp(tx, 1 - s, 0);
  ty = clamp(ty, 1 - s, 0);
  return { scale: s, tx, ty };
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
export const cutTransitionAt = (t: number, transitions: { time: number; kind: "zoom" | "glissement" }[], intensity: number) => {
  for (const tr of transitions) {
    const u = (t - tr.time) / CUT_TRANSITION_HALF_SEC; // -1 .. 1 autour de la coupe
    if (u < -1 || u > 1) continue;
    const bump = 1 - Math.abs(u); // 0 → 1 (coupe) → 0
    const k = ease("easeOut", bump);
    if (tr.kind === "zoom") return { scaleMul: 1 + 0.12 * intensity * k, shiftX: 0, blurPx: 6 * intensity * k };
    // Avant la coupe l'image part vers la gauche, après elle arrive depuis la droite.
    // Le décalage est ensuite borné par computeFraming : jamais de bande noire.
    const dir = u < 0 ? -1 : 1;
    return { scaleMul: 1 + 0.14 * k, shiftX: -dir * 0.06 * intensity * k, blurPx: 14 * intensity * k };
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
/** Maintien maximal d'un zoom sur mot-clé (une très longue phrase ne reste pas serrée indéfiniment). */
export const MAX_KEYWORD_HOLD_SEC = 6;

export const buildZoomEvents = (pages: CaptionPage[], totalSec: number, s: ZoomSettings, cutTimes: number[] = []): ZoomEvent[] => {
  const anchor = { x: s.anchorX, y: s.anchorY };
  const manual = s.manual.map((z) => ({ ...z, source: "manuel" as const }));
  if (!s.enabled) return [];
  const events: ZoomEvent[] = [...manual];
  const busy = (from: number, to: number, gap: number) => events.some((z) => from <= zoomEnd(z) + gap && to >= z.start - gap);
  const opts = { smoothness: s.smoothness };

  // Phrases du discours (ponctuation, pauses, majuscules : Whisper rend souvent un bloc sans ponctuation).
  const sentences = splitSentences(pages.flatMap((p) => p.words));
  /** Fin du maintien d'un zoom qui démarre à `from` : fin de SA phrase, ou coupe qui arrive avant. */
  const holdUntil = (from: number) => {
    const end = sentenceEndAt(sentences, from) ?? from;
    const cut = cutTimes.find((c) => c > from + 0.05 && c < end);
    return cut ?? end;
  };

  if (s.onKeywords) {
    for (const p of pages) {
      const w = p.words.find((x) => x.emphasis);
      if (!w) continue;
      // Synchronisation : l'entrée du zoom se TERMINE sur le mot-clé (le mouvement l'annonce), puis le cadrage
      // serré tient jusqu'à la fin de la PHRASE (ou de la coupe qui arrive avant) : jamais de retour au milieu
      // d'une phrase parce qu'une page de sous-titres se termine (défaut mesuré le 23/10 sur VIDEO 16).
      const probe = makeZoom(s.keywordZoom, 0, s.intensity, anchor, "auto-mot-cle", opts);
      const start = Math.max(0, w.start - probe.duration);
      const hold = isOutKind(s.keywordZoom) ? 0 : clamp(holdUntil(w.start) - w.start, 0.4, MAX_KEYWORD_HOLD_SEC);
      const z = makeZoom(s.keywordZoom, start, s.intensity, anchor, "auto-mot-cle", { ...opts, hold });
      if (!busy(z.start, zoomEnd(z), s.minGapSec)) events.push(z);
    }
  }
  if (s.onSentences) {
    for (const sent of sentences) {
      const start = sent.start;
      const probe = makeZoom(s.sentenceZoom, start, s.intensity, anchor, "auto-phrase", opts);
      // Le retour se termine avec la phrase (jamais de zoom qui déborde sur la phrase suivante).
      const hold = isOutKind(s.sentenceZoom) ? 0 : Math.max(0, holdUntil(start) - start - probe.duration - probe.returnDuration);
      const z = makeZoom(s.sentenceZoom, start, s.intensity, anchor, "auto-phrase", { ...opts, hold });
      if (!busy(z.start, zoomEnd(z), s.minGapSec)) events.push(z);
    }
  }
  if (s.rhythm && s.rhythmEverySec > 0) {
    for (let t = s.rhythmEverySec; t < totalSec - 1; t += s.rhythmEverySec) {
      const z = makeZoom("microRythme", t, s.intensity, anchor, "auto-rythme", opts);
      if (!busy(z.start, zoomEnd(z), s.minGapSec / 2)) events.push(z);
    }
  }
  return events.filter((z) => z.start < totalSec).sort((a, b) => a.start - b.start);
};
