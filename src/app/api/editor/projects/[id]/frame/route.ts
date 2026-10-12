import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { handle } from "../../../../../../server/http.ts";
import { UserError } from "../../../../../../server/paths.ts";
import { runProcess } from "../../../../../../server/proc.ts";
import { loadProject, projectPaths } from "../../../../../../server/projects.ts";
import { toolPaths } from "../../../../../../server/tools.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Image fixe de la vidéo source (PNG RVB) pour comparer original / étalonné.
 * Conversion Rec.709 explicite : l'aperçu part des mêmes couleurs que le rendu FFmpeg.
 * ?t= instant source (s), ?w= largeur (≤ 1080).
 */
export const GET = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const proj = await loadProject(id);
    const url = new URL(req.url);
    const t = Math.min(Math.max(0, Number(url.searchParams.get("t") ?? 0)), Math.max(0, proj.info.durationSec - 0.05));
    const w = Math.round(Math.min(1080, Math.max(120, Number(url.searchParams.get("w") ?? 540))) / 2) * 2;
    if (!Number.isFinite(t)) throw new UserError("Instant invalide.");
    const p = projectPaths(id);
    await mkdir(p.work, { recursive: true });
    const out = path.join(p.work, `image-${Date.now()}.png`);
    const r = await runProcess(toolPaths().ffmpeg, [
      "-hide_banner", "-loglevel", "error", "-y", "-ss", String(t), "-i", path.join(p.dir, proj.sourceFile), "-frames:v", "1",
      "-vf", `scale=${w}:-2:in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24`, out,
    ]);
    if (r.code !== 0) throw new Error(`Image impossible : ${r.stderr.trim().split("\n").pop()}`);
    const buf = await readFile(out);
    await rm(out, { force: true });
    return new Response(new Uint8Array(buf), { headers: { "content-type": "image/png", "cache-control": "no-store" } });
  });
