// Lecture seule, projet Supabase de TEST : état du contrôle qualité de chaque version (preuve avant/après).
// Usage : node --use-system-ca --no-warnings scripts/relais-qc-etat.ts [nombre de commandes]
import { configurationRelais } from "../src/relais/config-test.ts";
const r = configurationRelais(process.env);
if (!r.ok) { console.error(r.erreurs.join("\n")); process.exit(1); }
const { url, cleService } = r.config;
const h: Record<string, string> = cleService.startsWith("sb_") ? { apikey: cleService } : { apikey: cleService, Authorization: `Bearer ${cleService}` };
type Ligne = { id: string; statut: string; version: number; cree_le: string; qc_statut: string; qc_le: string | null; qc_derogation: unknown; sha256: string; controle: { decision?: string; tentativeRendu?: number; tentativeControle?: number; echecs?: string[] } };
const get = async (p: string) => (await fetch(`${url}/rest/v1/${p}`, { headers: h })).json() as Promise<Ligne[]>;
for (const c of await get(`commandes?select=id,statut,cree_le&order=cree_le.desc&limit=${Number(process.argv[2] ?? 6)}`)) {
  console.log(`${c.id.slice(0, 8)} ${c.statut}`);
  for (const v of await get(`resultats?select=version,cree_le,qc_statut,qc_le,qc_derogation,controle,sha256&commande_id=eq.${c.id}&order=version`))
    console.log(`  v${v.version} déposée ${v.cree_le.slice(11, 19)} · QC ${v.qc_statut}${v.qc_le ? ` le ${v.qc_le.slice(11, 19)}` : ""} · ${v.controle.decision ?? "—"} · rendu t${v.controle.tentativeRendu ?? "?"}/contrôle t${v.controle.tentativeControle ?? "?"} · échecs ${JSON.stringify(v.controle.echecs ?? [])} · sha ${v.sha256.slice(0, 8)}${v.qc_derogation ? " · DÉROGATION" : ""}`);
}
