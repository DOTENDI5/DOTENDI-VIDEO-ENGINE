import { handle, ok } from "../../../../server/http.ts";
import { exiger } from "../../../../missions/acces.ts";
import { lireMission, resume } from "../../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "lecture");
    const m = lireMission((await params).id);
    return ok({ resume: resume(m), mission: m });
  });
