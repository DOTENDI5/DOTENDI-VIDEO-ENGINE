import { randomBytes } from "node:crypto";
import { UserError } from "./paths.ts";
import { log } from "./projects.ts";

export type JobKind = "silences" | "transcription" | "rendu-apercu" | "rendu-final" | "etalonnage" | "debruitage" | "visage";
export type JobStatus = "en-attente" | "en-cours" | "termine" | "annule" | "erreur";

export type Job = {
  id: string;
  projectId: string;
  kind: JobKind;
  status: JobStatus;
  progress: number;
  message: string;
  error: string | null;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  result: unknown;
};

export type JobContext = {
  signal: AbortSignal;
  progress: (p: number, message?: string) => void;
  log: (message: string) => Promise<void>;
};

type Entry = { job: Job; controller: AbortController; run: (ctx: JobContext) => Promise<unknown>; heavy: boolean; logTo?: (message: string) => Promise<void> };

/**
 * Registre partagé via globalThis : Next.js peut charger ce module plusieurs fois (une copie par
 * route), mais il n'existe qu'une seule file de tâches par processus serveur.
 */
type Registry = { entries: Map<string, Entry>; heavyRunning: boolean };
const g = globalThis as typeof globalThis & { __dotendiJobs?: Registry };
const reg: Registry = (g.__dotendiJobs ??= { entries: new Map(), heavyRunning: false });

/** Une seule tâche lourde (transcription, rendu) à la fois : 8 Go de RAM (mesuré : 7,9 Go), GPU intégré. */
const pump = () => {
  if (reg.heavyRunning) return;
  const next = [...reg.entries.values()].filter((e) => e.heavy && e.job.status === "en-attente").sort((a, b) => a.job.createdAt - b.job.createdAt)[0];
  if (next) void execute(next);
};

const execute = async (e: Entry) => {
  const { job } = e;
  if (e.heavy) reg.heavyRunning = true;
  job.status = "en-cours";
  job.startedAt = Date.now();
  job.message = "Démarrage…";
  const ctx: JobContext = {
    signal: e.controller.signal,
    progress: (p, message) => {
      job.progress = Math.max(0, Math.min(1, p));
      if (message) job.message = message;
    },
    log: (m) => (e.logTo ? e.logTo(`[${job.kind}] ${m}`) : log(job.projectId, `[${job.kind}] ${m}`)),
  };
  await ctx.log("début");
  try {
    job.result = await e.run(ctx);
    if (e.controller.signal.aborted) {
      job.status = "annule";
      job.message = "Annulé.";
      await ctx.log("annulé par l'utilisateur");
    } else {
      job.status = "termine";
      job.progress = 1;
      job.message = "Terminé.";
      await ctx.log(`terminé en ${((Date.now() - (job.startedAt ?? Date.now())) / 1000).toFixed(1)} s`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    job.status = e.controller.signal.aborted ? "annule" : "erreur";
    job.error = job.status === "erreur" ? msg : null;
    job.message = job.status === "erreur" ? "Échec." : "Annulé.";
    await ctx.log(`ERREUR : ${msg}${err instanceof Error && err.stack ? `\n${err.stack}` : ""}`);
  } finally {
    job.endedAt = Date.now();
    if (e.heavy) reg.heavyRunning = false;
    pump();
  }
};

/** logTo : journal propre à la tâche, pour celles qui ne dépendent d'aucun projet (export Motion Library). */
export const startJob = (projectId: string, kind: JobKind, heavy: boolean, run: (ctx: JobContext) => Promise<unknown>, logTo?: (message: string) => Promise<void>): Job => {
  const busy = [...reg.entries.values()].find((e) => e.job.projectId === projectId && e.job.kind === kind && (e.job.status === "en-cours" || e.job.status === "en-attente"));
  if (busy) throw new UserError("Cette opération est déjà en cours pour ce projet.", 409);
  const job: Job = { id: randomBytes(6).toString("hex"), projectId, kind, status: "en-attente", progress: 0, message: "En attente…", error: null, createdAt: Date.now(), startedAt: null, endedAt: null, result: null };
  const entry: Entry = { job, controller: new AbortController(), run, heavy, logTo };
  reg.entries.set(job.id, entry);
  if (heavy) {
    if (reg.heavyRunning) job.message = "En attente : une autre tâche lourde est en cours.";
    pump();
  } else {
    void execute(entry);
  }
  return job;
};

export const cancelJob = (id: string) => {
  const e = reg.entries.get(id);
  if (!e) throw new UserError("Tâche introuvable.", 404);
  if (e.job.status === "en-attente") {
    e.job.status = "annule";
    e.job.message = "Annulé avant le démarrage.";
    e.job.endedAt = Date.now();
  } else if (e.job.status === "en-cours") {
    e.job.message = "Annulation en cours…";
    e.controller.abort();
  }
  return e.job;
};

export const getJob = (id: string) => reg.entries.get(id)?.job ?? null;

export const listJobs = (projectId: string) =>
  [...reg.entries.values()]
    .map((e) => e.job)
    .filter((j) => j.projectId === projectId)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30);
