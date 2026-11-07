// Contrôle croisé DOTENDI ↔ n8n (instance de TEST, lecture SEULE de sa base) : une mission en production doit avoir des
// exécutions n8n récentes ; une exécution en erreur sur une mission est un incident. Les règles sont pures (testées) ;
// la lecture de la base n8n est un adaptateur.
import { createRequire } from "node:module";
import path from "node:path";

export type InfoN8n = { executions: number; erreurs: { id: string; workflow: string; le: string }[]; derniere: string | null };
export type MissionPourControle = { id: string; statut: string; etapes: { statut: string; bail: { jusqua: string } | null }[] };
export type Incident = { type: "n8n_erreur" | "mission_sans_execution"; missionId: string; message: string; cle: string };

/** Délai sans aucune exécution n8n au-delà duquel une mission en production est jugée arrêtée (surveillance = 2 min). */
export const SILENCE_MAX_MS = 15 * 60_000;
const ACTIFS = new Set(["analyse", "planifiee", "en_production", "controle_qualite", "en_correction"]);

export const incidentsCroises = (m: MissionPourControle, n: InfoN8n, maintenant: number): Incident[] => {
  const out: Incident[] = [];
  const heure = new Date(maintenant).toISOString().slice(0, 13); // une alerte au plus par heure et par type
  if (n.erreurs.length) out.push({ type: "n8n_erreur", missionId: m.id, message: `${n.erreurs.length} exécution(s) n8n en erreur (${n.erreurs.map((e) => `${e.workflow} n°${e.id}`).join(", ")})`, cle: `${m.id}:n8n_erreur:${n.erreurs.map((e) => e.id).join(",")}` });
  const enCours = m.etapes.some((e) => e.statut === "en_cours" && e.bail && Date.parse(e.bail.jusqua) > maintenant);
  const silence = n.derniere ? maintenant - Date.parse(n.derniere) : Infinity;
  if (ACTIFS.has(m.statut) && !enCours && silence > SILENCE_MAX_MS) out.push({ type: "mission_sans_execution", missionId: m.id, message: `Mission « ${m.statut} » sans exécution n8n depuis ${n.derniere ? `${Math.round(silence / 60_000)} min` : "son début"} et sans étape en cours : n8n arrêté ou chaîne interrompue.`, cle: `${m.id}:silence:${heure}` });
  return out;
};

type Sqlite = { Database: new (f: string, mode: number) => { all: (q: string, p: unknown[], cb: (e: Error | null, r: Record<string, unknown>[]) => void) => void; close: () => void }; OPEN_READONLY: number };

/** Lecture seule des exécutions n8n qui mentionnent une mission (données d'exécution) depuis `depuis`. */
export const lecteurN8n = (dossierN8n: string) => {
  const req = createRequire(path.join(process.env.APPDATA ?? "", "npm", "node_modules", "n8n", "package.json"));
  const sqlite3 = req("sqlite3") as Sqlite;
  return (missionId: string, depuis: string) => new Promise<InfoN8n>((ok, ko) => {
    if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(missionId)) return ko(new Error("identifiant de mission invalide"));
    const db = new sqlite3.Database(path.join(dossierN8n, "database.sqlite"), sqlite3.OPEN_READONLY);
    db.all("SELECT e.id, e.workflowId, e.status, e.startedAt FROM execution_entity e JOIN execution_data d ON d.executionId = e.id WHERE e.startedAt >= ? AND instr(d.data, ?) > 0 ORDER BY e.id", [depuis.replace("T", " ").slice(0, 19), missionId], (e, rows) => {
      db.close();
      if (e) return ko(e);
      ok({
        executions: rows.length,
        erreurs: rows.filter((r) => r.status === "error" || r.status === "crashed").map((r) => ({ id: String(r.id), workflow: String(r.workflowId), le: String(r.startedAt) })),
        derniere: rows.length ? new Date(`${String(rows[rows.length - 1].startedAt).replace(" ", "T")}Z`).toISOString() : null,
      });
    });
  });
};
