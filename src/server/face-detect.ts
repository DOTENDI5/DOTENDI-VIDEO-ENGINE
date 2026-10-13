import { spawn } from "node:child_process";
import type { FaceTrackInput } from "../editor/face.ts";
import { FACE_DETECTOR_ID, FACE_FPS, FACE_MIN_SCORE, FACE_NMS_IOU, decodeYunet, fitInput, nms, pickMainFace, toSample } from "../editor/face-detect-decode.ts";
import type { MediaInfo } from "../editor/types.ts";
import { UserError } from "./paths.ts";
import { toolPaths } from "./tools.ts";

type Ort = typeof import("onnxruntime-node");

/** Chargement à la demande : sans le module natif, le reste de l'éditeur fonctionne. */
const loadOrt = async (onLog: (m: string) => Promise<void>): Promise<Ort> => {
  try {
    const m = (await import("onnxruntime-node")) as Ort & { default?: Ort };
    return m.default ?? m;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await onLog(`onnxruntime-node indisponible : ${msg}`);
    throw new UserError(`Moteur de détection (onnxruntime-node) impossible à charger : ${msg}`);
  }
};

/** Taille d'entrée fixe du modèle ([1, 3, H, W]), ou null si elle est dynamique. */
const fixedSize = (session: { inputMetadata: readonly unknown[] }) => {
  const shape = (session.inputMetadata[0] as { shape?: readonly (number | string)[] } | undefined)?.shape ?? [];
  const n = (v: number | string | undefined) => (typeof v === "number" && v > 0 ? v : null);
  return { fixedW: n(shape[3]), fixedH: n(shape[2]) };
};

/**
 * Détection du visage en local : FFmpeg envoie 5 images/s réduites (BGR brut) dans un tube, YuNet
 * les analyse une par une. Rien ne quitte le PC. Renvoie null si l'analyse est annulée.
 */
export const detectFaces = async (o: { input: string; info: MediaInfo; modelPath: string; signal: AbortSignal; onProgress: (p: number) => void; onLog: (m: string) => Promise<void> }): Promise<FaceTrackInput | null> => {
  const ort = await loadOrt(o.onLog);
  const session = await ort.InferenceSession.create(o.modelPath);
  // Vidéo de téléphone tournée : FFmpeg applique la rotation, on raisonne donc sur l'image affichée.
  const turned = Math.abs(o.info.rotation) % 180 === 90;
  const displayW = turned ? o.info.height : o.info.width;
  const displayH = turned ? o.info.width : o.info.height;
  const fit = fitInput(displayW, displayH, fixedSize(session));
  const frameBytes = fit.frameW * fit.frameH * 3;
  const expected = Math.max(1, Math.ceil(o.info.durationSec * FACE_FPS));
  await o.onLog(`détection : image analysée ${fit.frameW}×${fit.frameH}, entrée du modèle ${fit.inputW}×${fit.inputH}, ${FACE_FPS} images/s (environ ${expected} images)`);

  const args = ["-v", "error", "-i", o.input, "-map", "0:v:0", "-vf", `fps=${FACE_FPS},scale=${fit.frameW}:${fit.frameH}`, "-f", "rawvideo", "-pix_fmt", "bgr24", "pipe:1"];
  // Sortie binaire : pas de runProcess (qui décode en UTF-8). Toujours sans shell.
  const child = spawn(toolPaths().ffmpeg, args, { shell: false, windowsHide: true });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (d: string) => (stderr = (stderr + d).slice(-4000)));
  const exited = new Promise<number | null>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });
  const onAbort = () => child.kill();
  o.signal.addEventListener("abort", onAbort, { once: true });

  const plane = fit.inputW * fit.inputH;
  const tensorData = new Float32Array(3 * plane); // zéros = complétion en bas et à droite
  const samples: FaceTrackInput["samples"] = [];
  // Une image complète est reconstituée ici à partir des morceaux du tube (taille quelconque).
  const frame = new Uint8Array(frameBytes);
  let filled = 0;
  try {
    // La boucle « for await » met le flux en pause pendant l'inférence : une image à la fois.
    for await (const chunk of child.stdout as AsyncIterable<Uint8Array>) {
      for (let at = 0; at < chunk.length; ) {
        const n = Math.min(frameBytes - filled, chunk.length - at);
        frame.set(chunk.subarray(at, at + n), filled);
        filled += n;
        at += n;
        if (filled < frameBytes) break;
        filled = 0;
        if (o.signal.aborted) return null;
        // BGR entrelacé → NCHW (B, G, R), valeurs 0..255 comme cv::dnn::blobFromImage.
        for (let y = 0; y < fit.frameH; y++) {
          for (let x = 0; x < fit.frameW; x++) {
            const src = (y * fit.frameW + x) * 3;
            const dst = y * fit.inputW + x;
            tensorData[dst] = frame[src];
            tensorData[plane + dst] = frame[src + 1];
            tensorData[2 * plane + dst] = frame[src + 2];
          }
        }
        const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", tensorData, [1, 3, fit.inputH, fit.inputW]) });
        const boxes = nms(decodeYunet(out as Parameters<typeof decodeYunet>[0], fit, FACE_MIN_SCORE), FACE_NMS_IOU);
        samples.push(toSample(pickMainFace(boxes), samples.length / FACE_FPS, fit));
        o.onProgress(Math.min(0.99, samples.length / expected));
      }
    }
    const code = await exited;
    if (o.signal.aborted) return null;
    if (code !== 0) throw new Error(`FFmpeg a échoué pendant la détection du visage : ${stderr.trim().split(/\r?\n/).slice(-3).join(" | ") || `code ${code}`}`);
    if (!samples.length) throw new UserError("Pas de piste vidéo : rien à analyser.");
    return { source: "auto", detector: FACE_DETECTOR_ID, samples };
  } finally {
    o.signal.removeEventListener("abort", onAbort);
    if (child.exitCode === null) child.kill();
    await session.release().catch(() => undefined);
  }
};
