import { handle, ok } from "../../../../server/http.ts";
import { checkTools } from "../../../../server/tools.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** État des outils externes (FFmpeg, FFprobe, whisper.cpp, modèle). */
export const GET = (req: Request) => handle(async () => ok(await checkTools(new URL(req.url).searchParams.has("refresh"))));
