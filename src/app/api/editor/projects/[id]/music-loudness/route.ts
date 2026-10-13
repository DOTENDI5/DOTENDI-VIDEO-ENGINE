import { existsSync } from "node:fs";
import path from "node:path";
import { handle, ok } from "../../../../../../server/http.ts";
import { measureLoudness, probeDuration } from "../../../../../../server/media.ts";
import { PUBLIC_DIR, UserError, resolveInside } from "../../../../../../server/paths.ts";
import { loadProject, log, projectPaths, saveProject } from "../../../../../../server/projects.ts";
import { isSafeMediaRef } from "../../../../../../editor/validate.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Mesure (une fois par fichier) la sonie EBU R128, la crête vraie et la durée d'une musique, pour
 * proposer un volume calculé. Corps : { media: { kind: "project" | "builtin", path } }.
 */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as { media?: unknown };
    if (!isSafeMediaRef(body.media)) throw new UserError("Musique non précisée.");
    const media = body.media;
    const p = await loadProject(id);
    const key = `${media.kind}:${media.path}`;
    const cached = p.musicLoudness?.[key];
    if (cached) return ok(cached);
    const file = media.kind === "project" ? resolveInside(projectPaths(id).dir, media.path) : resolveInside(PUBLIC_DIR, media.path);
    if (!existsSync(file)) throw new UserError(`Fichier musical introuvable : ${path.basename(media.path)}`, 404);
    const [m, durationSec] = await Promise.all([measureLoudness(file), probeDuration(file)]);
    if (!m) throw new Error("Mesure de sonie impossible (FFmpeg loudnorm).");
    // Musique silencieuse (« -inf ») : rien de mesurable, et surtout rien à mettre en cache.
    if (!Number.isFinite(m.integratedLufs)) throw new UserError("Cette musique semble silencieuse : sa sonie n'est pas mesurable.");
    const result = { lufs: m.integratedLufs, truePeakDb: m.truePeakDb, durationSec };
    const fresh = await loadProject(id);
    fresh.musicLoudness = { ...fresh.musicLoudness, [key]: result };
    await saveProject(fresh);
    await log(id, `sonie de la musique ${media.path} : ${m.integratedLufs} LUFS, crête ${m.truePeakDb} dBTP`);
    return ok(result);
  });
