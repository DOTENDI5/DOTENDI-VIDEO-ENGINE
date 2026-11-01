import { handle, ok } from "../../../../../server/http.ts";
import { exiger } from "../../../../../missions/acces.ts";
import { executerCerveau } from "../../../../../missions/cerveaux.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Exécute UN cerveau sur une tâche { tache, executeur? } ; ne modifie pas la mission (le résultat est renvoyé). */
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const body = (await req.json().catch(() => ({}))) as { tache?: unknown; executeur?: { type: "fixture"; source: string } | null };
    return ok(await executerCerveau((await params).id, body.tache, body.executeur ?? null));
  });
