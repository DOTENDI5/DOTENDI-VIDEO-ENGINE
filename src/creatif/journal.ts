// Journal d'un dossier créatif : une ligne JSON par étape (workspace/creatif/<dossier>/journal.jsonl, hors Git).
// Une entrée invalide n'est jamais écrite ; une ligne illisible est signalée avec son numéro, jamais ignorée.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const STATUTS_JOURNAL = ["ok", "a_valider", "bloque", "erreur"] as const;
export type StatutJournal = (typeof STATUTS_JOURNAL)[number];

/** Codes d'erreur : un blocage dit toujours pourquoi. */
export const CODES_ERREUR = ["E_SCHEMA", "E_INFO_MANQUANTE", "E_DROITS", "E_OUTIL_PAYANT", "E_PRIX_INTERDIT", "E_RENDU", "E_QC_ECHEC", "E_ACCES"] as const;
export type CodeErreur = (typeof CODES_ERREUR)[number];

export type EntreeJournal = {
  /** Horodatage ISO 8601 (UTC). */
  ts: string;
  dossierId: string;
  agent: string;
  etape: string;
  statut: StatutJournal;
  /** Obligatoire pour « bloque » et « erreur », absent (null) sinon. */
  code: CodeErreur | null;
  message: string;
  entree?: { fichier: string; empreinte: string };
  sortie?: string;
  decisionHumaine?: string | null;
};

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

export const validateEntree = (raw: unknown): string[] => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return ["Entrée absente ou invalide."];
  const e = raw as Record<string, unknown>;
  const problems: string[] = [];
  if (typeof e.ts !== "string" || !ISO.test(e.ts)) problems.push(`Horodatage non ISO : ${String(e.ts)}.`);
  for (const k of ["dossierId", "agent", "etape", "message"]) if (typeof e[k] !== "string" || !(e[k] as string).trim()) problems.push(`Champ « ${k} » vide.`);
  if (!STATUTS_JOURNAL.includes(e.statut as StatutJournal)) problems.push(`Statut inconnu : ${String(e.statut)}.`);
  const enEchec = e.statut === "bloque" || e.statut === "erreur";
  if (enEchec && !CODES_ERREUR.includes(e.code as CodeErreur)) problems.push(`Statut « ${String(e.statut)} » sans code d'erreur connu (${String(e.code)}).`);
  if (!enEchec && e.code !== null) problems.push(`Statut « ${String(e.statut)} » avec un code d'erreur : ${String(e.code)}.`);
  return problems;
};

export const cheminJournal = (racine: string, dossierId: string) => path.join(racine, "workspace", "creatif", dossierId, "journal.jsonl");

/** Empreinte courte d'un contenu d'entrée (traçabilité : quel brief a produit quel script). */
export const empreinte = (contenu: string | Uint8Array) => createHash("sha256").update(contenu).digest("hex").slice(0, 16);

/** Ajoute une entrée ; lève une erreur listant les problèmes si l'entrée est invalide (rien n'est écrit). */
export const ajouterAuJournal = (fichier: string, entree: EntreeJournal) => {
  const problems = validateEntree(entree);
  if (problems.length) throw new Error(`Entrée de journal refusée : ${problems.join(" ")}`);
  mkdirSync(path.dirname(fichier), { recursive: true });
  appendFileSync(fichier, `${JSON.stringify(entree)}\n`, "utf8");
};

export const lireJournal = (fichier: string): { entrees: EntreeJournal[]; problemes: string[] } => {
  if (!existsSync(fichier)) return { entrees: [], problemes: [] };
  const entrees: EntreeJournal[] = [];
  const problemes: string[] = [];
  readFileSync(fichier, "utf8").split(/\r?\n/).forEach((ligne, i) => {
    if (!ligne.trim()) return;
    let raw: unknown;
    try {
      raw = JSON.parse(ligne);
    } catch {
      problemes.push(`ligne ${i + 1} : JSON illisible.`);
      return;
    }
    const p = validateEntree(raw);
    if (p.length) problemes.push(`ligne ${i + 1} : ${p.join(" ")}`);
    else entrees.push(raw as EntreeJournal);
  });
  return { entrees, problemes };
};
