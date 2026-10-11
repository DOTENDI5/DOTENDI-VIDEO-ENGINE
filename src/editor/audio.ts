import { clamp } from "./math.ts";
import type { Interval, MusicSettings } from "./types.ts";

/**
 * Gain de fondu d'entrée/sortie (0..1) à l'instant t pour un élément de durée `total`.
 */
export const fadeGain = (t: number, total: number, fadeIn: number, fadeOut: number) => {
  let g = 1;
  if (fadeIn > 0) g = Math.min(g, clamp(t / fadeIn));
  if (fadeOut > 0) g = Math.min(g, clamp((total - t) / fadeOut));
  return clamp(g);
};

/**
 * Ducking : coefficient appliqué à la musique selon la présence RÉELLE de la voix
 * (intervalles issus de la détection de silence, convertis vers le montage).
 * La musique commence à baisser `attack` secondes avant la voix et remonte en `release`
 * secondes après. Fonction pure de t : identique en aperçu et en rendu.
 */
export const duckGain = (t: number, voice: Interval[], level: number, attack: number, release: number) => {
  let g = 1;
  for (const v of voice) {
    if (t >= v.start && t <= v.end) return level;
    if (t < v.start && attack > 0 && v.start - t < attack) {
      g = Math.min(g, 1 - (1 - level) * (1 - (v.start - t) / attack));
    } else if (t > v.end && release > 0 && t - v.end < release) {
      g = Math.min(g, level + (1 - level) * ((t - v.end) / release));
    }
  }
  return g;
};

/** Fin de la musique dans le montage (durée choisie, sinon fin de la vidéo). */
export const musicEndSec = (totalSec: number, m: MusicSettings) => (m.durationSec > 0 ? Math.min(totalSec, m.durationSec) : totalSec);

/**
 * Volume final de la musique (0..1) à l'instant t du montage :
 * fondus (sur la durée choisie) × ducking sous la voix × baisse sur les moments forts.
 */
export const musicVolumeAt = (t: number, totalSec: number, m: MusicSettings, voice: Interval[], dips: Interval[] = []) => {
  if (!m.enabled) return 0;
  const end = musicEndSec(totalSec, m);
  if (t >= end) return 0;
  const fade = fadeGain(t, end, m.fadeInSec, m.fadeOutSec);
  const duck = m.ducking ? duckGain(t, voice, m.duckLevel, m.duckAttackSec, m.duckReleaseSec) : 1;
  const dip = m.dipOnPunchlines && dips.length ? duckGain(t, dips, m.dipLevel, 0.1, 0.35) : 1;
  return clamp(m.volume * fade * duck * dip);
};

/**
 * Micro-fondu de la voix aux coupes, en frames : 0 → plein volume en `frames` frames au début
 * et à la fin de chaque segment, pour éviter les clics. Le premier et le dernier segment ne
 * sont pas atténués côté bord de vidéo (le fondu global s'en charge).
 */
export const cutFadeGain = (frameInSegment: number, segmentFrames: number, frames: number, isFirst: boolean, isLast: boolean) => {
  if (frames <= 0) return 1;
  let g = 1;
  if (!isFirst) g = Math.min(g, clamp((frameInSegment + 1) / (frames + 1)));
  if (!isLast) g = Math.min(g, clamp((segmentFrames - frameInSegment) / (frames + 1)));
  return g;
};
