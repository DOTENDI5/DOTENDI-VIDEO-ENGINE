import { handle, ok } from "../../../../server/http.ts";
import { creerMission, resume } from "../../../../missions/service.ts";
import { lancerLocalement } from "../../../../motion-pack/execution.ts";
import { lireEntreeMotionDesign } from "../../../../motion-pack/cerveau.ts";
import { signalerReprise } from "../../../../missions/reveil.ts";
import { UserError } from "../../../../server/paths.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Soumission à la production : mission « motion-design » (noyau des missions), puis n8n ou orchestration locale. */
export const POST = (req: Request) =>
  handle(async () => {
    const b = (await req.json().catch(() => ({}))) as { objectif?: string; brief?: string; parametres?: Record<string, unknown> };
    const v = lireEntreeMotionDesign({ ...(b.parametres ?? {}), brief: b.brief, objectif: b.objectif });
    if ("problemes" in v) throw new UserError(`Demande incomplète : ${v.problemes.join(" ")}`, 400);
    const { mission, deja } = await creerMission({ typeProduction: "motion-design", objectif: String(b.objectif), demande: String(b.brief), parametres: b.parametres ?? {} });
    const n8n = await signalerReprise(mission.id);
    const mode = n8n === "envoyee" ? "n8n" : (lancerLocalement(mission.id), "locale");
    return ok({ mission: resume(mission), deja, orchestration: mode }, deja ? 200 : 201);
  });
