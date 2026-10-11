/* global process, URL */
// Processus de rendu Remotion, lancé par le serveur de l'éditeur (child_process.fork).
// Il reçoit une commande par IPC, envoie sa progression par IPC et peut être annulé proprement.
// Séparé du serveur Next.js : un rendu long ou un plantage de Chrome ne bloque pas l'interface.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { makeCancelSignal, renderMedia, selectComposition } from "@remotion/renderer";
import { webpackOverride } from "../src/remotion/webpack-override.mjs";

const send = (msg) => process.send?.(msg);
const { cancelSignal, cancel } = makeCancelSignal();
let cancelled = false;

process.on("message", (msg) => {
  if (msg?.type === "cancel") {
    cancelled = true;
    cancel();
  } else if (msg?.type === "render") {
    run(msg.payload).then(
      (result) => {
        send({ type: "done", result });
        process.exit(0);
      },
      (err) => {
        send({ type: cancelled ? "cancelled" : "error", message: err?.message ?? String(err), stack: err?.stack });
        process.exit(cancelled ? 0 : 1);
      },
    );
  }
});

const MIME = {
  ".mp4": "video/mp4", ".mov": "video/quicktime", ".m4v": "video/mp4", ".webm": "video/webm", ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".flac": "audio/flac",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
};

/** Serveur de fichiers local (127.0.0.1 uniquement) avec requêtes partielles, pour la vidéo source et les médias. */
const startMediaServer = (roots) =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      // La page de rendu (autre port) lit certains médias avec fetch() (animations Lottie) :
      // autorisation CORS nécessaire. Le serveur n'écoute que sur 127.0.0.1 et ne sert que deux dossiers.
      res.setHeader("Access-Control-Allow-Origin", "*");
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "Access-Control-Allow-Headers": "Range", "Access-Control-Allow-Methods": "GET, HEAD" }).end();
        return;
      }
      try {
        const url = new URL(req.url, "http://localhost");
        const [, rootKey, ...rest] = url.pathname.split("/");
        const base = roots[rootKey];
        const rel = decodeURIComponent(rest.join("/"));
        const file = base ? path.resolve(base, rel) : null;
        if (!file || path.relative(base, file).startsWith("..") || !existsSync(file) || !statSync(file).isFile()) {
          res.writeHead(404).end();
          return;
        }
        const size = statSync(file).size;
        const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
        const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? "");
        if (range) {
          const start = range[1] ? Number(range[1]) : size - Number(range[2]);
          const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
          res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
          createReadStream(file, { start, end }).pipe(res);
        } else {
          res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes" });
          createReadStream(file).pipe(res);
        }
      } catch {
        res.writeHead(500).end();
      }
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });

/** Signature des sources : on ne refait le bundle que si un fichier de src/ a changé. */
const sourceSignature = (dir) => {
  const h = createHash("sha1");
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = path.join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else h.update(`${p}:${st.size}:${st.mtimeMs}`);
    }
  };
  walk(dir);
  return h.digest("hex");
};

const getBundle = async (root, cacheDir) => {
  const sig = sourceSignature(path.join(root, "src"));
  const metaFile = path.join(cacheDir, "bundle-meta.json");
  if (existsSync(metaFile)) {
    const meta = JSON.parse(readFileSync(metaFile, "utf8"));
    if (meta.sig === sig && existsSync(path.join(meta.dir, "index.html"))) return meta.dir;
  }
  send({ type: "progress", stage: "bundle", progress: 0, message: "Préparation du moteur de rendu (première fois ou code modifié)…" });
  const emptyPublic = path.join(cacheDir, "public-vide");
  mkdirSync(emptyPublic, { recursive: true });
  const dir = await bundle({
    entryPoint: path.join(root, "src", "remotion", "index.ts"),
    outDir: path.join(cacheDir, `bundle-${sig.slice(0, 10)}`),
    publicDir: emptyPublic, // les médias passent par le serveur local, inutile de copier public/
    rspack: true,
    webpackOverride,
    rspackOverride: webpackOverride,
    onProgress: (p) => send({ type: "progress", stage: "bundle", progress: p / 100, message: "Préparation du moteur de rendu…" }),
  });
  writeFileSync(metaFile, JSON.stringify({ sig, dir }));
  return dir;
};

const run = async (p) => {
  const server = await startMediaServer({ p: p.projectDir, b: p.publicDir });
  const port = server.address().port;
  try {
    const serveUrl = await getBundle(p.root, p.cacheDir);
    if (cancelled) throw new Error("Rendu annulé.");
    const inputProps = { plan: p.plan, media: { project: `http://127.0.0.1:${port}/p/`, builtin: `http://127.0.0.1:${port}/b/` } };
    const composition = await selectComposition({ serveUrl, id: "AutoEdit", inputProps, logLevel: "warn" });
    send({ type: "progress", stage: "render", progress: 0, message: "Rendu des images…" });
    const started = Date.now();
    await renderMedia({
      serveUrl,
      composition,
      inputProps,
      codec: "h264",
      audioCodec: "aac",
      audioBitrate: p.audioBitrate,
      crf: p.crf,
      x264Preset: p.x264Preset,
      pixelFormat: "yuv420p",
      colorSpace: "bt709",
      imageFormat: "jpeg",
      jpegQuality: 90,
      scale: p.scale,
      concurrency: p.concurrency,
      outputLocation: p.output,
      overwrite: false, // ne jamais écraser un fichier existant
      enforceAudioTrack: true,
      cancelSignal,
      frameRange: p.frameRange ?? null,
      logLevel: p.logLevel ?? "warn",
      timeoutInMilliseconds: 120000,
      onProgress: ({ progress, renderedFrames, encodedFrames, stitchStage }) =>
        send({
          type: "progress",
          stage: "render",
          progress,
          renderedFrames,
          encodedFrames,
          stitchStage,
          message:
            renderedFrames < composition.durationInFrames
              ? `Images rendues : ${renderedFrames}/${composition.durationInFrames}`
              : stitchStage === "muxing"
                ? "Assemblage audio et vidéo…"
                : `Encodage : ${encodedFrames}/${composition.durationInFrames} images`,
        }),
    });
    return { output: p.output, frames: composition.durationInFrames, elapsedMs: Date.now() - started };
  } finally {
    server.close();
  }
};

send({ type: "ready" });
