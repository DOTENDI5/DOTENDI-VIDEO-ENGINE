// Lecture seule, projet Supabase de TEST : état de transmission d'une commande du site et sa contrepartie DOTENDI.
// Usage : node --use-system-ca --no-warnings scripts/commande-etat.ts <id commande site (complet ou préfixe 8)>
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { configurationRelais } from "../src/relais/config-test.ts";

const r = configurationRelais(process.env);
if (!r.ok) { console.error(r.erreurs.join("\n")); process.exit(1); }
const k = r.config.cleService;
const h: Record<string, string> = k.startsWith("sb_") ? { apikey: k } : { apikey: k, Authorization: `Bearer ${k}` };
const arg = process.argv[2] ?? "";
const filtre = arg.length === 36 ? `id=eq.${arg}` : `order=cree_le.desc&limit=30`;
const lignes = (await (await fetch(`${r.config.url}/rest/v1/commandes?select=id,statut,dotendi_commande_id,dotendi_mission_id,derniere_erreur,tentatives_transmission,cree_le,maj_le,cle_idempotence&${filtre}`, { headers: h })).json()) as Record<string, string | number | null>[];
const c = lignes.find((x) => String(x.id).startsWith(arg));
if (!c) { console.log("commande introuvable"); process.exit(1); }
console.log("site :", c);
const racine = path.join("workspace", "commandes");
const doublons = existsSync(racine) ? readdirSync(racine).filter((d) => { const f = path.join(racine, d, "commande.json"); return existsSync(f) && readFileSync(f, "utf8").includes(`site-${c.id}`); }) : [];
console.log("commandes DOTENDI portant la clé site-<id> :", doublons.length, doublons);
for (const d of doublons) {
  const cmd = JSON.parse(readFileSync(path.join(racine, d, "commande.json"), "utf8"));
  const evts = readFileSync(path.join(racine, d, "evenements.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  console.log({ id: cmd.id, statut: cmd.statut, origine: cmd.origine, missionId: cmd.missionId, creeLe: cmd.creeLe, premiersEvenements: evts.slice(0, 3).map((e) => `${e.le} ${e.type}`) });
}
