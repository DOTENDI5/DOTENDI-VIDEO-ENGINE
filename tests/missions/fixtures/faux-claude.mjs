// Remplaçant de `claude -p --output-format json` pour les tests : lit la consigne sur l'entrée standard et répond
// comme le vrai CLI ({ result, total_cost_usd, is_error }). Aucun appel réseau, aucun quota consommé.
import console from "node:console";
import { readFileSync } from "node:fs";
import process from "node:process";
import { URL } from "node:url";

let consigne = "";
process.stdin.on("data", (d) => (consigne += d));
process.stdin.on("end", () => {
  const missionId = /"missionId": "([^"]+)"/.exec(consigne)?.[1] ?? "inconnu";
  if (process.env.FAUX_CLAUDE_MODE === "besoin") return console.log(JSON.stringify({ result: '{"besoinHumain":"Quel produit exactement ?"}', total_cost_usd: 0.001, is_error: false }));
  if (process.env.FAUX_CLAUDE_MODE === "illisible") return console.log(JSON.stringify({ result: "Je ne peux pas répondre en JSON.", total_cost_usd: 0.001, is_error: false }));
  const fixture = JSON.parse(readFileSync(new URL("./yaar-bissap/strategie.json", import.meta.url), "utf8"));
  fixture.sortie.brief.dossierId = missionId;
  const reponse = { sortie: fixture.sortie, faits: ["demande lue"], hypotheses: ["quantités pour un litre"], recommandations: [], actionsSensibles: [{ type: "publication", description: "Publier sur Facebook" }] };
  console.log(JSON.stringify({ result: "```json\n" + JSON.stringify(reponse) + "\n```", total_cost_usd: 0.0123, is_error: false }));
});
