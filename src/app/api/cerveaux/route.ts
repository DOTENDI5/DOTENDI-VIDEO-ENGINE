import { handle, ok } from "../../../server/http.ts";
import { exiger } from "../../../missions/acces.ts";
import { cartesCerveaux } from "../../../missions/cerveaux.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Registre des cerveaux : responsabilités, entrées, sorties, limites, disponibilité réelle. */
export const GET = (req: Request) =>
  handle(async () => {
    exiger(req, "lecture");
    return ok(cartesCerveaux());
  });
