import { handle, ok } from "../../../server/http.ts";
import { exiger } from "../../../missions/acces.ts";
import { creerMission, resume, tableauDeBord } from "../../../missions/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Enregistre une mission (idempotent : même clé ou même demande → même mission, « deja » vrai). Orchestrateur. */
export const POST = (req: Request) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const r = await creerMission(await req.json().catch(() => ({})));
    return ok({ deja: r.deja, mission: resume(r.mission) }, r.deja ? 200 : 201);
  });

/** Tableau de bord : missions en cours, cerveaux actifs, validations demandées, erreurs, coûts. */
export const GET = (req: Request) =>
  handle(async () => {
    exiger(req, "lecture");
    return ok(tableauDeBord());
  });
