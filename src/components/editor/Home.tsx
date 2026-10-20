"use client";
import React, { useCallback, useEffect, useState } from "react";
import { type ProjectSummary, type ToolsReport, api, fmtTime, uploadFile } from "./api";
import { Badge, Button, ProgressBar } from "./ui";

const ACCEPT = ".mp4,.mov,.m4v,.mkv,.webm,.avi";

const ToolLine: React.FC<{ name: string; ok: boolean; detail: string }> = ({ name, ok, detail }) => (
  <li className="flex items-center justify-between gap-3 text-sm">
    <span className="text-zinc-300">{name}</span>
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate text-xs text-zinc-500" title={detail}>
        {detail}
      </span>
      <Badge tone={ok ? "ok" : "err"}>{ok ? "OK" : "Manquant"}</Badge>
    </span>
  </li>
);

/** Écran d'accueil : état des outils, import d'une vidéo, projets récents. */
export const Home: React.FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
  const [tools, setTools] = useState<ToolsReport | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [upload, setUpload] = useState<{ name: string; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const refresh = useCallback(async (force = false) => {
    try {
      setTools(await api.tools(force));
      setProjects(await api.projects());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const importFile = async (file: File) => {
    setError(null);
    setUpload({ name: file.name, progress: 0 });
    try {
      const res = (await uploadFile("/api/editor/projects", file, (p) => setUpload({ name: file.name, progress: p }))) as { id: string };
      onOpen(res.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUpload(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand">DOTENDI</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Montage vidéo automatique</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400">
          Importez une vidéo face caméra : l&apos;outil coupe les silences, transcrit en français, ajoute sous-titres, zooms, effets et sons, puis exporte un MP4 prêt pour Reels, TikTok et Shorts. Tout reste sur ce PC.
        </p>
        <a href="/motion" className="mt-2 inline-block text-sm text-brand underline hover:text-brand-soft">
          Motion Library : références et presets d&apos;animation →
        </a>
      </header>

      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f && !upload) void importFile(f);
          }}
          className={`flex min-h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${drag ? "border-brand bg-brand/10" : "border-white/15 bg-white/[0.02]"}`}
        >
          {upload ? (
            <div className="w-full max-w-sm">
              <p className="mb-2 truncate text-sm text-zinc-200">Import de « {upload.name} »…</p>
              <ProgressBar value={upload.progress} />
              <p className="mt-2 text-xs text-zinc-500">{upload.progress < 1 ? `${Math.round(upload.progress * 100)} %` : "Analyse du fichier…"}</p>
            </div>
          ) : (
            <>
              <p className="text-lg font-semibold text-white">Glissez une vidéo ici</p>
              <p className="mt-1 text-sm text-zinc-400">ou</p>
              <label className="mt-3 cursor-pointer rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 focus-within:ring-2 focus-within:ring-brand">
                Choisir un fichier
                <input type="file" accept={ACCEPT} className="hidden" onChange={(e) => e.target.files?.[0] && void importFile(e.target.files[0])} />
              </label>
              <p className="mt-4 text-xs text-zinc-500">MP4, MOV, M4V, MKV, WEBM, AVI. Le fichier d&apos;origine est copié, jamais modifié.</p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5">
          {tools ? (() => {
            const essentials = [tools.ffmpeg.ok, tools.ffprobe.ok, tools.whisper.ok, tools.whisperModel.ok, tools.encoders.libx264];
            const ready = essentials.every(Boolean);
            return (
              // Détails techniques repliés quand tout va bien, ouverts d'office dès qu'un outil manque.
              <details open={!ready}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span>
                    <span className="block text-sm font-semibold uppercase tracking-wider text-ink-soft">Outils</span>
                    <span className={`block text-sm ${ready ? "text-emerald-300" : "text-red-300"}`}>
                      {ready ? "✓ Tout est prêt : coupes, transcription et export fonctionnent sur ce PC." : "⚠ Un outil manque : voir le détail ci-dessous."}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-sky-300 underline">Détails</span>
                </summary>
                <ul className="mt-3 space-y-2">
                  <ToolLine name="FFmpeg" ok={tools.ffmpeg.ok} detail={tools.ffmpeg.version ?? tools.ffmpeg.message} />
                  <ToolLine name="FFprobe" ok={tools.ffprobe.ok} detail={tools.ffprobe.ok ? "OK" : tools.ffprobe.message} />
                  <ToolLine name="whisper.cpp" ok={tools.whisper.ok} detail={tools.whisper.path ?? tools.whisper.message} />
                  <ToolLine name="Modèle Whisper" ok={tools.whisperModel.ok} detail={tools.whisperModel.version ?? tools.whisperModel.message} />
                  <ToolLine name="Encodeur H.264 (CPU)" ok={tools.encoders.libx264} detail="libx264" />
                  <ToolLine name="Détection du visage (facultatif)" ok={tools.faceModel.ok} detail={tools.faceModel.version ?? tools.faceModel.message} />
                  <li className="pt-2 text-xs text-ink-muted">
                    Rendu en mode CPU (fiable). Accélérations listées par FFmpeg : {tools.hardware.join(", ") || "aucune"} — non utilisées tant qu&apos;elles ne sont pas vérifiées sur ce PC.
                  </li>
                </ul>
                <Button variant="ghost" className="mt-2" onClick={() => void refresh(true)}>
                  Revérifier
                </Button>
              </details>
            );
          })() : (
            <p className="text-sm text-ink-muted">Vérification des outils…</p>
          )}
        </div>
      </div>

      {error ? <p className="mt-6 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p> : null}

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-300">Projets récents</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-zinc-500">Aucun projet pour l&apos;instant.</p>
        ) : (
          <ul className="divide-y divide-white/5 rounded-xl border border-white/10">
            {projects.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onOpen(p.id)} className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-white/5">
                  <span className="truncate text-sm text-white">{p.name}</span>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {fmtTime(p.durationSec)} · modifié le {new Date(p.updatedAt).toLocaleString("fr-FR")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
