import { createReadStream, statSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { UserError } from "./paths.ts";

export const ok = (data: unknown, status = 200) => Response.json({ ok: true, data }, { status });

/** Erreur → réponse JSON. Les erreurs utilisateur gardent leur message ; les autres aussi, mais en 500. */
export const fail = (err: unknown) => {
  if (err instanceof UserError) return Response.json({ ok: false, error: err.message }, { status: err.status });
  const message = err instanceof Error ? err.message : String(err);
  console.error("[editor]", err);
  return Response.json({ ok: false, error: message || "Erreur interne." }, { status: 500 });
};

export const handle = async (fn: () => Promise<Response>) => {
  try {
    return await fn();
  } catch (err) {
    return fail(err);
  }
};

const MIME: Record<string, string> = {
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".m4v": "video/mp4", ".webm": "video/webm", ".mkv": "video/x-matroska", ".avi": "video/x-msvideo",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".flac": "audio/flac",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".json": "application/json",
};

/** Envoie un fichier en flux, avec prise en charge des requêtes partielles (lecture vidéo). */
export const sendFile = (req: Request, file: string, downloadName?: string) => {
  const size = statSync(file).size;
  const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  if (downloadName) headers["Content-Disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`;
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
  }
  const stream = Readable.toWeb(createReadStream(file)) as ReadableStream;
  return new Response(stream, { status: 200, headers: { ...headers, "Content-Length": String(size) } });
};

/** Nom de fichier transmis par l'interface (en-tête encodé, pour les accents). */
export const headerFileName = (req: Request) => {
  const raw = req.headers.get("x-file-name");
  if (!raw) throw new UserError("Nom de fichier manquant.");
  return decodeURIComponent(raw);
};
