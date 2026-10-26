// Vérifie dans un MP4 exporté que chaque SFX du plan est réellement présent, à l'heure, et à quel niveau par rapport
// à la voix — sans écoute : corrélation croisée normalisée entre le fichier SFX et l'audio exporté autour de l'instant
// prévu. Mesure objective de présence et de synchronisation ; ne remplace PAS l'écoute (timbre, goût, gêne).
//   node --no-warnings scripts/studio-sfx-verif.ts <id-projet> "<chemin du MP4>" [--plan <plan.json>]
// Sans --plan, le plan est recalculé avec les réglages ACTUELS : lancer juste après l'export. Chaque export enregistre
// désormais son plan (<MP4>.plan.json) : c'est lui qui est lu en priorité s'il existe.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 8000;

/** Décode un fichier audio en échantillons mono 8 kHz (Float32), via FFmpeg. */
export const decodeMono = (file: string, startSec = 0, durSec?: number): Float32Array => {
  const args = ["-v", "error", ...(startSec > 0 ? ["-ss", String(startSec)] : []), "-i", file, ...(durSec ? ["-t", String(durSec)] : []), "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"];
  const buf = execFileSync("ffmpeg", args, { maxBuffer: 1 << 28 });
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
};

/**
 * Meilleure correspondance de `tpl` dans `sig` pour des décalages 0..sig.length-tpl.length :
 * corrélation normalisée (−1..1), décalage (échantillons) et gain moindres carrés du gabarit à ce décalage.
 */
export const bestMatch = (sig: Float32Array, tpl: Float32Array) => {
  let tt = 0;
  for (const v of tpl) tt += v * v;
  let best = { corr: -1, lag: 0, gain: 0 };
  if (tt === 0 || sig.length < tpl.length) return best;
  for (let lag = 0; lag + tpl.length <= sig.length; lag++) {
    let xy = 0;
    let yy = 0;
    for (let n = 0; n < tpl.length; n++) {
      const y = sig[lag + n];
      xy += tpl[n] * y;
      yy += y * y;
    }
    const corr = yy > 0 ? xy / Math.sqrt(tt * yy) : 0;
    if (corr > best.corr) best = { corr, lag, gain: xy / tt };
  }
  return best;
};

const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
const rms = (a: Float32Array) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / Math.max(1, a.length));
const peak = (a: Float32Array) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id, mp4] = process.argv.slice(2);
  if (!id || !mp4) {
    console.error('Usage : node --no-warnings scripts/studio-sfx-verif.ts <id-projet> "<MP4>"');
    process.exit(2);
  }
  const root = path.resolve(import.meta.dirname, "..");
  process.env.DOTENDI_ROOT ??= root;
  const { planForProject } = await import("../src/server/pipeline.ts");
  const { loadProject, projectPaths } = await import("../src/server/projects.ts");
  const planArg = process.argv.indexOf("--plan");
  const planFile = planArg > 0 ? process.argv[planArg + 1] : existsSync(mp4 + ".plan.json") ? mp4 + ".plan.json" : null;
  const plan = planFile ? JSON.parse(readFileSync(planFile, "utf8")) : await planForProject(await loadProject(id));
  console.log(`Plan : ${planFile ?? "recalculé avec les réglages actuels"}`);
  const audio = decodeMono(mp4);
  console.log(`MP4 : ${mp4} — ${(audio.length / SR).toFixed(2)} s ; ${plan.sfx.length} SFX au plan`);
  console.log("| t (s) | Catégorie | Fichier | Détecté | Corrélation | Décalage (ms) | Crête SFX (dBFS) | Voix autour (dBFS RMS) | SFX − voix (dB) |\n|---|---|---|---|---|---|---|---|---|");
  const rows: { ok: boolean; offsetMs: number; rel: number }[] = [];
  // Position du transitoire de chaque fichier (catalogue des rôles) : le gabarit est pris AUTOUR de lui, sinon un
  // whoosh qui culmine à 1 s ou une montée qui culmine à 2,5 s seraient comparés à leur début presque silencieux.
  const rolesFile = path.join(root, "public", "assets", "sfx-roles.json");
  const hits = new Map<string, number>(existsSync(rolesFile) ? (JSON.parse(readFileSync(rolesFile, "utf8")) as { entries: { path: string; hitSec: number }[] }).entries.map((x) => [x.path, x.hitSec]) : []);
  for (const e of plan.sfx) {
    const file = e.media.kind === "project" ? path.join(projectPaths(id).dir, ...e.media.path.split("/")) : path.join(root, "public", ...e.media.path.split("/"));
    if (e.category === "ambiance") {
      console.log(`| ${e.time.toFixed(2)} | ambiance | ${path.basename(e.media.path)} | non mesurable | — | — | — | — | nappe continue très basse : à écouter |`);
      continue;
    }
    // Gabarit : 0,5 s à partir de 0,1 s avant le transitoire, cherché à ± 0,15 s de sa place prévue dans l'export.
    const tStart = Math.max(0, (hits.get(e.media.path) ?? 0) - 0.1);
    // Sons brefs (pop, clic) : fenêtre de 0,15 s, sinon la voix qui remplit le reste de la fenêtre masque le clic.
    const tplDur = Math.max(0.1, Math.min(e.category === "pop" || e.category === "click" ? 0.15 : 0.5, (e.durationSec ?? 4) - tStart));
    const tpl = decodeMono(file, tStart, tplDur);
    const expected = e.time + tStart;
    const from = Math.max(0, Math.round((expected - 0.15) * SR));
    const sig = audio.subarray(from, Math.min(audio.length, from + tpl.length + Math.round(0.3 * SR)));
    const m = bestMatch(sig, tpl);
    const offsetMs = Math.round(((from + m.lag) / SR - expected) * 1000);
    const sfxPeak = db(Math.abs(m.gain) * peak(tpl));
    const around = audio.subarray(Math.max(0, from - SR / 2), Math.min(audio.length, from + SR));
    const voice = db(rms(around));
    const ok = m.corr >= 0.3 && Math.abs(offsetMs) <= 40;
    rows.push({ ok, offsetMs, rel: sfxPeak - voice });
    console.log(`| ${e.time.toFixed(2)} | ${e.category} | ${path.basename(e.media.path)} | ${ok ? "oui" : "**non**"} | ${m.corr.toFixed(2)} | ${offsetMs} | ${sfxPeak.toFixed(1)} | ${voice.toFixed(1)} | ${(sfxPeak - voice).toFixed(1)} |`);
  }
  const found = rows.filter((r) => r.ok);
  const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : NaN);
  console.log(`\nDétectés : ${found.length}/${rows.length} ; écart médian ${med(found.map((r) => r.offsetMs))} ms ; SFX − voix médian ${med(found.map((r) => r.rel)).toFixed(1)} dB`);
  console.log("Repère (mesure, non écoute) : corrélation ≥ 0,3 = son nettement présent dans le mix ; < 0,15 = noyé ou absent.");
}
