import { stat } from "node:fs/promises";
import { parseSilenceDetect } from "../editor/silence.ts";
import type { Interval, MediaInfo } from "../editor/types.ts";
import { UserError } from "./paths.ts";
import { runProcess } from "./proc.ts";
import { toolPaths } from "./tools.ts";

type ProbeStream = {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  r_frame_rate?: string;
  sample_rate?: string;
  channels?: number;
  duration?: string;
  tags?: { rotate?: string };
  side_data_list?: { rotation?: number }[];
  pix_fmt?: string;
  color_space?: string;
  color_transfer?: string;
  color_primaries?: string;
  color_range?: string;
  bits_per_raw_sample?: string;
};
type ProbeJson = { streams?: ProbeStream[]; format?: { duration?: string; format_name?: string; size?: string } };

const rate = (r?: string) => {
  if (!r) return 0;
  const [a, b] = r.split("/").map(Number);
  return b ? a / b : a || 0;
};

export const ffprobeJson = async (file: string, signal?: AbortSignal): Promise<ProbeJson> => {
  const r = await runProcess(
    toolPaths().ffprobe,
    ["-v", "error", "-show_entries", "format=duration,format_name,size:stream=codec_type,codec_name,width,height,avg_frame_rate,r_frame_rate,sample_rate,channels,duration,pix_fmt,color_space,color_transfer,color_primaries,color_range,bits_per_raw_sample:stream_tags=rotate:stream_side_data=rotation", "-of", "json", file],
    { signal },
  );
  if (r.code !== 0) {
    // Message court pour l'utilisateur (sans le chemin interne) ; le détail complet reste dans l'erreur.
    const last = (r.stderr.trim().split("\n").pop() ?? "").replace(/^.*?:\s(?=[A-Z])/, "");
    throw new UserError(`Vidéo illisible (fichier corrompu, incomplet ou format non reconnu). Détail : ${last || "inconnu"}`);
  }
  return JSON.parse(r.stdout) as ProbeJson;
};

/** Analyse d'un fichier vidéo : durée, dimensions, fréquence d'images, pistes. */
/** Durée d'un fichier audio ou vidéo (s), ou null si illisible. probeMedia exige une piste vidéo. */
export const probeDuration = async (file: string): Promise<number | null> => {
  try {
    const d = Number((await ffprobeJson(file)).format?.duration);
    return d > 0 ? d : null;
  } catch {
    return null;
  }
};

export const probeMedia = async (file: string): Promise<MediaInfo> => {
  const j = await ffprobeJson(file);
  const v = j.streams?.find((s) => s.codec_type === "video");
  const a = j.streams?.find((s) => s.codec_type === "audio");
  if (!v) throw new UserError("Ce fichier ne contient pas de piste vidéo.");
  const durationSec = Number(j.format?.duration ?? v.duration ?? 0);
  if (!(durationSec > 0)) throw new UserError("Durée de la vidéo illisible (fichier incomplet ou corrompu ?).");
  const fps = rate(v.avg_frame_rate) || rate(v.r_frame_rate);
  const rotation = Number(v.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? v.tags?.rotate ?? 0);
  const size = (await stat(file)).size;
  return {
    durationSec,
    width: v.width ?? 0,
    height: v.height ?? 0,
    fps: Math.round(fps * 1000) / 1000,
    videoCodec: v.codec_name ?? "inconnu",
    hasAudio: Boolean(a),
    audioCodec: a?.codec_name ?? null,
    sampleRate: a?.sample_rate ? Number(a.sample_rate) : null,
    channels: a?.channels ?? null,
    sizeBytes: size,
    formatName: j.format?.format_name ?? "inconnu",
    rotation,
    color: {
      pixFmt: v.pix_fmt ?? null,
      space: v.color_space ?? null,
      transfer: v.color_transfer ?? null,
      primaries: v.color_primaries ?? null,
      range: v.color_range ?? null,
      // Profondeur : champ explicite, sinon déduite du format de pixels (ex. yuv420p10le → 10).
      bitDepth: v.bits_per_raw_sample ? Number(v.bits_per_raw_sample) : /p(\d{2})(le|be)$/.test(v.pix_fmt ?? "") ? Number(/p(\d{2})(le|be)$/.exec(v.pix_fmt ?? "")![1]) : 8,
      hdr: /smpte2084|arib-std-b67/.test(v.color_transfer ?? ""),
    },
  };
};

/** Extrait l'audio en WAV 16 kHz mono (format attendu par Whisper). La source n'est pas modifiée. */
export const extractSpeechWav = async (input: string, output: string, signal?: AbortSignal) => {
  const r = await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", output], { signal });
  if (r.cancelled) return false;
  if (r.code !== 0) throw new Error(`Extraction audio impossible : ${r.stderr.trim()}`);
  return true;
};

/**
 * Détecte les silences avec le filtre silencedetect de FFmpeg (audio seul, vidéo ignorée).
 * minDurationSec bas (0,1 s) : le filtrage selon les réglages se fait ensuite dans le plan,
 * sans relancer FFmpeg.
 */
export const detectSilences = async (
  input: string,
  thresholdDb: number,
  durationSec: number,
  opts: { minDurationSec?: number; signal?: AbortSignal; onProgress?: (p: number) => void } = {},
): Promise<Interval[] | null> => {
  const r = await runProcess(
    toolPaths().ffmpeg,
    ["-hide_banner", "-nostats", "-progress", "pipe:1", "-i", input, "-vn", "-af", `silencedetect=noise=${thresholdDb}dB:d=${opts.minDurationSec ?? 0.1}`, "-f", "null", "-"],
    {
      signal: opts.signal,
      onStdout: (chunk) => {
        const m = /out_time_ms=(\d+)/.exec(chunk);
        if (m && durationSec > 0) opts.onProgress?.(Math.min(1, Number(m[1]) / 1e6 / durationSec));
      },
    },
  );
  if (r.cancelled) return null;
  if (r.code !== 0) throw new Error(`Détection des silences impossible : ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
  return parseSilenceDetect(r.stderr, durationSec);
};

export type LoudnessReport = { integratedLufs: number; truePeakDb: number; lraLu: number };

/** Mesure la sonie intégrée (EBU R128) et le true peak d'un fichier. */
export const measureLoudness = async (input: string, signal?: AbortSignal): Promise<LoudnessReport | null> => {
  const r = await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-nostats", "-i", input, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"], { signal });
  if (r.cancelled || r.code !== 0) return null;
  const m = /\{[\s\S]*?"input_i"[\s\S]*?\}/.exec(r.stderr);
  if (!m) return null;
  const j = JSON.parse(m[0]) as { input_i: string; input_tp: string; input_lra: string };
  return { integratedLufs: Number(j.input_i), truePeakDb: Number(j.input_tp), lraLu: Number(j.input_lra) };
};

/**
 * Normalisation en deux passes (loudnorm linéaire) : la vidéo est copiée sans réencodage,
 * seul l'audio est retraité. Produit un NOUVEAU fichier.
 */
export const normalizeLoudness = async (input: string, output: string, targetLufs: number, truePeakDb: number, signal?: AbortSignal) => {
  const p = toolPaths();
  const first = await runProcess(p.ffmpeg, ["-hide_banner", "-nostats", "-i", input, "-vn", "-af", `loudnorm=I=${targetLufs}:TP=${truePeakDb}:LRA=11:print_format=json`, "-f", "null", "-"], { signal });
  if (first.cancelled) return false;
  const m = /\{[\s\S]*?"input_i"[\s\S]*?\}/.exec(first.stderr);
  if (!m) throw new Error("Mesure de sonie impossible (première passe loudnorm).");
  const j = JSON.parse(m[0]) as Record<string, string>;
  const filter = `loudnorm=I=${targetLufs}:TP=${truePeakDb}:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  const second = await runProcess(p.ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-map", "0", "-c:v", "copy", "-af", filter, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output], { signal });
  if (second.cancelled) return false;
  if (second.code !== 0) throw new Error(`Normalisation impossible : ${second.stderr.trim()}`);
  return true;
};

/** Marges successives du limiteur sous la crête visée : l'encodage AAC fait remonter la crête vraie (mesuré le 31/10 :
 * −1,0 dBTP pour −1,5 visé sans limiteur, −1,43 avec 0,5 dB de marge). */
export const CEILING_MARGINS_DB = [0.5, 1, 1.5] as const;

export type CeilingResult = { done: false } | { done: true; marginDb: number; loudness: LoudnessReport | null; withinTarget: boolean };

/**
 * Normalisation en deux passes puis limiteur suréchantillonné, en UN seul encodage AAC depuis la source à chaque essai
 * (aucune perte de génération). La crête vraie est MESURÉE sur le fichier encodé ; si elle dépasse l'objectif, nouvel
 * essai avec une marge plus grande. `withinTarget` faux = objectif non atteint après tous les essais (à signaler).
 */
export const normalizeWithCeiling = async (input: string, output: string, targetLufs: number, truePeakDb: number, signal?: AbortSignal): Promise<CeilingResult> => {
  const p = toolPaths();
  const first = await runProcess(p.ffmpeg, ["-hide_banner", "-nostats", "-i", input, "-vn", "-af", `loudnorm=I=${targetLufs}:TP=${truePeakDb}:LRA=11:print_format=json`, "-f", "null", "-"], { signal });
  if (first.cancelled) return { done: false };
  const m = /\{[\s\S]*?"input_i"[\s\S]*?\}/.exec(first.stderr);
  if (!m) throw new Error("Mesure de sonie impossible (première passe loudnorm).");
  const j = JSON.parse(m[0]) as Record<string, string>;
  let last: CeilingResult = { done: false };
  for (const marginDb of CEILING_MARGINS_DB) {
    const limit = Math.pow(10, (truePeakDb - marginDb) / 20).toFixed(4);
    const filter = `loudnorm=I=${targetLufs}:TP=${truePeakDb}:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=192000,alimiter=limit=${limit}:level=false:attack=5:release=50,aresample=48000`;
    const second = await runProcess(p.ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-map", "0", "-c:v", "copy", "-af", filter, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output], { signal });
    if (second.cancelled) return { done: false };
    if (second.code !== 0) throw new Error(`Normalisation impossible : ${second.stderr.trim()}`);
    const loudness = await measureLoudness(output, signal);
    last = { done: true, marginDb, loudness, withinTarget: loudness !== null && loudness.truePeakDb <= truePeakDb };
    if (last.withinTarget) return last;
  }
  return last;
};

/**
 * Limiteur anti-saturation : l'audio est suréchantillonné (×4) pour attraper les crêtes
 * inter-échantillons, limité sous l'objectif, puis ramené à 48 kHz. La vidéo est copiée telle quelle.
 */
export const limitPeaks = async (input: string, output: string, truePeakDb: number, signal?: AbortSignal) => {
  const limit = Math.pow(10, (truePeakDb - 0.3) / 20).toFixed(4);
  const r = await runProcess(
    toolPaths().ffmpeg,
    ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-map", "0", "-c:v", "copy", "-af", `aresample=192000,alimiter=limit=${limit}:level=false:attack=5:release=50,aresample=48000`, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", output],
    { signal },
  );
  if (r.cancelled) return false;
  if (r.code !== 0) throw new Error(`Limiteur impossible : ${r.stderr.trim()}`);
  return true;
};

/**
 * Encode l'audio PCM d'un rendu brut (.mov) en AAC dans un MP4, vidéo copiée sans réencodage. FFmpeg inscrit le
 * préambule de son encodeur dans le MP4 : le son reste calé sur l'image (mesuré : 0 ms au lieu de +43 ms).
 */
export const encodeAudioAac = async (input: string, output: string, bitrate: string, signal?: AbortSignal) => {
  const r = await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", input, "-map", "0", "-c:v", "copy", "-ar", "48000", "-c:a", "aac", "-b:a", bitrate, "-movflags", "+faststart", output], { signal });
  if (r.cancelled) return false;
  if (r.code !== 0) throw new Error(`Encodage audio impossible : ${r.stderr.trim()}`);
  return true;
};

export type ExportCheck = {
  ok: boolean;
  problems: string[];
  durationSec: number;
  videoDurationSec: number | null;
  audioDurationSec: number | null;
  width: number;
  height: number;
  videoCodec: string | null;
  audioCodec: string | null;
  sizeBytes: number;
};

/** Vérifie le MP4 exporté : lisible, codecs, dimensions, durée, écart audio/vidéo. */
export const verifyExport = async (file: string, expected: { width: number; height: number; durationSec: number; fps: number; expectAudio: boolean }): Promise<ExportCheck> => {
  const problems: string[] = [];
  const j = await ffprobeJson(file);
  const v = j.streams?.find((s) => s.codec_type === "video");
  const a = j.streams?.find((s) => s.codec_type === "audio");
  const durationSec = Number(j.format?.duration ?? 0);
  const vd = v?.duration ? Number(v.duration) : null;
  const ad = a?.duration ? Number(a.duration) : null;
  if (!v) problems.push("Aucune piste vidéo dans le fichier exporté.");
  if (v && v.codec_name !== "h264") problems.push(`Codec vidéo inattendu : ${v.codec_name}.`);
  if (v && (v.width !== expected.width || v.height !== expected.height)) problems.push(`Dimensions ${v.width}×${v.height} au lieu de ${expected.width}×${expected.height}.`);
  if (expected.expectAudio && !a) problems.push("Aucune piste audio dans le fichier exporté.");
  const tolerance = Math.max(0.1, 2 / expected.fps);
  if (Math.abs(durationSec - expected.durationSec) > tolerance) problems.push(`Durée ${durationSec.toFixed(2)} s au lieu de ${expected.durationSec.toFixed(2)} s.`);
  if (vd !== null && ad !== null && Math.abs(vd - ad) > 0.1) problems.push(`Écart audio/vidéo de ${Math.abs(vd - ad).toFixed(3)} s.`);
  return {
    ok: problems.length === 0,
    problems,
    durationSec,
    videoDurationSec: vd,
    audioDurationSec: ad,
    width: v?.width ?? 0,
    height: v?.height ?? 0,
    videoCodec: v?.codec_name ?? null,
    audioCodec: a?.codec_name ?? null,
    sizeBytes: (await stat(file)).size,
  };
};
