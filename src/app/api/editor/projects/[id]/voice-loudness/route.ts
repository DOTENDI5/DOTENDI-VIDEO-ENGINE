import path from "node:path";
import { handle, ok } from "../../../../../../server/http.ts";
import { measureLoudness } from "../../../../../../server/media.ts";
import { UserError } from "../../../../../../server/paths.ts";
import { loadProject, log, projectPaths, saveProject } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Mesure (une fois) la sonie de la voix de la vidéo source, pour recommander le volume de la musique. */
export const POST = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const p = await loadProject(id);
    if (!p.info.hasAudio) throw new UserError("La vidéo n'a pas de piste audio : rien à mesurer.");
    if (p.voiceLufs === undefined || p.voiceLufs === null) {
      const m = await measureLoudness(path.join(projectPaths(id).dir, p.sourceFile));
      if (!m) throw new Error("Mesure de sonie impossible (FFmpeg loudnorm).");
      p.voiceLufs = m.integratedLufs;
      await saveProject(p);
      await log(id, `sonie de la voix (source complète) : ${m.integratedLufs} LUFS`);
    }
    return ok({ voiceLufs: p.voiceLufs });
  });
