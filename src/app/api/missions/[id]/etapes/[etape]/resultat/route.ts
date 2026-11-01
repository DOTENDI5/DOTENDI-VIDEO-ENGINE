import { handle, ok } from "../../../../../../../server/http.ts";
import { exiger } from "../../../../../../../missions/acces.ts";
import { deposerResultat } from "../../../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; etape: string }> };

/** Résultat d'un cerveau : vérifié (contrat + jeton du bail) avant d'être accepté. */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const { id, etape } = await params;
    return ok(await deposerResultat(id, etape, await req.json().catch(() => null)));
  });
