// Lecture SEULE des exécutions d'une instance n8n locale (base SQLite) : statut, workflow, nœud en erreur.
// Sert aux tests d'intégration et au diagnostic ; n'écrit rien. Usage :
//   node scripts/n8n-executions.mjs <dossier .n8n> [nombre=15] [--detail <executionId>]
import console from "node:console";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";

const dir = process.argv[2];
const n = Number(process.argv[3] ?? 15);
const detail = process.argv.includes("--detail") ? process.argv[process.argv.indexOf("--detail") + 1] : null;
const req = createRequire(path.join(process.env.APPDATA, "npm", "node_modules", "n8n", "package.json"));
const sqlite3 = req("sqlite3");
const db = new sqlite3.Database(path.join(dir, "database.sqlite"), sqlite3.OPEN_READONLY);
const noms = { DtdReception0001: "01 réception", DtdOrchestrer001: "02 orchestrateur", DtdExecEtape0001: "03 étape", DtdValidation001: "04 validation", DtdCloture000001: "05 clôture", DtdSurveillanc01: "06 surveillance", DtdErreurs000001: "07 erreurs", DtdCommandes0001: "08 commandes", DtdManagerMotion: "09 manager motion", DtdWorkerExec001: "10 worker" };
if (detail) {
  db.get("SELECT data FROM execution_data WHERE executionId = ?", [detail], (err, row) => {
    if (err) throw err;
    // Format « flatted » de n8n : on cherche les messages d'erreur et les nœuds exécutés.
    const brut = row?.data ?? "";
    const messages = [...new Set((brut.match(/"message":"[^"]{0,300}"/g) ?? []).slice(0, 10))];
    console.log(messages.join("\n") || brut.slice(0, 2000));
  });
} else {
  db.all("SELECT id, workflowId, status, mode, startedAt, stoppedAt FROM execution_entity ORDER BY id DESC LIMIT ?", [n], (err, rows) => {
    if (err) throw err;
    for (const r of rows.reverse()) console.log(`${r.id}\t${noms[r.workflowId] ?? r.workflowId}\t${r.status}\t${r.mode}\t${r.startedAt}`);
  });
}
