import { buildSegments, editWord, parseSrt, parseWhisperJson, sanitizeWords } from "../../../../../../editor/transcript.ts";
import type { Transcript, Word } from "../../../../../../editor/types.ts";
import { handle, ok } from "../../../../../../server/http.ts";
import { UserError } from "../../../../../../server/paths.ts";
import { loadProject, log, readTranscript, saveProject, writeTranscript } from "../../../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const save = async (id: string, t: Transcript, what: string, imported = false) => {
  await writeTranscript(id, t);
  const p = await loadProject(id);
  p.transcriptAt = new Date().toISOString();
  // Un import remplace la transcription Whisper : le cache (paramètres Whisper) ne la décrit plus.
  if (imported) p.transcriptRequest = null;
  await saveProject(p);
  await log(id, `transcription : ${what}`);
  return ok(t);
};

/** Import : { srt: "..." } (SRT/VTT) ou { whisperJson: {...} } (sortie whisper.cpp). */
export const PUT = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    await loadProject(id);
    const body = (await req.json()) as { srt?: string; whisperJson?: unknown };
    if (typeof body.srt === "string") return save(id, parseSrt(body.srt), "import SRT/VTT", true);
    if (body.whisperJson) return save(id, parseWhisperJson(body.whisperJson), "import JSON whisper", true);
    throw new UserError("Contenu de transcription manquant.");
  });

/** Correction : { wordId, text?, start?, end? } ou { words: Word[] } pour tout remplacer. */
export const PATCH = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const { id } = await params;
    const current = await readTranscript(id);
    if (!current) throw new UserError("Aucune transcription à corriger.", 404);
    const body = (await req.json()) as { wordId?: string; text?: string; start?: number; end?: number; words?: Word[] };
    if (Array.isArray(body.words)) {
      const words = sanitizeWords(body.words.filter((w) => w && typeof w.text === "string" && Number.isFinite(w.start) && Number.isFinite(w.end)));
      return save(id, { ...current, words, segments: buildSegments(words), edited: true }, "remplacement des mots");
    }
    if (!body.wordId) throw new UserError("Mot à corriger non précisé.");
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
    return save(id, editWord(current, body.wordId, { text: body.text, start: num(body.start), end: num(body.end) }), `correction du mot ${body.wordId}`);
  });
