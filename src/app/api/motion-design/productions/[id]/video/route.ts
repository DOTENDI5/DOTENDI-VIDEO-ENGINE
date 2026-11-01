import { handle, sendFile } from "../../../../../../server/http.ts";
import { UserError } from "../../../../../../server/paths.ts";
import { lireMission } from "../../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Animation réellement générée par la mission (jamais une démonstration du pack). */
export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const m = lireMission((await params).id);
    if (!m.resultatFinal) throw new UserError("Aucune animation générée pour cette mission.", 404);
    return sendFile(req, m.resultatFinal.fichier);
  });
