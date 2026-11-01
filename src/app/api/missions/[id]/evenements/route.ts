import { handle, ok } from "../../../../../server/http.ts";
import { exiger } from "../../../../../missions/acces.ts";
import { evenementsMission } from "../../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Historique complet : faits, hypothèses, recommandations, décisions humaines, erreurs. */
export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "lecture");
    return ok(evenementsMission((await params).id));
  });
