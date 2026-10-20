// Bande-son générée en code (synthèse PCM pure, déterministe) : aucune piste téléchargée, aucune licence tierce.
// Remotion ne peut pas enregistrer un son joué en direct par Web Audio pendant le rendu : les échantillons sont donc
// calculés directement (mêmes principes : oscillateurs, enveloppes, filtres), puis passés en WAV `data:` à <Audio>,
// que l'export sait lire. Même code dans l'aperçu et dans le rendu : même son à l'échantillon près.

export type SynthScore = {
  bpm: number;
  durationSec: number;
  sampleRate: number;
  /** Instants (s) des changements de scène : impact grave + souffle. */
  impacts: number[];
  /** Montée (bruit filtré qui s'ouvre) : [début, fin] en secondes. */
  riser: [number, number] | null;
  /** Fondamentales de basse par mesure (Hz), répétées. */
  bassRoots: number[];
};

/** Bruit blanc déterministe (générateur congruentiel), jamais Math.random. */
const noise = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
};

export const synthesize = (score: SynthScore): Float32Array => {
  const { sampleRate: sr, bpm, durationSec } = score;
  const n = Math.round(durationSec * sr);
  const out = new Float32Array(n);
  const beat = 60 / bpm;
  const add = (start: number, len: number, f: (i: number, t: number) => number) => {
    const s0 = Math.round(start * sr);
    const s1 = Math.min(n, s0 + Math.round(len * sr));
    for (let s = Math.max(0, s0); s < s1; s++) out[s] += f(s - s0, (s - s0) / sr);
  };
  const beats = Math.floor(durationSec / beat + 1e-9);
  // Grosse caisse à chaque temps : sinus dont la hauteur chute de 150 à 45 Hz, enveloppe exponentielle.
  for (let b = 0; b < beats; b++) {
    let phase = 0;
    add(b * beat, 0.32, (_i, t) => {
      phase += (2 * Math.PI * (45 + 105 * Math.exp(-t * 28))) / sr;
      return Math.sin(phase) * Math.exp(-t * 9) * 0.9;
    });
  }
  // Charleston sur les contretemps : bruit passe-haut très court.
  const hn = noise(7);
  for (let b = 0; b < beats; b++) {
    let prev = 0;
    add(b * beat + beat / 2, 0.06, (_i, t) => {
      const x = hn();
      const hp = x - prev;
      prev = x;
      return hp * Math.exp(-t * 70) * 0.16;
    });
  }
  // Basse : dent de scie filtrée (passe-bas à un pôle), une note par temps, atténuée sous la grosse caisse (sidechain).
  const bar = beat * 4;
  for (let b = 0; b < beats; b++) {
    const root = score.bassRoots[Math.floor((b * beat) / bar) % score.bassRoots.length];
    let lp = 0;
    add(b * beat, beat, (_i, t) => {
      const saw = 2 * ((t * root) % 1) - 1;
      lp += 0.08 * (saw - lp);
      const duck = 1 - Math.exp(-t * 14);
      return lp * duck * Math.exp(-t * 2.2) * 0.42;
    });
  }
  // Montée vers la dernière mesure : bruit dont le filtre s'ouvre et le volume grandit.
  if (score.riser) {
    const [a, b] = score.riser;
    const rn = noise(11);
    let lp = 0;
    add(a, b - a, (_i, t) => {
      const k = t / (b - a);
      lp += (0.01 + 0.25 * k * k) * (rn() - lp);
      return lp * k * k * 0.5;
    });
  }
  // Impacts aux changements de scène : coup grave + souffle bref.
  const inn = noise(23);
  for (const at of score.impacts) {
    let phase = 0;
    add(at, 0.7, (_i, t) => {
      phase += (2 * Math.PI * (38 + 60 * Math.exp(-t * 18))) / sr;
      return Math.sin(phase) * Math.exp(-t * 5) * 0.55 + inn() * Math.exp(-t * 22) * 0.18;
    });
  }
  // Saturation douce puis crête ramenée à −1 dBFS.
  let peak = 0;
  for (let s = 0; s < n; s++) {
    out[s] = Math.tanh(out[s] * 1.1);
    peak = Math.max(peak, Math.abs(out[s]));
  }
  const gain = peak > 0 ? 10 ** (-1 / 20) / peak : 1;
  for (let s = 0; s < n; s++) out[s] *= gain;
  return out;
};

/** WAV PCM 16 bits mono. */
export const encodeWav = (samples: Float32Array, sampleRate: number): Uint8Array => {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return bytes;
};

/** data:audio/wav;base64,… (navigateur ou Node). */
export const wavDataUrl = (wav: Uint8Array) => {
  let bin = "";
  for (let i = 0; i < wav.length; i += 0x8000) bin += String.fromCharCode(...wav.subarray(i, i + 0x8000));
  return `data:audio/wav;base64,${btoa(bin)}`;
};
