import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { handle, ok } from "../../../../../../server/http.ts";
import { EXPORTS_DIR, UserError } from "../../../../../../server/paths.ts";
import { loadProject, projectPaths } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Ouvre l'Explorateur Windows sur un dossier ou un fichier CONNU du projet
 * ({ target: "projet" | "exports" | "rendu", renderId }). Aucun chemin libre n'est accepté.
 */
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const project = await loadProject(id);
    const body = (await req.json()) as { target?: string; renderId?: string };
    let args: string[];
    if (body.target === "projet") args = [projectPaths(id).dir];
    else if (body.target === "exports") {
      const dir = project.settings.export.outputDir ?? EXPORTS_DIR;
      if (!project.settings.export.outputDir) await mkdir(EXPORTS_DIR, { recursive: true });
      if (!existsSync(dir)) throw new UserError(`Dossier introuvable : ${dir}`, 404);
      args = [dir];
    } else if (body.target === "rendu") {
      const rec = project.renders.find((r) => r.id === body.renderId);
      if (!rec || !existsSync(rec.file)) throw new UserError("Rendu introuvable.", 404);
      args = [`/select,${rec.file}`];
    } else throw new UserError("Cible inconnue.");
    if (process.platform !== "win32") throw new UserError("Ouverture de dossier disponible uniquement sous Windows.");
    spawn("explorer.exe", args, { detached: true, stdio: "ignore", windowsHide: false }).unref();
    return ok({ opened: true });
  });
