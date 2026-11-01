import { handle, ok } from "../../../../../server/http.ts";
import { exiger } from "../../../../../missions/acces.ts";
import { cloturer } from "../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    return ok(await cloturer((await params).id));
  });
