// Transcription d'un projet DOTENDI découpée en segments horodatés, avec les identifiants de mots nécessaires pour
// caler une scène (fromWordId / toWordId / itemWordIds). Lecture seule : rien n'est modifié.
//   node --no-warnings scripts/studio-segments.ts <id-projet>
// Coupe sur la ponctuation de fin de phrase, sur une pause ≥ 0,3 s, et — Whisper rendant parfois un seul bloc sans
// ponctuation — avant un mot à majuscule initiale qui ne suit pas une virgule (heuristique signalée : à relire).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type Word = { id: string; text: string; start: number; end: number };
export type Segment = { id: string; start: number; end: number; firstWordId: string; lastWordId: string; text: string; cut: "ponctuation" | "pause" | "majuscule" | "fin"; words: number };

const PAUSE_SEC = 0.3;
const SENTENCE_END = /[.!?…]["»)]?$/;
/** Mot qui commence par une majuscule (lettre accentuée comprise) ; « DR » et autres sigles ne coupent pas. */
const capitalStart = (w: string) => /^[A-ZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸ][a-zà-ÿ'’-]/.test(w);

export const segmentWords = (words: Word[]): Segment[] => {
  const out: Segment[] = [];
  let cur: Word[] = [];
  const close = (cut: Segment["cut"]) => {
    if (!cur.length) return;
    out.push({ id: `S${String(out.length + 1).padStart(2, "0")}`, start: cur[0].start, end: cur[cur.length - 1].end, firstWordId: cur[0].id, lastWordId: cur[cur.length - 1].id, text: cur.map((w) => w.text).join(" "), cut, words: cur.length });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (prev && cur.length) {
      if (w.start - prev.end >= PAUSE_SEC) close("pause");
      // Pas de coupe après une virgule ni après un sigle (« DR Studio », « SARL Ndiaye »).
      else if (capitalStart(w.text) && !/,$/.test(prev.text) && !/^[A-Z]{2,}$/.test(prev.text)) close("majuscule");
    }
    cur.push(w);
    if (SENTENCE_END.test(w.text)) close("ponctuation");
  });
  close("fin");
  return out;
};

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
  const heur = segs.filter((s) => s.cut === "majuscule").length;
  if (heur) console.log(`${heur} coupe(s) devinée(s) sur une majuscule (pas de ponctuation) : relire les limites des segments.`);
  console.log("\n| Segment | Début | Fin | Premier mot | Dernier mot | Coupe | Texte |\n|---|---|---|---|---|---|---|");
  for (const s of segs) console.log(`| ${s.id} | ${fmt(s.start)} | ${fmt(s.end)} | \`${s.firstWordId}\` | \`${s.lastWordId}\` | ${s.cut} | ${s.text.replace(/\|/g, "/")} |`);
}
