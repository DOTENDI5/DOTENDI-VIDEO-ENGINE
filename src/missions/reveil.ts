// Reprise après une décision humaine : on prévient n8n (webhook « evenement ») pour qu'il fasse avancer la mission.
// Si n8n est arrêté ou non configuré, rien n'est perdu : le workflow de surveillance reprend la mission au passage suivant.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { racineMissions } from "./service.ts";

export const urlEvenementN8n = () => {
  if (process.env.N8N_EVENEMENT_URL) return process.env.N8N_EVENEMENT_URL;
  const f = path.join(racineMissions(), "config.json");
  return existsSync(f) ? ((JSON.parse(readFileSync(f, "utf8")) as { n8nEvenementUrl?: string }).n8nEvenementUrl ?? null) : null;
};

export const signalerReprise = async (missionId: string): Promise<"envoyee" | "non_configuree" | "n8n_injoignable"> => {
  const url = urlEvenementN8n();
  if (!url) return "non_configuree";
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ missionId, source: "decision_humaine" }), signal: AbortSignal.timeout(5000) });
    return r.ok ? "envoyee" : "n8n_injoignable";
  } catch {
    return "n8n_injoignable";
  }
};
