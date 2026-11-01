import { handle, ok } from "../../../../../../../server/http.ts";
import { exiger } from "../../../../../../../missions/acces.ts";
import { signalerEchec } from "../../../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; etape: string }> };

/** Cerveau injoignable ou délai de requête dépassé (signalé par n8n). */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const { id, etape } = await params;
    return ok(await signalerEchec(id, etape, await req.json().catch(() => ({}))));
  });
