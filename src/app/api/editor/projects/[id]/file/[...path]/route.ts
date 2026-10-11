import { existsSync, statSync } from "node:fs";
import { handle, sendFile } from "../../../../../../../server/http.ts";
import { UserError, resolveInside } from "../../../../../../../server/paths.ts";
import { projectPaths } from "../../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sert un fichier du projet (vidéo source, médias) pour l'aperçu, avec lecture partielle. */
export const GET = (req: Request, { params }: { params: Promise<{ id: string; path: string[] }> }) =>
  handle(async () => {
    const { id, path: parts } = await params;
    const file = resolveInside(projectPaths(id).dir, parts.map((p) => decodeURIComponent(p)).join("/"));
    if (/[\\/](work|logs)[\\/]|project\.json$/.test(file)) throw new UserError("Fichier non accessible.", 403);
    if (!existsSync(file) || !statSync(file).isFile()) throw new UserError("Fichier introuvable.", 404);
    return sendFile(req, file);
  });
