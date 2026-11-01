import { handle, ok } from "../../../../server/http.ts";
import { exiger } from "../../../../missions/acces.ts";
import { consignerIncident } from "../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Erreur d'un workflow n8n (Error Trigger) : consignée et notifiée. */
export const POST = (req: Request) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    return ok(consignerIncident(await req.json().catch(() => ({}))));
  });
