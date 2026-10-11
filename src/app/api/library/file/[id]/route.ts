import path from "node:path";
import { existsSync } from "node:fs";
import { handle, sendFile } from "../../../../../server/http.ts";
import { assetFile, findAsset } from "../../../../../server/library.ts";
import { PUBLIC_DIR, UserError } from "../../../../../server/paths.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Sert une ressource du catalogue PAR SON IDENTIFIANT (aucun chemin libre accepté),
 * ou l'une de ses vignettes (?vignette=1..3).
 */
export const GET = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const a = await findAsset(decodeURIComponent(id));
    const thumb = new URL(req.url).searchParams.get("vignette");
    if (thumb) {
      const t = a.video?.thumbnails[Number(thumb) - 1];
      if (!t) throw new UserError("Vignette inexistante.", 404);
      const file = path.join(/*turbopackIgnore: true*/ PUBLIC_DIR, ...t.split("/"));
      if (!existsSync(/*turbopackIgnore: true*/ file)) throw new UserError("Vignette absente : actualisez le catalogue.", 404);
      return sendFile(req, file);
    }
    return sendFile(req, assetFile(a));
  });
