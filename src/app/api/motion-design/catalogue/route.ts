import { handle, ok } from "../../../../server/http.ts";
import { catalogueInterface } from "../../../../motion-pack/execution.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Styles (fiches lues dans le pack), démonstrations, effets, polices, formats et médias de la bibliothèque. */
export const GET = () => handle(async () => ok(catalogueInterface()));
