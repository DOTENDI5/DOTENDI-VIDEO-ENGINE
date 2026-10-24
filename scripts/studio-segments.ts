// Transcription d'un projet DOTENDI découpée en segments horodatés, avec les identifiants de mots nécessaires pour
// caler une scène (fromWordId / toWordId / itemWordIds). Lecture seule : rien n'est modifié.
//   node --no-warnings scripts/studio-segments.ts <id-projet>
// Coupe sur la ponctuation de fin de phrase, sur une pause ≥ 0,3 s, et — Whisper rendant parfois un seul bloc sans
// ponctuation — avant un mot à majuscule initiale qui ne suit pas une virgule (heuristique signalée : à relire).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type SentenceCut, splitSentences } from "../src/editor/sentences.ts";
import { doubtfulPassages } from "../src/editor/transcript.ts";

export type Word = { id: string; text: string; start: number; end: number; confidence?: number | null; timing?: string };
export type Segment = { id: string; start: number; end: number; firstWordId: string; lastWordId: string; text: string; cut: SentenceCut; words: number };

/** Même découpage que le moteur (src/editor/sentences.ts), numéroté S01, S02… */
export const segmentWords = (words: Word[]): Segment[] =>
  splitSentences(words).map((s, i) => ({
    id: `S${String(i + 1).padStart(2, "0")}`,
    start: s.start,
    end: s.end,
    firstWordId: s.words[0].id,
    lastWordId: s.words[s.words.length - 1].id,
    text: s.words.map((w) => w.text).join(" "),
    cut: s.cut,
    words: s.words.length,
  }));

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) {
    console.error("Usage : node --no-warnings scripts/studio-segments.ts <id-projet>   (dossier workspace/projects/<id>/)");
    process.exit(2);
  }
  let t: { words: Word[]; model?: string; warnings?: string[]; edited?: boolean };
  try {
    t = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "..", "workspace", "projects", id, "transcript.json"), "utf8"));
  } catch {
    console.error(`Transcription introuvable : workspace/projects/${id}/transcript.json (transcrire d'abord dans l'éditeur).`);
    process.exit(1);
  }
  const segs = segmentWords(t.words);
  console.log(`Projet ${id} — ${t.words.length} mots, ${segs.length} segments. Transcription relue : ${t.edited ? "oui" : "NON (corriger avant de choisir les inserts)"}`);
  for (const w of t.warnings ?? []) console.log(`Avertissement : ${w}`);
  const doubt = doubtfulPassages(t.words.map((w) => ({ ...w, confidence: w.confidence ?? null })));
  const measured = t.words.some((w) => typeof w.confidence === "number");
  if (!measured) console.log("Confiance des mots : non mesurée (transcription antérieure à « -ojf ») — relire tout le texte.");
  else if (doubt.length) {
    console.log(`Passages à vérifier (confiance < seuil) : ${doubt.length}`);
    for (const d of doubt) console.log(`  - ${fmt(d.start)} « ${d.text} » (mots \`${d.firstWordId}\` → \`${d.lastWordId}\`, confiance min ${d.minConfidence})`);
  } else console.log("Passages à vérifier : aucun sous le seuil de confiance.");
  const heur = segs.filter((s) => s.cut === "majuscule").length;
  if (heur) console.log(`${heur} coupe(s) devinée(s) sur une majuscule (pas de ponctuation) : relire les limites des segments.`);
  console.log("\n| Segment | Début | Fin | Premier mot | Dernier mot | Coupe | Texte |\n|---|---|---|---|---|---|---|");
  for (const s of segs) console.log(`| ${s.id} | ${fmt(s.start)} | ${fmt(s.end)} | \`${s.firstWordId}\` | \`${s.lastWordId}\` | ${s.cut} | ${s.text.replace(/\|/g, "/")} |`);
}
