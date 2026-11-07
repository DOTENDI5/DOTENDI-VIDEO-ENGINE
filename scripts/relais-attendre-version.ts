// Lecture seule, Supabase TEST : attend qu'une version soit déposée ou que son QC atteigne un statut (suivi d'une commande réelle).
// Usage : node --use-system-ca --no-warnings scripts/relais-attendre-version.ts <commande> <version> <depot|termine|erreur>
import { configurationRelais } from "../src/relais/config-test.ts";
const r = configurationRelais(process.env); if (!r.ok) throw new Error("config");
const { url, cleService } = r.config;
const h: Record<string,string> = cleService.startsWith("sb_") ? { apikey: cleService } : { apikey: cleService, Authorization: `Bearer ${cleService}` };
const [id, version, attendu] = [process.argv[2], Number(process.argv[3]), process.argv[4]];
const fin = Date.now() + 9 * 60_000;
let dernier = "";
while (Date.now() < fin) {
  const c = (await (await fetch(`${url}/rest/v1/commandes?select=statut&id=eq.${id}`, { headers: h })).json())[0];
  const v = (await (await fetch(`${url}/rest/v1/resultats?select=version,cree_le,qc_statut,qc_le,controle&commande_id=eq.${id}&version=eq.${version}`, { headers: h })).json())[0];
  const etat = `${new Date().toISOString().slice(11,19)} commande ${c.statut} · v${version} ${v ? `déposée ${v.cree_le.slice(11,19)} QC ${v.qc_statut}${v.qc_le ? " le " + v.qc_le.slice(11,19) : ""} ${v.controle.decision ?? ""} t${v.controle.tentativeRendu ?? "-"}/t${v.controle.tentativeControle ?? "-"}` : "absente"}`;
  if (etat.slice(9) !== dernier) { console.log(etat); dernier = etat.slice(9); }
  if (v && (attendu === "depot" || v.qc_statut === attendu)) process.exit(0);
  await new Promise((res) => setTimeout(res, 5000));
}
console.log("délai dépassé"); process.exit(1);
