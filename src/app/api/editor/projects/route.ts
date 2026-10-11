import { rm } from "node:fs/promises";
import path from "node:path";
import { handle, headerFileName, ok } from "../../../../server/http.ts";
import { probeMedia } from "../../../../server/media.ts";
import { UserError } from "../../../../server/paths.ts";
import { createProject, listProjects, log, newProjectFile, saveProject } from "../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = () => handle(async () => ok(await listProjects()));

/** Import d'une vidéo : le corps de la requête est le fichier, copié en flux dans un nouveau projet. */
export const POST = (req: Request) =>
  handle(async () => {
    const name = headerFileName(req);
    if (!req.body) throw new UserError("Aucun fichier reçu.");
    const created = await createProject(name, req.body);
    try {
      const info = await probeMedia(path.join(created.dir, created.sourceFile));
      if (info.durationSec > 3 * 3600) throw new UserError("Vidéo de plus de 3 heures : non prise en charge.");
      const proj = newProjectFile(created.id, created.sourceFile, name, info);
      await saveProject(proj);
      await log(created.id, `import de « ${name} » : ${info.width}×${info.height}, ${info.durationSec.toFixed(2)} s, ${info.fps} i/s, codec ${info.videoCodec}, audio ${info.audioCodec ?? "aucun"}`);
      return ok({ id: created.id }, 201);
    } catch (err) {
      // Fichier illisible : on retire la copie (la source de l'utilisateur n'est jamais concernée).
      await rm(created.dir, { recursive: true, force: true });
      throw err;
    }
  });
