import { handle, ok } from "../../../server/http.ts";
import { libraryView } from "../../../server/library.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Catalogue, packs thématiques (calculés sur les fichiers présents) et packs utilisateur. */
export const GET = () => handle(async () => ok(await libraryView()));
