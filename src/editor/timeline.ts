import type { Interval, Timeline, TimelineSegment } from "./types.ts";

/**
 * Construit la chronologie du montage à partir des segments conservés.
 * Les bornes en frames sont calculées à partir de la durée CUMULÉE arrondie, et non segment par
 * segment : les arrondis ne s'accumulent pas, l'image et le son restent synchronisés.
 */
export const buildTimeline = (kept: Interval[], fps: number): Timeline => {
  const segments: TimelineSegment[] = [];
  let cumulative = 0;
  for (const k of kept) {
    const length = k.end - k.start;
    if (length <= 0) continue;
    const editStartFrame = Math.round(cumulative * fps);
    const editEndFrame = Math.round((cumulative + length) * fps);
    cumulative += length;
    if (editEndFrame <= editStartFrame) continue; // moins d'une frame : ignoré
    segments.push({
      index: segments.length,
      srcStart: k.start,
      srcEnd: k.end,
      srcStartFrame: Math.round(k.start * fps),
      editStartFrame,
      editEndFrame,
    });
  }
  const totalFrames = segments.length ? segments[segments.length - 1].editEndFrame : 0;
  return { fps, segments, totalFrames };
};

/** Segment qui contient l'instant source t (bornes : début inclus, fin exclue sauf dernier). */
const findSegment = (tl: Timeline, t: number): TimelineSegment | null => {
  const segs = tl.segments;
  let lo = 0;
  let hi = segs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = segs[mid];
    if (t < s.srcStart) hi = mid - 1;
    else if (t >= s.srcEnd && !(mid === segs.length - 1 && t === s.srcEnd)) lo = mid + 1;
    else return s;
  }
  return null;
};

/** Instant de la source → instant du montage (secondes). null si l'instant a été coupé. */
export const srcToEdit = (tl: Timeline, t: number): number | null => {
  const s = findSegment(tl, t);
  if (!s) return null;
  const frame = s.editStartFrame + (t - s.srcStart) * tl.fps;
  return Math.min(frame, s.editEndFrame) / tl.fps;
};

/**
 * Premier instant CONSERVÉ de l'intervalle source [t, until] → instant du montage ; null si tout l'intervalle est coupé.
 * Les horodatages de Whisper sont approximatifs : le début d'un mot ou d'une phrase peut tomber dans la marge d'un
 * silence coupé alors que le mot est bien gardé. srcToEdit(début) déclarait alors toute la phrase « coupée ».
 */
export const srcToEditForward = (tl: Timeline, t: number, until: number): number | null => {
  const direct = srcToEdit(tl, t);
  if (direct !== null) return direct;
  const next = tl.segments.find((s) => s.srcStart > t);
  return next && next.srcStart < until ? next.editStartFrame / tl.fps : null;
};

/** Instant du montage → instant de la source. */
export const editToSrc = (tl: Timeline, t: number): number | null => {
  // Arrondi à 1e-6 image : (8979 / 30) * 30 vaut 8978,9999…, ce qui faisait tomber un instant
  // situé exactement sur une coupe dans le segment PRÉCÉDENT (0,5 s de source plus tôt).
  const frame = Math.round(t * tl.fps * 1e6) / 1e6;
  for (const s of tl.segments) {
    if (frame >= s.editStartFrame && frame < s.editEndFrame) return s.srcStart + (frame - s.editStartFrame) / tl.fps;
  }
  const last = tl.segments[tl.segments.length - 1];
  if (last && frame === last.editEndFrame) return last.srcEnd;
  return null;
};

/**
 * Convertit un intervalle source (un mot, un B-roll…) vers le montage.
 * Si l'intervalle chevauche une coupe, on garde la partie conservée : début = premier instant
 * conservé, fin = dernier instant conservé. Renvoie null s'il a été entièrement coupé.
 */
export const mapInterval = (tl: Timeline, start: number, end: number): Interval | null => {
  if (end <= start) {
    // Intervalle ponctuel (mot de durée nulle) : converti comme un instant.
    const e = srcToEdit(tl, start);
    return e === null ? null : { start: e, end: e };
  }
  let first: number | null = null;
  let last: number | null = null;
  for (const s of tl.segments) {
    const a = Math.max(start, s.srcStart);
    const b = Math.min(end, s.srcEnd);
    if (b <= a) continue;
    const ea = (s.editStartFrame + (a - s.srcStart) * tl.fps) / tl.fps;
    const eb = Math.min(s.editStartFrame + (b - s.srcStart) * tl.fps, s.editEndFrame) / tl.fps;
    if (first === null) first = ea;
    last = eb;
  }
  if (first === null || last === null || last <= first) return null;
  return { start: first, end: last };
};

/** Convertit une liste d'intervalles source (ex. présence de voix) vers le montage, en fusionnant. */
export const mapIntervals = (tl: Timeline, intervals: Interval[]): Interval[] => {
  const out: Interval[] = [];
  for (const iv of intervals) {
    for (const s of tl.segments) {
      const a = Math.max(iv.start, s.srcStart);
      const b = Math.min(iv.end, s.srcEnd);
      if (b <= a) continue;
      const ea = (s.editStartFrame + (a - s.srcStart) * tl.fps) / tl.fps;
      const eb = Math.min(s.editStartFrame + (b - s.srcStart) * tl.fps, s.editEndFrame) / tl.fps;
      const prev = out[out.length - 1];
      if (prev && ea <= prev.end + 1e-6) prev.end = Math.max(prev.end, eb);
      else out.push({ start: ea, end: eb });
    }
  }
  return out.sort((x, y) => x.start - y.start);
};
