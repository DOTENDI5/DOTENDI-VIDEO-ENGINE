import { handle, ok } from "../../../../../server/http.ts";
import { exiger } from "../../../../../missions/acces.ts";
import { avancer } from "../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** « Que faire maintenant ? » : ouvre les portes, demande les validations, renvoie les étapes prêtes. */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    return ok(await avancer((await params).id));
  });
