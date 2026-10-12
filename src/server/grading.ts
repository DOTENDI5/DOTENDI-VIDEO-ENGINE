// Étalonnage par LUT 3D avec FFmpeg (lut3d), avec intensité réglable.
// Les LUTs sont définies sur des valeurs RVB « affichage » SDR : on convertit explicitement la vidéo
// Rec.709 (niveaux TV) en RVB plein, on applique et on mélange en RVB, puis on revient en Rec.709.
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { blendLut, cubeToText, parseCube } from "../editor/lut.ts";
import type { MediaInfo } from "../editor/types.ts";
import { UserError } from "./paths.ts";
import { runProcess } from "./proc.ts";
import { toolPaths } from "./tools.ts";

/**
 * Chaîne de filtres. `mode` :
 * - "rgb" : l'entrée est déjà en RVB 8 bits (tests, images) ;
 * - "yuv709" : vidéo Rec.709 niveaux TV → RVB plein → LUT → mélange → Rec.709 niveaux TV.
 * Intensité k : 0 = filtre neutre (image d'origine), 1 = LUT seule, entre les deux = mélange linéaire
 * original × (1 − k) + corrigé × k, calculé en RVB comme l'aperçu.
 */
export const lutFilterGraph = (lutFile: string, k: number, mode: "rgb" | "yuv709") => {
  const intensity = Math.min(1, Math.max(0, k));
  const toRgb = mode === "yuv709" ? "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=gbrp" : "format=gbrp";
  const back = mode === "yuv709" ? ",scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" : "";
  const lut = `lut3d=file=${lutFile}:interp=trilinear`;
  if (intensity === 0) return mode === "yuv709" ? "null" : "null";
  if (intensity === 1) return `${toRgb},${lut}${back}`;
  const a = (1 - intensity).toFixed(4);
  const b = intensity.toFixed(4);
  return `${toRgb},split=2[o][c];[c]${lut}[g];[o][g]blend=all_expr='A*${a}+B*${b}'${back}`;
};

export type ColorCheck = { sdr: boolean; problems: string[]; notes: string[] };

/**
 * Le pipeline est SDR Rec.709 8 bits. Une source HDR (PQ / HLG) ou en Rec.2020 ne doit pas recevoir
 * une LUT créative SDR sans conversion de tons préalable (non implémentée) : on refuse plutôt que
 * de produire des couleurs fausses.
 */
export const checkColorForLut = (info: MediaInfo): ColorCheck => {
  const c = info.color;
  const problems: string[] = [];
  const notes: string[] = [];
  if (!c) {
    notes.push("Métadonnées colorimétriques non lues : la source est supposée SDR Rec.709.");
    return { sdr: true, problems, notes };
  }
  if (c.hdr) problems.push(`Source HDR (transfert ${c.transfer}) : le pipeline actuel est SDR Rec.709. Une LUT créative SDR donnerait des couleurs fausses sans conversion de tons (tone mapping), qui n'est pas implémentée.`);
  if (c.primaries && /bt2020/.test(c.primaries) && !c.hdr) problems.push("Source en primaires Rec.2020 : conversion de gamut vers Rec.709 nécessaire avant une LUT Rec.709 (non implémentée).");
  if (!c.space || c.space === "unknown") notes.push("Matrice de couleurs non indiquée dans la vidéo : Rec.709 supposée (standard HD).");
  else if (c.space !== "bt709") notes.push(`Matrice de couleurs « ${c.space} » : convertie explicitement depuis Rec.709 ; vérifiez le rendu.`);
  if (c.range === "pc") notes.push("Vidéo en niveaux pleins (pc) : traitée comme niveaux TV, contrôlez les noirs et les blancs.");
  if ((c.bitDepth ?? 8) > 8) notes.push(`Source ${c.bitDepth} bits : l'export est en 8 bits (yuv420p), la précision supplémentaire est perdue.`);
  return { sdr: problems.length === 0, problems, notes };
};

const sha = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 16);

/**
 * Produit (ou réutilise) une version étalonnée d'un média. L'original n'est jamais modifié.
 * Renvoie le chemin du fichier étalonné, ou null si l'intensité est nulle (on garde l'original).
 */
export const gradeMedia = async (o: {
  input: string;
  kind: "video" | "image";
  lutFile: string;
  intensity: number;
  info: MediaInfo | null;
  outDir: string;
  signal?: AbortSignal;
  onLog?: (m: string) => Promise<void>;
}): Promise<string | null> => {
  if (o.intensity <= 0) return null;
  if (!existsSync(o.lutFile)) throw new UserError(`LUT introuvable : ${path.basename(o.lutFile)}. Actualisez la bibliothèque ou choisissez une autre LUT.`);
  const lutText = await readFile(o.lutFile, "utf8");
  try {
    parseCube(lutText);
  } catch (err) {
    throw new UserError(`LUT invalide (${path.basename(o.lutFile)}) : ${(err as Error).message}`);
  }
  if (o.info) {
    const check = checkColorForLut(o.info);
    if (!check.sdr) throw new UserError(check.problems.join(" "));
  }
  const st = statSync(o.input);
  const key = sha([o.input, st.size, st.mtimeMs, sha(lutText), o.intensity.toFixed(4)].join("|"));
  await mkdir(o.outDir, { recursive: true });
  const ext = o.kind === "video" ? ".mp4" : ".png";
  const out = path.join(o.outDir, `etalonne-${key}${ext}`);
  if (existsSync(out)) return out;
  // Copie locale de la LUT sous un nom simple : aucun échappement de chemin dans le filtre FFmpeg.
  // LUT pré-mélangée à l'intensité choisie (mathématiquement identique au mélange, un seul passage),
  // copiée sous un nom simple : aucun échappement de chemin dans le filtre FFmpeg.
  const k = o.intensity;
  const lutName = `lut-${sha(lutText)}-${Math.round(k * 100)}.cube`;
  if (k >= 1) await copyFile(o.lutFile, path.join(o.outDir, lutName));
  else await writeFile(path.join(o.outDir, lutName), cubeToText(blendLut(parseCube(lutText), k)), "utf8");
  const tmp = `${out}.tmp${ext}`;
  const vf = lutFilterGraph(lutName, 1, o.kind === "video" ? "yuv709" : "rgb");
  const args =
    o.kind === "video"
      ? ["-hide_banner", "-loglevel", "error", "-y", "-i", o.input, "-map", "0:v:0", "-map", "0:a?", "-vf", vf, "-c:v", "libx264", "-crf", "14", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", tmp]
      : ["-hide_banner", "-loglevel", "error", "-y", "-i", o.input, "-vf", `format=rgb24,${vf}`, "-frames:v", "1", tmp];
  await o.onLog?.(`étalonnage ${path.basename(o.input)} avec ${path.basename(o.lutFile)} à ${Math.round(o.intensity * 100)} %`);
  const r = await runProcess(toolPaths().ffmpeg, args, { cwd: o.outDir, signal: o.signal });
  if (r.cancelled) {
    await rm(tmp, { force: true });
    return null;
  }
  if (r.code !== 0) {
    await rm(tmp, { force: true });
    const tail = r.stderr.trim().split("\n").slice(-2).join(" ");
    throw new Error(/No space left|ENOSPC/i.test(tail) ? "Disque plein : impossible d'écrire la version étalonnée." : `Étalonnage impossible : ${tail}`);
  }
  const { rename } = await import("node:fs/promises");
  await rename(tmp, out);
  return out;
};
