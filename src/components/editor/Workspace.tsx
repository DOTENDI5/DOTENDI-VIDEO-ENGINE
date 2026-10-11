"use client";
import { Player, type PlayerRef } from "@remotion/player";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { buildEditPlan } from "../../editor/plan";
import { editToSrc, srcToEdit } from "../../editor/timeline";
import type { EditPlan } from "../../editor/types";
import { AutoEdit } from "../../remotion/AutoEdit/AutoEdit";
import { type Job, api, fmtBytes, fmtTime } from "./api";
import { AudioPanel, BrollPanel, CaptionPanel, ExportPanel, MotionPanel, PresetPanel, SilencePanel, ThemePanel, TranscriptPanel } from "./Panels";
import { Badge, Button, ProgressBar } from "./ui";
import { AssistantPanel } from "./AssistantPanel";
import { libraryApi } from "../library/libraryApi";
import type { AssetEntry } from "../../library/types";
import { useProject } from "./useProject";

const TABS = [
  { id: "montage", label: "Profil & silences" },
  { id: "texte", label: "Transcription & sous-titres" },
  { id: "mouvement", label: "Zooms & effets" },
  { id: "audio", label: "Audio" },
  { id: "broll", label: "B-roll" },
  { id: "theme", label: "Thème" },
  { id: "export", label: "Export" },
  { id: "assistant", label: "Assistant ✦" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const JOB_LABEL: Record<Job["kind"], string> = {
  silences: "Détection des silences",
  transcription: "Transcription",
  "rendu-apercu": "Aperçu rapide",
  "rendu-final": "Export final",
};
const STATUS: Record<Job["status"], { label: string; tone: "ok" | "warn" | "err" | "info" }> = {
  "en-attente": { label: "En attente", tone: "info" },
  "en-cours": { label: "En cours", tone: "warn" },
  termine: { label: "Terminé", tone: "ok" },
  annule: { label: "Annulé", tone: "info" },
  erreur: { label: "Erreur", tone: "err" },
};

const Elapsed: React.FC<{ job: Job }> = ({ job }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (job.status !== "en-cours") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [job.status]);
  if (!job.startedAt) return null;
  const sec = ((job.endedAt ?? now) - job.startedAt) / 1000;
  return <span className="tabular-nums">{fmtTime(sec)}</span>;
};

export const Workspace: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const { state, settings, setSettings, reload, error, setError, saving, runJob } = useProject(id);
  const [tab, setTab] = useState<TabId>("montage");
  const [frame, setFrame] = useState(0);
  const [log, setLog] = useState<string[] | null>(null);
  // Catalogue de la bibliothèque (public/assets) : musiques, SFX, B-rolls, Lottie pour l'assistant.
  const [catalog, setCatalog] = useState<AssetEntry[] | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  useEffect(() => {
    libraryApi
      .view()
      .then((v) => setCatalog(v.catalog.assets))
      .catch((e: Error) => setCatalogError(e.message));
  }, []);
  const playerRef = useRef<PlayerRef>(null);

  // Le plan est recalculé dans le navigateur à chaque réglage : aperçu immédiat, même fonction que le rendu.
  const planResult = useMemo((): { plan: EditPlan | null; error: string | null } => {
    if (!state || !settings) return { plan: null, error: null };
    try {
      const plan = buildEditPlan({
        settings,
        source: { kind: "project", path: state.project.sourceFile },
        info: state.project.info,
        silences: state.project.silenceRun ? state.silences : null,
        transcript: state.transcript,
        sfxLibrary: state.sfxLibrary,
      });
      return { plan, error: null };
    } catch (e) {
      return { plan: null, error: (e as Error).message };
    }
  }, [state, settings]);
  const plan = planResult.plan;

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    p.addEventListener("frameupdate", onFrame);
    return () => p.removeEventListener("frameupdate", onFrame);
  }, [plan?.durationInFrames]);

  if (!state || !settings) {
    return <div className="p-10 text-zinc-400">{error ? <span className="text-red-300">{error}</span> : "Chargement du projet…"}</div>;
  }

  const jobs = state.jobs;
  const running = (kind: Job["kind"]) => jobs.some((j) => j.kind === kind && (j.status === "en-cours" || j.status === "en-attente"));
  const fps = plan?.fps ?? 30;
  const currentEdit = frame / fps;
  const currentSrc = plan ? editToSrc(plan.timeline, currentEdit) : null;
  const currentWord = currentSrc !== null ? (state.transcript?.words.find((w) => currentSrc >= w.start && currentSrc < w.end) ?? null) : null;
  const seekSource = (src: number) => {
    if (!plan) return;
    const e = srcToEdit(plan.timeline, src);
    if (e === null) {
      setError("Ce passage a été coupé (silence) : il n'apparaît pas dans le montage.");
      return;
    }
    playerRef.current?.seekTo(Math.round(e * fps));
  };
  const media = { project: `/api/editor/projects/${id}/file/`, builtin: "/" };
  const renderJob = jobs.find((j) => (j.kind === "rendu-final" || j.kind === "rendu-apercu") && (j.status === "en-cours" || j.status === "en-attente"));
  const lastFailed = jobs.find((j) => j.status === "erreur");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" onClick={onClose}>
            ← Projets
          </Button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{state.project.name}</p>
            <p className="text-xs text-zinc-500">
              {state.project.info.width}×{state.project.info.height} · {state.project.info.fps} i/s · {fmtTime(state.project.info.durationSec)} · {fmtBytes(state.project.info.sizeBytes)} · audio {state.project.info.audioCodec ?? "absent"}
            </p>
          </div>
        </div>
        <span className="text-xs text-zinc-500">{saving === "pending" ? "Enregistrement…" : saving === "saved" ? "Réglages enregistrés" : saving === "error" ? "⚠ Non enregistré" : ""}</span>
      </header>

      {error ? (
        <div className="mx-5 mt-3 flex items-start justify-between gap-3 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200">
          <span>{error}</span>
          <Button variant="ghost" onClick={() => setError(null)}>
            Fermer
          </Button>
        </div>
      ) : null}

      <div className="grid flex-1 gap-5 p-5 lg:grid-cols-[minmax(320px,420px)_1fr]">
        {/* Colonne gauche : aperçu + rendu */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
            {plan ? (
              <Player
                ref={playerRef}
                component={AutoEdit}
                inputProps={{ plan, media }}
                durationInFrames={plan.durationInFrames}
                fps={plan.fps}
                compositionWidth={plan.width}
                compositionHeight={plan.height}
                style={{ width: "100%", aspectRatio: `${plan.width} / ${plan.height}`, maxHeight: "70vh" }}
                controls
                clickToPlay
                doubleClickToFullscreen
                spaceKeyToPlayOrPause
                acknowledgeRemotionLicense
              />
            ) : (
              <p className="p-6 text-sm text-red-300">{planResult.error ?? "Plan indisponible."}</p>
            )}
          </div>
          <p className="text-xs text-zinc-500">
            Aperçu interactif : lecture dans le navigateur, peut saccader aux coupes. Le rendu final est calculé image par image. Position : {fmtTime(currentEdit)}
            {currentWord ? ` · mot « ${currentWord.text} »` : ""}
          </p>

          {plan?.warnings.length ? (
            <ul className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
              {plan.warnings.map((w, i) => (
                <li key={i}>⚠ {w}</li>
              ))}
            </ul>
          ) : null}

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-pink-300">Rendu</h3>
            <div className="flex flex-wrap gap-2">
              <Button disabled={!!renderJob || !plan} onClick={() => void runJob(() => api.render(id, "apercu"))}>
                Aperçu rapide ({Math.round(settings.export.previewScale * 100)} %)
              </Button>
              <Button variant="primary" disabled={!!renderJob || !plan} onClick={() => void runJob(() => api.render(id, "final"))}>
                Exporter le MP4 final
              </Button>
              {renderJob ? (
                <Button variant="danger" onClick={() => void api.cancel(renderJob.id).then(reload).catch((e: Error) => setError(e.message))}>
                  Annuler le rendu
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => void api.open(id, "exports").catch((e: Error) => setError(e.message))}>
                Ouvrir le dossier d&apos;export
              </Button>
            </div>
            {renderJob ? (
              <div className="mt-3 space-y-1">
                <ProgressBar value={renderJob.progress} />
                <p className="flex justify-between text-xs text-zinc-400">
                  <span>{renderJob.message}</span>
                  <Elapsed job={renderJob} />
                </p>
              </div>
            ) : null}

            {state.project.renders.length ? (
              <ul className="mt-4 space-y-3">
                {state.project.renders.slice(0, 5).map((r) => (
                  <li key={r.id} className="rounded-lg border border-white/10 p-3 text-xs text-zinc-300">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-white" title={r.file}>
                        {r.mode === "final" ? "Export" : "Aperçu"} — {r.id}
                      </span>
                      {r.check ? <Badge tone={r.check.ok ? "ok" : "err"}>{r.check.ok ? "Fichier vérifié" : "Problème détecté"}</Badge> : null}
                    </div>
                    <p className="mt-1 text-zinc-500">
                      {new Date(r.createdAt).toLocaleString("fr-FR")} · rendu en {fmtTime(r.elapsedMs / 1000)}
                      {r.check ? ` · ${r.check.width}×${r.check.height} · ${r.check.durationSec.toFixed(2)} s · ${fmtBytes(r.check.sizeBytes)} · écart A/V ${r.check.videoDurationSec !== null && r.check.audioDurationSec !== null ? Math.abs(r.check.videoDurationSec - r.check.audioDurationSec).toFixed(3) : "?"} s` : ""}
                      {r.loudness ? ` · ${r.loudness.integratedLufs} LUFS, crête ${r.loudness.truePeakDb} dBTP` : ""}
                      {r.normalized ? " · normalisé" : ""}
                      {r.limited ? " · limiteur appliqué" : ""}
                    </p>
                    {r.check?.problems.map((p, i) => (
                      <p key={i} className="text-red-300">
                        ⚠ {p}
                      </p>
                    ))}
                    <video className="mt-2 max-h-56 w-full rounded bg-black" controls preload="none" src={`/api/editor/projects/${id}/renders/${encodeURIComponent(r.id)}`} />
                    <div className="mt-2 flex gap-2">
                      <a className="text-pink-300 underline" href={`/api/editor/projects/${id}/renders/${encodeURIComponent(r.id)}?telecharger`}>
                        Télécharger
                      </a>
                      <button type="button" className="text-pink-300 underline" onClick={() => void api.open(id, "rendu", r.id).catch((e: Error) => setError(e.message))}>
                        Afficher dans l&apos;Explorateur
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-pink-300">Tâches</h3>
              <Button variant="ghost" onClick={() => void api.log(id).then(setLog).catch((e: Error) => setError(e.message))}>
                Journal technique
              </Button>
            </div>
            {jobs.length === 0 ? <p className="text-xs text-zinc-500">Aucune tâche lancée depuis le démarrage du serveur.</p> : null}
            <ul className="space-y-2">
              {jobs.slice(0, 8).map((j) => (
                <li key={j.id} className="text-xs text-zinc-300">
                  <div className="flex items-center justify-between gap-2">
                    <span>{JOB_LABEL[j.kind]}</span>
                    <span className="flex items-center gap-2">
                      <Elapsed job={j} />
                      <Badge tone={STATUS[j.status].tone}>{STATUS[j.status].label}</Badge>
                      {j.status === "en-cours" || j.status === "en-attente" ? (
                        <button type="button" className="text-red-300 underline" onClick={() => void api.cancel(j.id).then(reload)}>
                          annuler
                        </button>
                      ) : null}
                    </span>
                  </div>
                  {j.status === "en-cours" ? (
                    <div className="mt-1">
                      <ProgressBar value={j.progress} />
                      <p className="mt-0.5 text-zinc-500">{j.message}</p>
                    </div>
                  ) : null}
                  {j.error ? <p className="mt-1 text-red-300">{j.error}</p> : null}
                </li>
              ))}
            </ul>
            {lastFailed ? (
              <p className="mt-2 text-xs text-zinc-500">Après une erreur, le projet est conservé : corrigez le réglage puis relancez seulement l&apos;étape concernée.</p>
            ) : null}
            {log ? (
              <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-black/50 p-2 text-[11px] text-zinc-400">{log.join("\n") || "Journal vide."}</pre>
            ) : null}
          </div>
        </div>

        {/* Colonne droite : réglages */}
        <div className="min-w-0">
          <nav className="mb-4 flex flex-wrap gap-1">
            {TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-md px-3 py-1.5 text-sm ${tab === t.id ? "bg-pink-600 text-white" : "text-zinc-300 hover:bg-white/5"}`}>
                {t.label}
              </button>
            ))}
          </nav>
          {tab === "montage" ? (
            <>
              <PresetPanel s={settings} set={setSettings} />
              <SilencePanel s={settings} set={setSettings} state={state} plan={plan} busy={running("silences")} onDetect={() => void runJob(() => api.detectSilences(id))} />
            </>
          ) : null}
          {tab === "texte" ? (
            <>
              <TranscriptPanel
                state={state}
                transcript={state.transcript}
                busy={running("transcription")}
                job={jobs.find((j) => j.kind === "transcription")}
                onCancel={(jid) => void api.cancel(jid).then(reload).catch((e: Error) => setError(e.message))} onTranscribe={(prompt) => void runJob(() => api.transcribe(id, prompt))} onChanged={() => void reload()} onSeekSource={seekSource} currentSrc={currentSrc} />
              <CaptionPanel s={settings} set={setSettings} />
            </>
          ) : null}
          {tab === "mouvement" ? <MotionPanel s={settings} set={setSettings} currentEdit={currentEdit} plan={plan} catalog={catalog} /> : null}
          {tab === "audio" ? <AudioPanel s={settings} set={setSettings} state={state} currentEdit={currentEdit} onAssetsChanged={() => void reload()} plan={plan} catalog={catalog} /> : null}
          {tab === "broll" ? <BrollPanel s={settings} set={setSettings} state={state} currentEdit={currentEdit} currentWordId={currentWord?.id ?? null} onAssetsChanged={() => void reload()} /> : null}
          {tab === "theme" ? <ThemePanel s={settings} set={setSettings} state={state} onAssetsChanged={() => void reload()} /> : null}
          {tab === "export" ? <ExportPanel s={settings} set={setSettings} plan={plan} /> : null}
          {tab === "assistant" ? (
            <AssistantPanel plan={plan} catalog={catalog} catalogError={catalogError} set={setSettings} onSeek={(sec) => playerRef.current?.seekTo(Math.round(sec * fps))} />
          ) : null}
        </div>
      </div>
    </div>
  );
};
