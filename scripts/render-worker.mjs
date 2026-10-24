/* global process, URL, setTimeout */
// Processus de rendu Remotion, lancé par le serveur de l'éditeur (child_process.fork).
// Il reçoit une commande par IPC, envoie sa progression par IPC et peut être annulé proprement.
// Séparé du serveur Next.js : un rendu long ou un plantage de Chrome ne bloque pas l'interface.
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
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
  // Sans type explicite, un logo SVG part en application/octet-stream et Chrome refuse de le décoder (constaté le
  // 24/10 sur le monogramme DR STUDIO : « The source image cannot be decoded »).
  ".svg": "image/svg+xml",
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

// ---------- Dossiers temporaires de Remotion ----------
// Chaque rendu crée un dossier remotion-v<version>-assets<aléatoire> dans le dossier temporaire. Remotion le supprime à la fin, mais
// sous Windows un fichier encore ouvert (Chrome, FFmpeg) fait échouer cette suppression SANS erreur :
// 86 dossiers (3,1 Go) s'étaient accumulés en deux jours. On supprime donc nous-mêmes les dossiers
// créés PENDANT ce rendu (jamais ceux d'un autre programme Remotion déjà présents avant), avec des
// essais répétés ; ceux qui résistent sont notés et retentés au rendu suivant.
const TEMP_DIR_RE = /^remotion-v[0-9.]+-assets/;
const tempDirs = () => {
  try {
    return readdirSync(os.tmpdir()).filter((n) => TEMP_DIR_RE.test(n));
  } catch {
    return [];
  }
};
const ledgerFile = (cacheDir) => path.join(cacheDir, "dossiers-temporaires-restants.json");
const readLedger = (cacheDir) => {
  try {
    const v = JSON.parse(readFileSync(ledgerFile(cacheDir), "utf8"));
    return Array.isArray(v) ? v.filter((n) => typeof n === "string" && TEMP_DIR_RE.test(n)) : [];
  } catch {
    return [];
  }
};
const removeTempDirs = async (names) => {
  const left = [];
  let removed = 0;
  for (const name of names) {
    const dir = path.join(os.tmpdir(), name);
    for (let i = 0; i < 6 && existsSync(dir); i++) {
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 2, retryDelay: 200 });
      } catch {
        // fichier encore verrouillé : nouvel essai après une courte pause
      }
      if (existsSync(dir)) await new Promise((r) => setTimeout(r, 500));
    }
    if (existsSync(dir)) left.push(name);
    else removed++;
  }
  return { removed, left };
};

/** Compositions que le worker accepte d'exporter (identifiant reçu par IPC, jamais libre). */
const EXPORTABLE = new Set(["AutoEdit", "MotionPreset", "StingProduit", "ShowreelBoucleSousImages"]);

const run = async (p) => {
  // Restes d'un rendu précédent (créés par CE logiciel, notés dans le journal des dossiers).
  const leftovers = await removeTempDirs(readLedger(p.cacheDir));
  const before = new Set(tempDirs());
  const server = await startMediaServer({ p: p.projectDir, b: p.publicDir });
  const port = server.address().port;
  try {
    const serveUrl = await getBundle(p.root, p.cacheDir);
    if (cancelled) throw new Error("Rendu annulé.");
    // Composition rendue : AutoEdit par défaut (montage) ; sinon une composition de la Motion Library, liste fermée.
    const compositionId = p.compositionId ?? "AutoEdit";
    if (!EXPORTABLE.has(compositionId)) throw new Error(`Composition non exportable : ${compositionId}.`);
    const inputProps = { plan: p.plan, ...(p.texts ? { texts: p.texts } : {}), media: { project: `http://127.0.0.1:${port}/p/`, builtin: `http://127.0.0.1:${port}/b/` } };
    const composition = await selectComposition({ serveUrl, id: compositionId, inputProps, logLevel: "warn" });
    send({ type: "progress", stage: "render", progress: 0, message: "Rendu des images…" });
    const started = Date.now();
    await renderMedia({
      serveUrl,
      composition,
      inputProps,
      codec: "h264",
      // "pcm-16" (fichier .mov) : audio non compressé, encodé ensuite en AAC par le serveur. L'AAC de Remotion (ADTS)
      // ne signale pas le préambule de l'encodeur : le son du MP4 arrivait 43 ms en retard sur l'image.
      audioCodec: p.audioCodec ?? "aac",
      audioBitrate: p.audioCodec === "pcm-16" ? null : p.audioBitrate,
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
    const created = tempDirs().filter((n) => !before.has(n));
    const r = await removeTempDirs(created);
    const pending = [...leftovers.left, ...r.left];
    try {
      mkdirSync(p.cacheDir, { recursive: true });
      writeFileSync(ledgerFile(p.cacheDir), JSON.stringify(pending));
    } catch {
      // journal non écrit : les restes seront seulement signalés
    }
    send({ type: "log", message: `dossiers temporaires Remotion supprimés : ${r.removed + leftovers.removed}${pending.length ? `, ${pending.length} encore verrouillé(s), retentés au prochain rendu` : ""}` });
  }
};

send({ type: "ready" });
