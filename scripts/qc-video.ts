// Contrôle qualité d'un MP4 exporté, sans l'écouter ni modifier quoi que ce soit.
//   node --no-warnings scripts/qc-video.ts "<chemin du MP4>" [--w 1080] [--h 1920] [--fps 30] [--duree <s>] [--lufs -14]
// Sans --duree, la durée mesurée du fichier sert de référence (la durée n'est alors pas contrôlée).
// Code de sortie : 0 = aucune erreur (les avertissements demandent un regard humain), 1 = au moins une erreur.
import { execFileSync } from "node:child_process";
import { qcVideo } from "../src/server/qc-video.ts";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && !/^-?[\d.]+$/.test(a));
const opt = (name: string, def?: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : def;
};
if (!file) {
  console.error('Usage : node --no-warnings scripts/qc-video.ts "<MP4>" [--w 1080] [--h 1920] [--fps 30] [--duree s] [--lufs n]');
  process.exit(2);
}
const measured = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
const report = await qcVideo(file, {
  width: opt("w", 1080)!,
  height: opt("h", 1920)!,
  fps: opt("fps", 30)!,
  durationSec: opt("duree", measured)!,
  targetLufs: opt("lufs"),
});
const m = report.metrics;
console.log(`MP4 : ${file}`);
console.log(`Cadence ${m.fps?.toFixed(2) ?? "?"} i/s · sonie ${m.loudness?.integratedLufs ?? "?"} LUFS · crête ${m.loudness?.truePeakDb ?? "?"} dBTP`);
for (const i of report.issues) console.log(`${i.level === "erreur" ? "ERREUR      " : "AVERTISSEMENT"} [${i.where}] ${i.message}`);
console.log(report.ok ? "Verdict : aucune erreur bloquante." : "Verdict : ERREUR(S) — ne pas livrer avant correction.");
console.log("Rappel : ce contrôle ne remplace pas le visionnage complet avec le son.");
process.exit(report.ok ? 0 : 1);
