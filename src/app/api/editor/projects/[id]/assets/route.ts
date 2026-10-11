import { handle, headerFileName, ok } from "../../../../../../server/http.ts";
import { UserError } from "../../../../../../server/paths.ts";
import { type AssetKind, listAssets, loadProject, log, saveAsset } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const KINDS: AssetKind[] = ["musique", "sfx", "broll", "logo"];

export const GET = (_req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    return ok(await listAssets(id));
  });

/** Ajout d'un média au projet (?kind=musique|sfx|broll|logo). Copié, jamais déplacé. */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    const kind = new URL(req.url).searchParams.get("kind") as AssetKind;
    if (!KINDS.includes(kind)) throw new UserError("Type de média inconnu.");
    if (!req.body) throw new UserError("Aucun fichier reçu.");
    const name = headerFileName(req);
    const saved = await saveAsset(id, kind, name, req.body);
    await log(id, `média ajouté (${kind}) : ${saved.relPath}`);
    return ok(saved, 201);
  });
