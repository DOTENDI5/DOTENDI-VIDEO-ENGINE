"use client";
import { Player, type PlayerRef } from "@remotion/player";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { buildEditPlan } from "../../editor/plan";
import { editToSrc, srcToEditForward } from "../../editor/timeline";
import { applyGrading } from "../../editor/grading-plan";
import { applyDenoise } from "../../editor/denoise";
import { coverMapping, faceAt } from "../../editor/face";
import { ColorPanel } from "./ColorPanel";
import type { EditPlan, GraphicScene } from "../../editor/types";
import { AutoEdit } from "../../remotion/AutoEdit/AutoEdit";
import { type Job, api, fmtBytes, fmtTime } from "./api";
import { FaceStrip } from "./FaceStrip";
import { WorkflowBar } from "./WorkflowBar";
import { FontLibrary } from "./FontLibrary";
import { ScenesPanel } from "./ScenesPanel";
import { SceneStrip } from "./SceneStrip";
import { Timeline } from "./Timeline";
import { cutPassage, restorePassage } from "../../editor/manual-cuts";
import { AudioPanel, BrollPanel, CaptionPanel, ExportPanel, MotionPanel, PresetPanel, SilencePanel, ThemePanel, TranscriptPanel } from "./Panels";
import { Badge, Button, ProgressBar } from "./ui";
import { AssistantPanel } from "./AssistantPanel";
import { libraryApi } from "../library/libraryApi";
import type { AssetEntry } from "../../library/types";
import { useProject } from "./useProject";
import { fontsFromCatalog } from "../../library/fonts";
import { fontChoicesWithAssets } from "../../editor/asset-fonts";
import { FONT_CHOICES } from "../../editor/presets";

const TABS = [
  { id: "montage", label: "Profil & silences" },
  { id: "texte", label: "Transcription & sous-titres" },
  { id: "mouvement", label: "Zooms & effets" },
  { id: "audio", label: "Audio" },
  { id: "scenes", label: "Scènes" },
  { id: "broll", label: "B-roll" },
  { id: "etalonnage", label: "Étalonnage" },
  { id: "theme", label: "Thème" },
  { id: "polices", label: "Polices" },
  { id: "export", label: "Export" },
  { id: "assistant", label: "Assistant ✦" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const JOB_LABEL: Record<Job["kind"], string> = {
  silences: "Détection des silences",
  transcription: "Transcription",
  "rendu-apercu": "Aperçu rapide",
  "rendu-final": "Export final",
  etalonnage: "Étalonnage (LUT)",
  debruitage: "Réduction de bruit",
  visage: "Détection du visage",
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
  const { state, settings, setSettings, reload, error, setError, saving, runJob, undoSettings, redoSettings, canUndo, canRedo } = useProject(id);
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
  // Polices des assets (public/assets/fonts) : chargées dans l'aperçu et proposées dans les menus.
  const assetFonts = useMemo(() => (catalog ? fontsFromCatalog(catalog) : []), [catalog]);
  const fontOptions = useMemo(() => fontChoicesWithAssets(FONT_CHOICES, assetFonts), [assetFonts]);
  const playerRef = useRef<PlayerRef>(null);

  // Proposition de scène prévisualisée avant d'être acceptée : ajoutée au plan de l'APERÇU seulement
  // (jamais enregistrée dans le projet), dessinée par le même moteur que l'export.
  const [previewScene, setPreviewScene] = useState<GraphicScene | null>(null);
  const planSettings = useMemo(
    () => (previewScene && settings ? { ...settings, graphics: { ...settings.graphics, enabled: true, scenes: [...settings.graphics.scenes.filter((x) => x.id !== previewScene.id), previewScene] } } : settings),
    [settings, previewScene],
  );
  // Le plan est recalculé dans le navigateur à chaque réglage : aperçu immédiat, même fonction que le rendu.
  const planResult = useMemo((): { plan: EditPlan | null; error: string | null } => {
    if (!state || !planSettings) return { plan: null, error: null };
    try {
      const plan = buildEditPlan({
        settings: planSettings,
        source: { kind: "project", path: state.project.sourceFile },
        info: state.project.info,
        silences: state.project.silenceRun ? state.silences : null,
        transcript: state.transcript,
        sfxLibrary: state.sfxLibrary,
        assetFonts,
        // Utilisé seulement en mode Automatique (buildEditPlan choisit la source du visage).
        faceInput: state.project.faceRun ? state.face : null,
      });
      return { plan, error: null };
    } catch (e) {
      return { plan: null, error: (e as Error).message };
    }
  }, [state, planSettings, assetFonts]);
  const plan = planResult.plan;
  // Étalonnage : le lecteur montre les versions préparées par FFmpeg quand elles existent.
  const grading = useMemo(() => (plan && settings && state ? applyGrading(plan, settings, state.project.graded ?? []) : null), [plan, settings, state]);
  // Réduction de bruit : l'aperçu utilise la version traitée dès qu'elle est prête (sinon l'original).
  const denoising = useMemo(() => (grading && settings && state ? applyDenoise(grading.plan, settings, state.project.denoised ?? []) : null), [grading, settings, state]);
  const [markingFace, setMarkingFace] = useState(false);
  const [faceSize, setFaceSize] = useState(0.22);
  // En mode marquage : image sans zoom, sans secousse ni transition (clic = position source).
  const playerPlan = useMemo((): EditPlan | null => {
    const p = denoising?.plan ?? grading?.plan ?? null;
    if (!p || !markingFace) return p;
    return { ...p, zooms: [], baseScales: p.baseScales.map(() => 1), cutTransitions: [], face: null, effects: p.effects.filter((e) => e.kind !== "shake" && e.kind !== "impact" && e.kind !== "flou") };
  }, [grading, denoising, markingFace]);
  // Props du lecteur STABLES : un nouvel objet à chaque affichage forçait Remotion à tout recalculer.
  const media = useMemo(() => ({ project: `/api/editor/projects/${id}/file/`, builtin: "/" }), [id]);
  const inputProps = useMemo(() => (playerPlan ? { plan: playerPlan, media } : null), [playerPlan, media]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    // La position affichée par l'éditeur est rafraîchie 4 fois par seconde pendant la lecture, pas à
    // chaque image : ré-afficher tout l'éditeur 30 fois par seconde saturait le navigateur, et le
    // lecteur Remotion recalait alors la vidéo en arrière (phrases rejouées). Immédiat à la pause.
    let pending = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onFrame = (e: { detail: { frame: number } }) => {
      pending = e.detail.frame;
      timer ??= setTimeout(() => {
        timer = null;
        setFrame(pending);
      }, 250);
    };
    const onStop = () => setFrame(p.getCurrentFrame());
    p.addEventListener("frameupdate", onFrame);
    p.addEventListener("pause", onStop);
    p.addEventListener("seeked", onStop);
    return () => {
      if (timer) clearTimeout(timer);
      p.removeEventListener("frameupdate", onFrame);
      p.removeEventListener("pause", onStop);
      p.removeEventListener("seeked", onStop);
    };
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
  // until : fin du mot cliqué ; son début approximatif peut tomber dans la marge d'un silence coupé.
  const seekSource = (src: number, until = src) => {
    if (!plan) return;
    const e = srcToEditForward(plan.timeline, src, until);
    if (e === null) {
      setError("Ce passage a été coupé (silence) : il n'apparaît pas dans le montage.");
      return;
    }
    // Image suivante (et non la plus proche) : sinon la lecture se pose une image AVANT le mot cliqué (fin du mot
    // précédent) et la bibliothèque B-roll cible la phrase d'avant (constaté le 20/10 sur « J'analyse »).
    playerRef.current?.seekTo(Math.ceil(e * fps - 1e-6));
  };
  // Conversion clic (calque sans zoom) → coordonnées de la vidéo source (recadrage « cover »).
  const srcAspect = state.project.info.width / Math.max(1, state.project.info.height);
  const layerToSource = (lx: number, ly: number) => {
    const m = coverMapping(srcAspect, (plan?.width ?? 1) / (plan?.height ?? 1), settings.zoom.anchorX, settings.zoom.anchorY).toSource(lx, ly);
    return { x: Math.min(1, Math.max(0, m.x)), y: Math.min(1, Math.max(0, m.y)) };
  };
  // Position actuelle du visage (repères lissés), affichée pendant le marquage pour vérification.
  const faceMarker = markingFace && plan?.face && currentSrc !== null ? (() => {
    const f = faceAt(plan.face, currentSrc);
    const l = coverMapping(srcAspect, plan.width / plan.height, settings.zoom.anchorX, settings.zoom.anchorY).toLayer(f.x, f.y, f.h);
    // Coordonnées du calque vidéo ; le calque de marquage couvre 86 % de la hauteur (conversion à l'affichage).
    return { x: l.x, y: l.y, h: l.h };
  })() : null;
  const renderJob = jobs.find((j) => (j.kind === "rendu-final" || j.kind === "rendu-apercu") && (j.status === "en-cours" || j.status === "en-attente"));
  // Une erreur est « résolue » si un essai plus récent de la même tâche a réussi : on ne l'affiche
  // plus comme un problème en cours (sinon un ancien échec semble toujours d'actualité).
  const resolvedLater = (j: Job) => jobs.some((k) => k.kind === j.kind && k.status === "termine" && k.createdAt > j.createdAt);
  const lastFailed = jobs.find((j) => j.status === "erreur" && !resolvedLater(j));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3">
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
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={undoSettings} disabled={!canUndo} title="Annuler la dernière modification des réglages (Ctrl+Z)" aria-label="Annuler">
            ↶ Annuler
          </Button>
          <Button variant="ghost" onClick={redoSettings} disabled={!canRedo} title="Rétablir (Ctrl+Y ou Ctrl+Maj+Z)" aria-label="Rétablir">
            ↷ Rétablir
          </Button>
          <span className="text-xs text-zinc-500" aria-live="polite">{saving === "pending" ? "Enregistrement…" : saving === "saved" ? "Réglages enregistrés" : saving === "error" ? "⚠ Non enregistré" : ""}</span>
          {/* Export toujours accessible (le bloc Rendu détaillé reste sous l'aperçu). */}
          {renderJob ? (
            <span className="flex items-center gap-2 text-xs text-ink-soft">
              <span className="w-24">
                <ProgressBar value={renderJob.progress} />
              </span>
              {renderJob.kind === "rendu-final" ? "Export" : "Aperçu"} {Math.round(renderJob.progress * 100)} %
            </span>
          ) : (
            <>
              <Button disabled={!plan} onClick={() => void runJob(() => api.render(id, "apercu"))}>
                Aperçu
              </Button>
              <Button variant="primary" disabled={!plan} onClick={() => void runJob(() => api.render(id, "final"))}>
                Exporter le MP4
              </Button>
            </>
          )}
        </div>
      </header>

      {error ? (
        <div className="mx-5 mt-3 flex items-start justify-between gap-3 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200">
          <span>{error}</span>
          <Button variant="ghost" onClick={() => setError(null)}>
            Fermer
          </Button>
        </div>
      ) : null}

      {/* minmax(0, …) : sans cela, le lecteur Remotion (canevas interne de 1080 px) élargissait la
          colonne au-delà de l'écran sur téléphone (383 px pour 335 disponibles, mesuré en 375 px). */}
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(320px,420px)_minmax(0,1fr)]">
        {/* Colonne gauche : aperçu + rendu */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black">
            {plan && inputProps ? (
              <Player
                ref={playerRef}
                component={AutoEdit}
                inputProps={inputProps}
                durationInFrames={plan.durationInFrames}
                fps={plan.fps}
                compositionWidth={plan.width}
                compositionHeight={plan.height}
                style={{ width: "100%", aspectRatio: `${plan.width} / ${plan.height}`, maxHeight: "70vh" }}
                controls
                clickToPlay
                doubleClickToFullscreen
                spaceKeyToPlayOrPause
                acknowledgeRemotionLicense              />
            ) : (
              <p className="p-6 text-sm text-red-300">{planResult.error ?? "Plan indisponible."}</p>
            )}
            {markingFace && plan && currentSrc !== null ? (
              // Calque de marquage : l'aperçu est affiché SANS zoom, un clic = une position dans la source.
              <div
                className="absolute inset-x-0 top-0 cursor-crosshair"
                style={{ bottom: "14%" }}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  // Le calque couvre 86 % de la hauteur du lecteur (les commandes restent utilisables).
                  const lx = (e.clientX - r.left) / r.width;
                  const ly = ((e.clientY - r.top) / r.height) * 0.86;
                  const src = layerToSource(lx, ly);
                  // Instant EXACT de l'image visible (la position affichée n'est rafraîchie qu'à 4 Hz
                  // pendant la lecture : jusqu'à 250 ms de retard sinon). Revue de branche, constat 2.
                  const liveFrame = playerRef.current?.getCurrentFrame();
                  const t = (liveFrame !== undefined ? editToSrc(plan.timeline, liveFrame / fps) : null) ?? currentSrc;
                  setSettings((cur) => ({
                    ...cur,
                    zoom: { ...cur.zoom, followFace: true, faceKeyframes: [...cur.zoom.faceKeyframes.filter((k) => Math.abs(k.t - t) > 0.05), { t, x: src.x, y: src.y, h: faceSize }].sort((a, b) => a.t - b.t) },
                  }));
                }}
              >
                {faceMarker ? (
                  <div
                    className="pointer-events-none absolute rounded-[40%] border-2 border-yellow-300"
                    style={{ left: `${faceMarker.x * 100}%`, top: `${(faceMarker.y / 0.86) * 100}%`, width: `${((faceMarker.h * 1.5 * plan.height) / plan.width) * 0.75 * 100}%`, height: `${((faceMarker.h * 1.5) / 0.86) * 100}%`, transform: "translate(-50%, -50%)" }}
                  />
                ) : null}
                <p className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-1 text-xs text-yellow-200">Cliquez sur le centre du visage ({fmtTime(currentSrc)} source)</p>
              </div>
            ) : null}
          </div>
          {plan && settings.zoom.faceMode === "auto" && state.project.faceRun && state.face ? <FaceStrip plan={plan} input={state.face} /> : null}
          {previewScene ? (
            <p className="flex items-center justify-between gap-2 rounded-md border border-brand/40 bg-brand/10 px-3 py-1.5 text-xs text-brand">
              <span>Aperçu d'une proposition de scène : rien n'est enregistré tant qu'elle n'est pas acceptée.</span>
              <Button variant="ghost" onClick={() => setPreviewScene(null)}>Fermer l'aperçu</Button>
            </p>
          ) : null}
          {plan && plan.scenes.length ? <SceneStrip plan={plan} onSeek={(sec) => playerRef.current?.seekTo(Math.round(sec * fps))} /> : null}
          {plan ? <Timeline plan={plan} currentSec={currentEdit} onSeek={(sec) => playerRef.current?.seekTo(Math.min(plan.durationInFrames - 1, Math.round(sec * fps)))} onRestoreCut={(iv) => setSettings((cur) => ({ ...cur, manualCuts: restorePassage(cur.manualCuts, iv) }))} /> : null}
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
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-brand">Rendu</h3>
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
                      <a className="text-brand underline" href={`/api/editor/projects/${id}/renders/${encodeURIComponent(r.id)}?telecharger`}>
                        Télécharger
                      </a>
                      <button type="button" className="text-brand underline" onClick={() => void api.open(id, "rendu", r.id).catch((e: Error) => setError(e.message))}>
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
              <h3 className="text-sm font-semibold uppercase tracking-wider text-brand">Tâches</h3>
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
                  {j.error ? (
                    resolvedLater(j) ? (
                      <p className="mt-1 text-zinc-500">Échec résolu : un essai plus récent a réussi.</p>
                    ) : (
                      <p className="mt-1 text-red-300">{j.error}</p>
                    )
                  ) : null}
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
          <WorkflowBar
            tabs={TABS}
            tab={tab}
            onTab={(t) => setTab(t as TabId)}
            input={{
              silenceEnabled: settings.silence.enabled,
              silenceDetected: !!state.project.silenceRun,
              captionsEnabled: settings.captions.enabled,
              hasTranscript: !!state.transcript?.words.length,
              zoomsEnabled: settings.zoom.enabled,
              sceneCount: settings.graphics.enabled ? settings.graphics.scenes.filter((x) => !x.keepFace).length : 0,
              brollCount: settings.brolls.length,
              musicChosen: settings.music.enabled && !!settings.music.media,
              renders: state.project.renders,
            }}
          />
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
                onCancel={(jid) => void api.cancel(jid).then(reload).catch((e: Error) => setError(e.message))} onTranscribe={(prompt, mode, force) => void runJob(() => api.transcribe(id, prompt, mode, force))} onChanged={() => void reload()} onSeekSource={seekSource} currentSrc={currentSrc}
                cuts={plan?.cuts.removed ?? []}
                onCutPassage={(iv) => setSettings((cur) => ({ ...cur, manualCuts: cutPassage(cur.manualCuts, iv) }))}
                onRestorePassage={(iv) => setSettings((cur) => ({ ...cur, manualCuts: restorePassage(cur.manualCuts, iv) }))}
              />
              <CaptionPanel s={settings} set={setSettings} fontOptions={fontOptions} />
            </>
          ) : null}
          {tab === "mouvement" ? <MotionPanel s={settings} set={setSettings} currentEdit={currentEdit} plan={plan} catalog={catalog} face={{ marking: markingFace, setMarking: setMarkingFace, size: faceSize, setSize: setFaceSize, currentSrc }} auto={{ run: state.project.faceRun ?? null, durationSec: state.project.info.durationSec, secondsPerSecond: state.faceSecondsPerSecond, detecting: running("visage"), onDetect: () => void runJob(() => api.detectFace(id)) }} /> : null}
          {tab === "audio" ? <AudioPanel s={settings} set={setSettings} state={state} denoise={{ missing: !!denoising?.missing, preparing: running("debruitage"), onPrepare: () => void runJob(() => api.denoise(id)) }} currentEdit={currentEdit} onAssetsChanged={() => void reload()} plan={plan} catalog={catalog} /> : null}
          {tab === "scenes" ? <ScenesPanel s={settings} set={setSettings} state={state} plan={plan} catalog={catalog} onSeek={(sec) => playerRef.current?.seekTo(Math.round(sec * fps))} preview={previewScene} currentSrc={currentSrc} onPreview={(sc, sec) => { setPreviewScene(sc); if (sc && sec !== undefined) playerRef.current?.seekTo(Math.round((sec + 0.8) * fps)); }} /> : null}
          {tab === "broll" ? <BrollPanel s={settings} set={setSettings} state={state} currentEdit={currentEdit} currentWordId={currentWord?.id ?? null} onAssetsChanged={() => void reload()} /> : null}
          {tab === "etalonnage" ? (
            <ColorPanel s={settings} set={setSettings} state={state} catalog={catalog} currentSrc={currentSrc ?? 0} missing={(grading?.missing ?? []).map((m) => m.media.path)} preparing={running("etalonnage")} onPrepare={() => void runJob(() => api.grade(id))} />
          ) : null}
          {tab === "theme" ? <ThemePanel s={settings} set={setSettings} state={state} fontOptions={fontOptions} onAssetsChanged={() => void reload()} /> : null}
          {tab === "polices" ? <FontLibrary s={settings} set={setSettings} catalog={catalog} /> : null}
          {tab === "export" ? <ExportPanel s={settings} set={setSettings} plan={plan} /> : null}
          {tab === "assistant" ? (
            <AssistantPanel plan={plan} catalog={catalog} catalogError={catalogError} set={setSettings} onSeek={(sec) => playerRef.current?.seekTo(Math.round(sec * fps))} />
          ) : null}
        </div>
      </div>
    </div>
  );
};
