import type { QcIssue } from "../editor/qc-captions.ts";
import { measureLoudness, verifyExport } from "./media.ts";
import { runProcess } from "./proc.ts";
import { toolPaths } from "./tools.ts";

export type VideoQcExpected = {
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  /** Sonie visée (LUFS). Sans valeur, la sonie est mesurée mais pas jugée. */
  targetLufs?: number;
  /** Crête vraie maximale (dBTP). */
  truePeakMaxDb?: number;
};

export type Interval = { start: number; end: number };

export type VideoQcReport = {
  ok: boolean;
  issues: QcIssue[];
  metrics: { fps: number | null; black: Interval[]; frozen: Interval[]; silences: Interval[]; loudness: { integratedLufs: number; truePeakDb: number; lraLu: number } | null };
};

/** `black_start:0 black_end:1.2 black_duration:1.2` (filtre blackdetect, sortie sur stderr). */
export const parseBlackDetect = (stderr: string): Interval[] =>
  [...stderr.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => ({ start: Number(m[1]), end: Number(m[2]) }));

/** `freeze_start: 3.2` puis `freeze_duration: 2.1` (filtre freezedetect). Un gel non terminé court jusqu'à la fin. */
export const parseFreezeDetect = (stderr: string, totalSec: number): Interval[] => {
  const out: Interval[] = [];
  let start: number | null = null;
  for (const line of stderr.split(/\r?\n/)) {
    const s = /freeze_start:\s*([\d.]+)/.exec(line);
    if (s) start = Number(s[1]);
    const e = /freeze_end:\s*([\d.]+)/.exec(line);
    if (e && start !== null) {
      out.push({ start, end: Number(e[1]) });
      start = null;
    }
  }
  if (start !== null) out.push({ start, end: totalSec });
  return out;
};

/** `silence_start: 2` / `silence_end: 4.5` (filtre silencedetect). Un silence non terminé court jusqu'à la fin. */
export const parseSilences = (stderr: string, totalSec: number): Interval[] => {
  const out: Interval[] = [];
  let start: number | null = null;
  for (const line of stderr.split(/\r?\n/)) {
    const s = /silence_start:\s*(-?[\d.]+)/.exec(line);
    if (s) start = Math.max(0, Number(s[1]));
    const e = /silence_end:\s*(-?[\d.]+)/.exec(line);
    if (e && start !== null) {
      out.push({ start, end: Number(e[1]) });
      start = null;
    }
  }
  if (start !== null) out.push({ start, end: totalSec });
  return out;
};

const fpsOf = async (file: string): Promise<number | null> => {
  const r = await runProcess(toolPaths().ffprobe, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=avg_frame_rate", "-of", "csv=p=0", file], { keepBytes: 2_000 });
  const m = /^(\d+)\/(\d+)/.exec(r.stdout.trim());
  return m && Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : null;
};

/**
 * Contrôle qualité d'un MP4 exporté (lecture seule, aucune écoute). Réutilise `verifyExport` (codec, dimensions,
 * pistes, durée, écart audio/vidéo) puis ajoute : cadence, image noire, images figées, silences longs, sonie.
 * Les erreurs bloquent la livraison ; les avertissements demandent un regard humain (un plan fixe voulu est « figé »).
 */
export const qcVideo = async (file: string, e: VideoQcExpected, signal?: AbortSignal, opts: { skipBase?: boolean } = {}): Promise<VideoQcReport> => {
  const issues: QcIssue[] = [];
  // skipBase : l'appelant (pipeline d'export) a déjà fait verifyExport et mesuré la sonie ; on n'ajoute que le complément.
  const total = opts.skipBase
    ? e.durationSec
    : await (async () => {
        const base = await verifyExport(file, { width: e.width, height: e.height, durationSec: e.durationSec, fps: e.fps, expectAudio: true });
        for (const p of base.problems) issues.push({ level: "erreur", where: "fichier", message: p });
        return base.durationSec;
      })();
  const ff = toolPaths().ffmpeg;

  const fps = await fpsOf(file);
  if (fps !== null && Math.abs(fps - e.fps) > 0.05) issues.push({ level: "erreur", where: "fichier", message: `${fps.toFixed(2)} i/s au lieu de ${e.fps}` });

  const v = await runProcess(ff, ["-hide_banner", "-nostats", "-i", file, "-an", "-vf", "blackdetect=d=0.1:pic_th=0.98,freezedetect=n=-60dB:d=2", "-f", "null", "-"], { signal, keepBytes: 500_000 });
  const black = parseBlackDetect(v.stderr);
  const frozen = parseFreezeDetect(v.stderr, total);
  for (const b of black) {
    if (b.start < 0.05) issues.push({ level: "erreur", where: "début", message: `image noire de 0 s à ${b.end.toFixed(2)} s (la première image sert de miniature)` });
    else issues.push({ level: "avertissement", where: `${b.start.toFixed(2)} s`, message: `image noire pendant ${(b.end - b.start).toFixed(2)} s` });
  }
  for (const f of frozen) issues.push({ level: "avertissement", where: `${f.start.toFixed(2)} s`, message: `image figée pendant ${(f.end - f.start).toFixed(2)} s (normal pour un plan fixe voulu)` });

  const a = await runProcess(ff, ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "silencedetect=noise=-50dB:d=1.5", "-f", "null", "-"], { signal, keepBytes: 500_000 });
  const silences = parseSilences(a.stderr, total);
  for (const s of silences) issues.push({ level: "avertissement", where: `${s.start.toFixed(2)} s`, message: `silence de ${(s.end - s.start).toFixed(2)} s dans l'export` });

  const loudness = opts.skipBase ? null : await measureLoudness(file, signal);
  if (opts.skipBase) {
    // sonie déjà mesurée et jugée par le pipeline
  } else if (!loudness) issues.push({ level: "avertissement", where: "audio", message: "sonie non mesurable" });
  else {
    const tp = e.truePeakMaxDb ?? -1;
    if (loudness.truePeakDb > tp + 0.5) issues.push({ level: "erreur", where: "audio", message: `crête vraie ${loudness.truePeakDb} dBTP (maximum ${tp} dBTP)` });
    if (e.targetLufs !== undefined && Math.abs(loudness.integratedLufs - e.targetLufs) > 2) issues.push({ level: "avertissement", where: "audio", message: `sonie ${loudness.integratedLufs} LUFS (cible ${e.targetLufs} LUFS)` });
  }
  return { ok: !issues.some((i) => i.level === "erreur"), issues, metrics: { fps, black, frozen, silences, loudness } };
};
