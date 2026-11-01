import { handle, sendFile } from "../../../../server/http.ts";
import { UserError } from "../../../../server/paths.ts";
import { fichierDemande } from "../../../../motion-pack/execution.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Preview ou démonstration du pack, désignée par identifiant (aucun chemin libre accepté). */
export const GET = (req: Request) =>
  handle(async () => {
    const u = new URL(req.url);
    const f = fichierDemande(u.searchParams.get("type") ?? "", u.searchParams.get("id") ?? "");
    if (!f) throw new UserError("Fichier de démonstration inconnu.", 404);
    return sendFile(req, f);
  });
