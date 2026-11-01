// Pilotage humain des missions (passe par l'API DOTENDI, comme n8n, mais avec la clé HUMAINE pour décider).
// Usage :
//   npm run missions -- tableau                     missions en cours, cerveaux actifs, validations, erreurs, coûts
//   npm run missions -- voir <missionId>            état détaillé + validations en attente
//   npm run missions -- journal <missionId>         historique (faits, hypothèses, recommandations, décisions)
//   npm run missions -- decider <missionId> <validationId> <choix> ["commentaire"] [cible]
//   npm run missions -- brief <fichier.json>        envoie un brief au webhook n8n de réception
// Variables : DOTENDI_URL (défaut http://127.0.0.1:3000), N8N_URL (défaut http://127.0.0.1:5678), DOTENDI_DECIDEUR.
import { readFileSync } from "node:fs";
import os from "node:os";
import { cles } from "../src/missions/acces.ts";

const URL_DOTENDI = process.env.DOTENDI_URL ?? "http://127.0.0.1:3000";
const URL_N8N = process.env.N8N_URL ?? "http://127.0.0.1:5678";
const [commande, ...args] = process.argv.slice(2);

const api = async (method: string, chemin: string, role: "orchestrateur" | "humain", body?: unknown) => {
  const r = await fetch(`${URL_DOTENDI}${chemin}`, { method, headers: { "Content-Type": "application/json", "x-dotendi-cle": cles()[role] }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = (await r.json()) as { ok: boolean; data?: unknown; error?: string };
  if (!j.ok) throw new Error(`${r.status} ${j.error}`);
  return j.data as Record<string, unknown>;
};
const afficher = (x: unknown) => console.log(JSON.stringify(x, null, 1));

switch (commande) {
  case "tableau":
    afficher(await api("GET", "/api/missions", "humain"));
    break;
  case "voir":
    afficher((await api("GET", `/api/missions/${args[0]}`, "humain")).resume);
    break;
  case "journal":
    for (const e of (await api("GET", `/api/missions/${args[0]}/evenements`, "humain")) as unknown as { le: string; type: string; acteur: string; nature: string; details: unknown }[]) console.log(`${e.le}  [${e.nature}] ${e.type} — ${e.acteur} ${JSON.stringify(e.details).slice(0, 220)}`);
    break;
  case "decider": {
    const [id, validation, choix, commentaire = "", cible] = args;
    if (!id || !validation || !choix) throw new Error("Usage : decider <missionId> <validationId> <choix> [\"commentaire\"] [cible]");
    afficher(await api("POST", `/api/missions/${id}/validations/${validation}/decision`, "humain", { choix, commentaire, cible: cible ?? null, decideur: process.env.DOTENDI_DECIDEUR ?? os.userInfo().username }));
    break;
  }
  case "brief": {
    const r = await fetch(`${URL_N8N}/webhook/dotendi/brief`, { method: "POST", headers: { "Content-Type": "application/json" }, body: readFileSync(args[0], "utf8") });
    console.log(r.status, await r.text());
    break;
  }
  default:
    console.log("Commandes : tableau | voir <id> | journal <id> | decider <id> <validation> <choix> [commentaire] [cible] | brief <fichier.json>");
}
