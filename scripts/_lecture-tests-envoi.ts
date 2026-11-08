// Lecture seule : commandes de test de l'envoi direct et leurs contreparties DOTENDI (doublons).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { configurationRelais } from "../src/relais/config-test.ts";
const r = configurationRelais(process.env); if (!r.ok) process.exit(1);
const k = r.config.cleService; const h: Record<string,string> = k.startsWith("sb_") ? { apikey: k } : { apikey: k, Authorization: `Bearer ${k}` };
const cs = await (await fetch(`${r.config.url}/rest/v1/commandes?select=id,statut,dotendi_commande_id,derniere_erreur,tentatives_transmission&cle_idempotence=like.test-envoi-direct-*&order=cree_le`, { headers: h })).json() as any[];
for (const c of cs) {
  const n = readdirSync("workspace/commandes").filter((d) => existsSync(path.join("workspace/commandes", d, "commande.json")) && readFileSync(path.join("workspace/commandes", d, "commande.json"), "utf8").includes(`site-${c.id}`)).length;
  console.log(c.id.slice(0, 8), c.statut, c.dotendi_commande_id, "erreur:", c.derniere_erreur, "| commandes DOTENDI avec cette clé :", n);
}
