import { existsSync } from "node:fs";
import path from "node:path";
import { handle, sendFile } from "../../../../../../../server/http.ts";
import { UserError } from "../../../../../../../server/paths.ts";
import { loadProject } from "../../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lit un rendu enregistré dans l'historique du projet (seuls ces fichiers sont accessibles). */
export const GET = (req: Request, { params }: { params: Promise<{ id: string; renderId: string }> }) =>
  handle(async () => {
    const { id, renderId } = await params;
    const project = await loadProject(id);
    const rec = project.renders.find((r) => r.id === decodeURIComponent(renderId));
    if (!rec || !existsSync(rec.file)) throw new UserError("Rendu introuvable (fichier déplacé ou supprimé ?).", 404);
    const download = new URL(req.url).searchParams.has("telecharger");
    return sendFile(req, rec.file, download ? path.basename(rec.file) : undefined);
  });
