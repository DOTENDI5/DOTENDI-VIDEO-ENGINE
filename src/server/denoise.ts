import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { DENOISE_FILTERS, type DenoiseNeed } from "../editor/denoise.ts";
import { UserError } from "./paths.ts";
import { runProcess } from "./proc.ts";
import { checkDiskSpace } from "./render.ts";
import { toolPaths } from "./tools.ts";

let filtersCache: string | null = null;

/** Vérifie que le FFmpeg installé contient bien les filtres utilisés (afftdn, highpass, lowpass). */
const checkFilters = async () => {
  if (!filtersCache) {
    const r = await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-filters"], { keepBytes: 500_000 });
    // Un échec de FFmpeg n'est pas mis en cache : on réessaiera à la prochaine demande.
    if (r.code !== 0 || !r.stdout) throw new UserError("FFmpeg n'a pas pu lister ses filtres : vérifiez son installation.");
    filtersCache = r.stdout;
  }
  const missing = ["afftdn", "highpass", "lowpass"].filter((f) => !new RegExp(`\\b${f}\\b`).test(filtersCache!));
  if (missing.length) throw new UserError(`Réduction de bruit impossible : filtre(s) FFmpeg absent(s) (${missing.join(", ")}). Installez une version complète de FFmpeg.`);
};

/**
 * Crée la version débruitée de la vidéo principale dans `denoised/` : image copiée telle quelle
 * (aucune perte, rapide), piste audio filtrée. L'original n'est jamais modifié. Une seule version
 * est gardée par projet (les précédentes, créées ici, sont supprimées pour économiser le disque).
 * Renvoie le chemin relatif au projet, ou null si annulé.
 */
export const denoiseMedia = async (o: { projectDir: string; need: DenoiseNeed; signal: AbortSignal; onLog: (m: string) => Promise<void> }): Promise<string | null> => {
  await checkFilters();
  const input = path.join(o.projectDir, ...o.need.media.path.split("/"));
  if (!existsSync(input)) throw new UserError(`Vidéo introuvable pour la réduction de bruit : ${o.need.media.path}`);
  const outDir = path.join(o.projectDir, "denoised");
  await mkdir(outDir, { recursive: true });
  // La copie a la taille de la vidéo : on vérifie la place avant (2 Go de marge).
  await checkDiskSpace([outDir]);
  const name = `${o.need.mode}-${createHash("sha1").update(o.need.key).digest("hex").slice(0, 10)}.mp4`;
  const out = path.join(outDir, name);
  // Nom temporaire unique : deux traitements ne peuvent jamais écrire le même fichier.
  const tmp = `${out}.${randomBytes(4).toString("hex")}.tmp.mp4`;
  const filter = DENOISE_FILTERS[o.need.mode];
  const args = ["-hide_banner", "-y", "-i", input, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af", filter, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp];
  await o.onLog(`débruitage ${o.need.mode} : ffmpeg -af "${filter}" (image copiée sans réencodage)`);
  const r = await runProcess(toolPaths().ffmpeg, args, { signal: o.signal, keepBytes: 20_000 });
  if (r.cancelled) {
    await rm(tmp, { force: true });
    return null;
  }
  if (r.code !== 0 || !existsSync(tmp) || (await stat(tmp)).size === 0) {
    await rm(tmp, { force: true });
    throw new Error(`FFmpeg a échoué pendant la réduction de bruit : ${r.stderr.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  }
  await rename(tmp, out);
  // Une seule version gardée ; les restes temporaires d'un serveur arrêté en cours de route aussi.
  for (const f of await readdir(outDir)) if (f !== name && /^(moderee|forte)-[0-9a-f]{10}\.mp4(\.[0-9a-f]{8}\.tmp\.mp4|\.tmp\.mp4)?$/.test(f)) await rm(path.join(outDir, f), { force: true });
  return `denoised/${name}`;
};
