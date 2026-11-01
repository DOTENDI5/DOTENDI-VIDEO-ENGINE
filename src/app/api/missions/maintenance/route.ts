import { handle, ok } from "../../../../server/http.ts";
import { exiger } from "../../../../missions/acces.ts";
import { maintenance } from "../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Baux expirés → échec E_DELAI, validations sans réponse → expirées ; renvoie les missions à faire avancer. */
export const POST = (req: Request) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    return ok(await maintenance());
  });
