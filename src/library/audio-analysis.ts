import type { AudioAnalysis } from "./types.ts";

const db = (x: number) => (x > 1e-9 ? 20 * Math.log10(x) : -180);

/**
 * Mesures sur un signal mono (valeurs -1..1). Fonction pure, testable sans FFmpeg.
 * L'enveloppe est calculée par fenêtres de 20 ms ; la pente est une régression linéaire
 * de l'enveloppe en dB sur la partie active du son.
 */
export const analyzePcm = (samples: Float32Array, sampleRate: number): Omit<AudioAnalysis, "integratedLufs"> => {
  const n = samples.length;
  const analyzedSec = n / sampleRate;
  if (n === 0) {
    return { analyzedSec: 0, peakDb: -180, rmsDb: -180, attackSec: 0, peakPosition: 0, slopeDbPerSec: 0, crestDb: 0, zeroCrossingRate: 0, sustain: 0, periodicity: 0 };
  }
  let peak = 0;
  let sumSq = 0;
  let crossings = 0;
  for (let i = 0; i < n; i++) {
    const v = samples[i];
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sumSq += v * v;
    if (i > 0 && (samples[i - 1] < 0) !== (v < 0)) crossings++;
  }
  const rms = Math.sqrt(sumSq / n);

  const win = Math.max(1, Math.round(sampleRate * 0.02));
  const env: number[] = [];
  for (let i = 0; i < n; i += win) {
    let s = 0;
    const end = Math.min(n, i + win);
    for (let j = i; j < end; j++) s += samples[j] * samples[j];
    env.push(Math.sqrt(s / (end - i)));
  }
  let maxEnv = 0;
  let maxIdx = 0;
  env.forEach((e, i) => {
    if (e > maxEnv) {
      maxEnv = e;
      maxIdx = i;
    }
  });
  const attackIdx = env.findIndex((e) => e >= 0.9 * maxEnv);
  const floor = maxEnv * Math.pow(10, -30 / 20);
  const active = env.map((e, i) => ({ e, i })).filter((x) => x.e > floor);
  const sustain = env.length ? active.length / env.length : 0;

  // Régression linéaire de l'enveloppe (dB) sur les fenêtres actives.
  let slope = 0;
  if (active.length >= 3) {
    const xs = active.map((a) => (a.i * win) / sampleRate);
    const ys = active.map((a) => db(a.e));
    const mx = xs.reduce((p, c) => p + c, 0) / xs.length;
    const my = ys.reduce((p, c) => p + c, 0) / ys.length;
    let num = 0;
    let den = 0;
    for (let i = 0; i < xs.length; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      den += (xs[i] - mx) ** 2;
    }
    slope = den > 0 ? num / den : 0;
  }
  // Périodicité : autocorrélation normalisée maximale sur la fenêtre la plus forte (2048 échantillons).
  // Un son tonal se répète (valeur proche de 1), un bruit non (proche de 0).
  let periodicity = 0;
  {
    const len = Math.min(2048, n);
    const center = Math.min(n - len, Math.max(0, maxIdx * win - len / 2));
    const seg = samples.subarray(center, center + len);
    let energy = 0;
    for (let i = 0; i < len; i++) energy += seg[i] * seg[i];
    if (energy > 1e-9) {
      const minLag = Math.max(2, Math.round(sampleRate / 4000)); // fréquences ≤ 4 kHz
      const maxLag = Math.min(len >> 1, Math.round(sampleRate / 40)); // fréquences ≥ 40 Hz
      for (let lag = minLag; lag <= maxLag; lag++) {
        let s = 0;
        let e1 = 0;
        let e2 = 0;
        for (let i = 0; i + lag < len; i++) {
          s += seg[i] * seg[i + lag];
          e1 += seg[i] * seg[i];
          e2 += seg[i + lag] * seg[i + lag];
        }
        const r = s / Math.sqrt(e1 * e2 || 1);
        if (r > periodicity) periodicity = r;
      }
    }
  }
  const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
  return {
    periodicity: round(Math.max(0, periodicity), 2),
    analyzedSec: round(analyzedSec, 3),
    peakDb: round(db(peak), 1),
    rmsDb: round(db(rms), 1),
    attackSec: round(((attackIdx < 0 ? 0 : attackIdx) * win) / sampleRate, 3),
    peakPosition: round(env.length > 1 ? maxIdx / (env.length - 1) : 0, 2),
    slopeDbPerSec: round(slope, 1),
    crestDb: round(db(peak) - db(rms), 1),
    zeroCrossingRate: round(crossings / n, 3),
    sustain: round(sustain, 2),
  };
};

/** Convertit un tampon PCM 16 bits signé little-endian (sortie FFmpeg s16le) en Float32. */
export const s16leToFloat = (buf: Uint8Array): Float32Array => {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const out = new Float32Array(Math.floor(buf.byteLength / 2));
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 32768;
  return out;
};
