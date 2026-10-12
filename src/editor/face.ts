// Suivi du visage : stabilisation dans le temps et gestion des pertes.
// Ce module ne DÉTECTE rien : il reçoit des positions (repères saisis à la main dans l'éditeur, ou
// résultats d'un détecteur externe) et produit une trajectoire lissée, déterministe et bornée.
import { clamp, ease, lerp } from "./math.ts";

/** Position d'un visage dans la vidéo SOURCE (coordonnées normalisées 0..1, centre du visage). */
export type FaceSample = {
  t: number; // secondes, chronologie source
  x: number;
  y: number;
  /** Hauteur du visage (menton → haut du front) en fraction de la hauteur de l'image. */
  h: number;
  /** 0..1 ; un repère manuel vaut 1. */
  confidence: number;
};

/** Instant où le détecteur n'a pas trouvé de visage (le visage est « perdu »). */
export type FaceLost = { t: number; lost: true };

export type FaceTrackInput = {
  source: "manuel" | "auto";
  detector: string | null;
  samples: (FaceSample | FaceLost)[];
};

/** Trajectoire lissée échantillonnée régulièrement (chronologie source). */
export type FaceTrack = {
  rate: number; // échantillons par seconde
  start: number;
  points: { x: number; y: number; h: number; known: boolean }[];
  source: FaceTrackInput["source"];
};

export type FaceTrackOptions = {
  /** Cadrage utilisé quand aucun visage n'est connu. */
  fallback: { x: number; y: number; h: number };
  /** Durée pendant laquelle on garde la dernière position quand le visage est perdu. */
  holdLostSec: number;
  /** Durée du retour progressif vers le cadrage par défaut après une perte prolongée. */
  releaseSec: number;
  /** Écart-type du lissage (s) : plus grand = plus stable, mais suit moins vite. */
  smoothSec: number;
  /** Seuil de confiance en dessous duquel une détection est ignorée. */
  minConfidence: number;
};

export const DEFAULT_FACE_OPTIONS: FaceTrackOptions = {
  fallback: { x: 0.5, y: 0.38, h: 0.22 },
  holdLostSec: 1,
  releaseSec: 0.8,
  smoothSec: 0.25,
  minConfidence: 0.5,
};

const isSample = (s: FaceSample | FaceLost): s is FaceSample => !("lost" in s);

/**
 * Position brute à l'instant t (avant lissage) :
 * - entre deux détections proches : interpolation linéaire ;
 * - visage perdu : maintien de la dernière position pendant holdLostSec, puis retour progressif
 *   (courbe douce) vers le cadrage par défaut ; à la réapparition, le lissage évite le saut.
 */
const rawAt = (t: number, dets: FaceSample[], lost: number[], o: FaceTrackOptions) => {
  const fb = o.fallback;
  if (dets.length === 0) return { ...fb, known: false };
  let i = dets.findIndex((d) => d.t > t);
  if (i === -1) i = dets.length;
  const prev = dets[i - 1];
  const next = dets[i];
  // Une perte signalée entre prev et next interrompt l'interpolation.
  const lostBetween = prev && next ? lost.some((l) => l > prev.t && l < next.t) : false;
  if (prev && next && !lostBetween && next.t - prev.t <= o.holdLostSec * 2) {
    const k = (t - prev.t) / (next.t - prev.t || 1);
    return { x: lerp(prev.x, next.x, k), y: lerp(prev.y, next.y, k), h: lerp(prev.h, next.h, k), known: true };
  }
  if (!prev) {
    // Avant la première détection : on part du cadrage par défaut vers le visage.
    const k = ease("easeInOut", clamp(1 - (next.t - t) / o.releaseSec));
    return { x: lerp(fb.x, next.x, k), y: lerp(fb.y, next.y, k), h: lerp(fb.h, next.h, k), known: k >= 1 };
  }
  const since = t - prev.t;
  if (since <= o.holdLostSec) return { x: prev.x, y: prev.y, h: prev.h, known: true };
  const k = ease("easeInOut", clamp((since - o.holdLostSec) / o.releaseSec));
  const toward = next && next.t - t < o.releaseSec ? next : null;
  const base = { x: lerp(prev.x, fb.x, k), y: lerp(prev.y, fb.y, k), h: lerp(prev.h, fb.h, k) };
  if (!toward) return { ...base, known: false };
  // Réapparition : on rejoint la nouvelle position en douceur.
  const r = ease("easeInOut", clamp(1 - (toward.t - t) / o.releaseSec));
  return { x: lerp(base.x, toward.x, r), y: lerp(base.y, toward.y, r), h: lerp(base.h, toward.h, r), known: false };
};

/**
 * Construit la trajectoire lissée (filtre gaussien centré, déterministe : chaque point ne dépend
 * que des données, jamais de l'ordre de rendu des images).
 */
export const buildFaceTrack = (input: FaceTrackInput | null, durationSec: number, o: FaceTrackOptions = DEFAULT_FACE_OPTIONS, rate = 15): FaceTrack | null => {
  if (!input) return null;
  const dets = input.samples
    .filter(isSample)
    .filter((s) => s.confidence >= o.minConfidence && [s.x, s.y, s.h].every(Number.isFinite))
    .map((s) => ({ ...s, x: clamp(s.x), y: clamp(s.y), h: clamp(s.h, 0.02, 1) }))
    .sort((a, b) => a.t - b.t);
  if (dets.length === 0) return null;
  const lost = input.samples.filter((s): s is FaceLost => !isSample(s)).map((s) => s.t);
  const n = Math.max(2, Math.ceil(durationSec * rate) + 1);
  const raw = Array.from({ length: n }, (_, i) => rawAt(i / rate, dets, lost, o));
  const sigma = Math.max(0, o.smoothSec * rate);
  const radius = Math.ceil(sigma * 3);
  const weights = Array.from({ length: radius * 2 + 1 }, (_, k) => (sigma > 0 ? Math.exp(-((k - radius) ** 2) / (2 * sigma * sigma)) : k === radius ? 1 : 0));
  const points = raw.map((_, i) => {
    let wx = 0;
    let x = 0;
    let y = 0;
    let h = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = Math.min(n - 1, Math.max(0, i + k));
      const w = weights[k + radius];
      wx += w;
      x += raw[j].x * w;
      y += raw[j].y * w;
      h += raw[j].h * w;
    }
    return { x: x / wx, y: y / wx, h: h / wx, known: raw[i].known };
  });
  return { rate, start: 0, points, source: input.source };
};

/** Position lissée du visage à l'instant source t (interpolation entre échantillons). */
export const faceAt = (track: FaceTrack | null, t: number, fallback = DEFAULT_FACE_OPTIONS.fallback) => {
  if (!track || track.points.length === 0) return { ...fallback, known: false };
  const f = clamp((t - track.start) * track.rate, 0, track.points.length - 1);
  const i = Math.floor(f);
  const a = track.points[i];
  const b = track.points[Math.min(track.points.length - 1, i + 1)];
  const k = f - i;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), h: lerp(a.h, b.h, k), known: a.known && b.known };
};

/**
 * Conversion des coordonnées SOURCE vers celles du calque vidéo (qui remplit la sortie en mode
 * « cover »). Utile quand le format de sortie diffère de la source (horizontal → vertical) :
 * position du recadrage = objectPosition (px, py en 0..1).
 */
export const coverMapping = (srcAspect: number, outAspect: number, px: number, py: number) => {
  // Fraction visible de la source sur chaque axe.
  const vw = srcAspect > outAspect ? outAspect / srcAspect : 1;
  const vh = srcAspect > outAspect ? 1 : srcAspect / outAspect;
  const left = px * (1 - vw);
  const top = py * (1 - vh);
  return {
    toLayer: (x: number, y: number, h: number) => ({ x: (x - left) / vw, y: (y - top) / vh, h: h / vh }),
    toSource: (x: number, y: number) => ({ x: left + x * vw, y: top + y * vh }),
  };
};

/** Position du recadrage « cover » qui garde le visage dans la partie visible (format différent). */
export const coverPositionForFace = (srcAspect: number, outAspect: number, faceX: number, faceY: number) => {
  const vw = srcAspect > outAspect ? outAspect / srcAspect : 1;
  const vh = srcAspect > outAspect ? 1 : srcAspect / outAspect;
  // Centre la fenêtre visible sur le visage, en restant dans l'image.
  const px = vw < 1 ? clamp((faceX - vw / 2) / (1 - vw)) : 0.5;
  const py = vh < 1 ? clamp((faceY - vh * 0.4) / (1 - vh)) : 0.5;
  return { px, py };
};
