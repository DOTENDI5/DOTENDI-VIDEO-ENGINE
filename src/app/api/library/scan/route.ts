import { handle, ok } from "../../../../server/http.ts";
import { scanLibrary } from "../../../../server/library.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Actualise le catalogue (analyse seulement les fichiers nouveaux ou modifiés). */
export const POST = () =>
  handle(async () => {
    const c = await scanLibrary();
    return ok({ generatedAt: c.generatedAt, count: c.assets.length, report: c.report });
  });
