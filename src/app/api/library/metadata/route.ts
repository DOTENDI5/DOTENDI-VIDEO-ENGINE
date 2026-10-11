import { handle, ok } from "../../../../server/http.ts";
import { updateMetadata } from "../../../../server/library.ts";
import { UserError } from "../../../../server/paths.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Enregistre les métadonnées saisies d'une ressource : { id, meta }. Le catalogue est actualisé. */
export const PUT = (req: Request) =>
  handle(async () => {
    const body = (await req.json()) as { id?: string; meta?: unknown };
    if (!body.id) throw new UserError("Ressource non précisée.");
    const c = await updateMetadata(body.id, body.meta);
    return ok(c.assets.find((a) => a.id === body.id) ?? null);
  });
