// Preuve qu'un élément sonore (ex. la musique) est présent dans un MP4 : on retire, au mieux, la version sans cet élément
// (même montage, même minutage) et on mesure ce qui reste. Gain d'alignement par moindres carrés (les deux fichiers ont
// été normalisés séparément). Résidu proche du bruit d'encodage = rien de plus ; résidu élevé = élément présent.
// Usage : node --no-warnings scripts/residu-audio.ts "<avec.mp4>" "<sans.mp4>"
import { spawn } from "node:child_process";
import { toolPaths } from "../src/server/tools.ts";

export const decoder = (f: string, dureeSec?: number) =>
  new Promise<Float32Array>((resolve, reject) => {
    const c = spawn(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-i", f, ...(dureeSec ? ["-t", String(dureeSec)] : []), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], { windowsHide: true });
    const m: Uint8Array[] = [];
    c.stdout.on("data", (d: Uint8Array) => m.push(d));
    c.on("error", reject);
    c.on("close", (code) => (code === 0 ? resolve(new Float32Array(new Uint8Array(Buffer.concat(m)).buffer)) : reject(new Error(`décodage impossible : ${f}`))));
  });

export const residu = (a: Float32Array, b: Float32Array) => {
  const n = Math.min(a.length, b.length);
  let ab = 0;
  let bb = 0;
  let aa = 0;
  for (let i = 0; i < n; i++) {
    ab += a[i] * b[i];
    bb += b[i] * b[i];
    aa += a[i] * a[i];
  }
  const g = bb ? ab / bb : 0;
  let r = 0;
  for (let i = 0; i < n; i++) r += (a[i] - g * b[i]) ** 2;
  return { gain: g, residuDb: 10 * Math.log10(r / aa), correlation: ab / Math.sqrt(aa * bb) };
};

/** Corrélation moyenne, par fenêtres d'1 s (le ducking fait varier le niveau), entre le résidu et un morceau source. */
export const correlationAvecSource = (avec: Float32Array, sans: Float32Array, source: Float32Array) => {
  const n = Math.min(avec.length, sans.length);
  const g = residu(avec, sans).gain;
  const w = 16000;
  const vals: number[] = [];
  for (let s = 0; s + w <= Math.min(n, source.length); s += w) {
    let xy = 0;
    let xx = 0;
    let yy = 0;
    for (let i = s; i < s + w; i++) {
      const x = avec[i] - g * sans[i];
      xy += x * source[i];
      xx += x * x;
      yy += source[i] * source[i];
    }
    if (xx > 0 && yy > 0) vals.push(xy / Math.sqrt(xx * yy));
  }
  return vals.length ? vals.reduce((t, v) => t + v, 0) / vals.length : 0;
};

if (process.argv[1]?.endsWith("residu-audio.ts")) {
  const [avec, sans] = process.argv.slice(2);
  console.log(JSON.stringify(residu(await decoder(avec), await decoder(sans))));
}
