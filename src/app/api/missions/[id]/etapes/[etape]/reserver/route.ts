import { handle, ok } from "../../../../../../../server/http.ts";
import { exiger } from "../../../../../../../missions/acces.ts";
import { reserverEtape } from "../../../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; etape: string }> };

/** Bail sur une étape prête : 409 si déjà en cours (pas de double exécution) ou si la ressource est occupée. */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const { id, etape } = await params;
    return ok(await reserverEtape(id, etape));
  });
