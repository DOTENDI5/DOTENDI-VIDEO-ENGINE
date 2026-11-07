// Diagnostic ElevenLabs via le serveur DOTENDI (seul détenteur de la clé) : aucune génération, aucune dépense.
// Usage : node --no-warnings scripts/voix-diagnostic.ts   (serveur lancé : npm run editor)
import { cles } from "../src/missions/acces.ts";

const URL_DOTENDI = process.env.DOTENDI_URL ?? "http://127.0.0.1:3000";
const r = await fetch(`${URL_DOTENDI}/api/voix/diagnostic`, { headers: { "x-dotendi-cle": cles().orchestrateur } });
const j = (await r.json()) as { ok: boolean; data?: unknown; error?: string };
console.log(JSON.stringify(j.ok ? j.data : { http: r.status, erreur: j.error }, null, 1));
