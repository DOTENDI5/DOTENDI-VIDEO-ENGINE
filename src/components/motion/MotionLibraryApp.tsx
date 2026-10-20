"use client";
import { Player } from "@remotion/player";
import React, { useEffect, useMemo, useState } from "react";
import { MOTION_PRESETS, planFromParams, presetById } from "../../motion/library";
import { MOTION_REFERENCES, type MotionReference } from "../../motion/references";
import { MOTION_FONTS, MOTION_FORMATS, type MotionFont, type MotionParams } from "../../motion/schema";
import { FORMATS } from "../../editor/presets";
import type { FormatId } from "../../editor/types";
import { MotionPreset } from "../../remotion/MotionPreset/MotionPreset";
import { StingProduit } from "../../remotion/MotionSting/StingProduit";
import { ShowreelBoucle } from "../../remotion/MotionShowreel/ShowreelBoucle";
import { SR_FPS, SR_FRAMES, SR_H, SR_W } from "../../motion/presets/showreel-boucle";
import { STING_FPS, STING_FRAMES, STING_SIZE } from "../../motion/presets/sting-produit";
import { Badge, Button, ColorInput, Row, Section, Select, Slider, TextInput } from "../editor/ui";

const SUPPORT: Record<MotionReference["support"], { label: string; tone: "ok" | "warn" | "err" | "info" }> = {
  executable: { label: "Exécutable", tone: "ok" },
  partiel: { label: "Partiel", tone: "warn" },
  "reference-seule": { label: "Référence seule", tone: "info" },
  experimental: { label: "Expérimental", tone: "warn" },
};

/** Personnalisation d'un preset exécutable : paramètres validés → plan → aperçu (même composition que le rendu). */
const PresetEditor: React.FC<{ presetId: string }> = ({ presetId }) => {
  const preset = presetById(presetId)!;
  const [params, setParams] = useState<MotionParams>(() => preset.defaults());
  const set = (patch: Partial<MotionParams>) => setParams((p) => ({ ...p, ...patch }));
  const result = useMemo(() => planFromParams(params), [params]);
  const plan = "plan" in result ? result.plan : null;
  const inputProps = useMemo(() => (plan ? { plan } : null), [plan]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(260px,380px)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-3">
        <div className="overflow-hidden rounded-xl border border-line bg-black">
          {plan && inputProps ? (
            <Player
              key={`${plan.width}x${plan.height}-${plan.durationInFrames}-${plan.fps}`}
              component={MotionPreset}
              inputProps={inputProps}
              durationInFrames={plan.durationInFrames}
              fps={plan.fps}
              compositionWidth={plan.width}
              compositionHeight={plan.height}
              style={{ width: "100%", aspectRatio: `${plan.width} / ${plan.height}`, maxHeight: "70vh" }}
              controls
              loop
              clickToPlay
              acknowledgeRemotionLicense
            />
          ) : (
            <p className="p-6 text-sm text-ink-muted">Aperçu indisponible : corrigez les paramètres.</p>
          )}
        </div>
        {"errors" in result ? (
          <ul className="space-y-1 text-xs text-red-300" aria-live="polite">
            {result.errors.map((e) => (
              <li key={e}>⚠ {e}</li>
            ))}
          </ul>
        ) : result.warnings.length ? (
          <ul className="space-y-1 text-xs text-amber-300">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        ) : (
          <p className="text-xs text-ink-muted">Paramètres valides. L&apos;aperçu utilise la même composition que le rendu (« MotionPreset »).</p>
        )}
      </div>

      <div className="min-w-0">
        <Section title={`Paramètres — ${preset.name}`} hint="Seuls les paramètres réellement pris en charge par le moteur sont proposés. Les valeurs refusées sont signalées, jamais corrigées en silence.">
          {Object.entries(preset.texts).map(([key, rule]) => (
            <Row key={key} label={rule.label} hint={`${rule.max} caractères au plus${rule.required ? ", obligatoire" : ""}`}>
              <TextInput value={params.texts[key] ?? ""} onChange={(v) => set({ texts: { ...params.texts, [key]: v } })} />
            </Row>
          ))}
          {preset.items ? (
            <Row label={preset.items.label} hint={`${preset.items.min} à ${preset.items.max} lignes, 32 caractères au plus chacune`}>
              <textarea
                className="h-28 w-full rounded-md border border-line-strong bg-night-raised px-2 py-1 text-sm text-ink"
                value={params.items.join("\n")}
                onChange={(e) => set({ items: e.target.value.split("\n") })}
              />
            </Row>
          ) : null}
          <Row label="Format">
            <Select value={params.format} options={MOTION_FORMATS.map((f) => ({ id: f, label: FORMATS[f].label }))} onChange={(format: FormatId) => set({ format })} />
          </Row>
          <Row label="Durée" hint={`${preset.durationSec[0]} à ${preset.durationSec[1]} s`}>
            <Slider value={params.durationSec} min={preset.durationSec[0]} max={preset.durationSec[1]} step={0.5} unit=" s" digits={1} onChange={(durationSec) => set({ durationSec })} />
          </Row>
          <Row label="Rythme" hint="Écart entre les apparitions">
            <Slider value={params.tempo} min={0.7} max={1.5} step={0.05} digits={2} onChange={(tempo) => set({ tempo })} />
          </Row>
          {(["background", "text", "accent", "secondary"] as const).map((k) => (
            <Row key={k} label={{ background: "Fond", text: "Texte", accent: "Accent", secondary: "Secondaire" }[k]}>
              <ColorInput value={params.palette[k]} onChange={(v) => set({ palette: { ...params.palette, [k]: v } })} />
            </Row>
          ))}
          <Row label="Police des titres">
            <Select value={params.titleFont} options={MOTION_FONTS.map((f) => ({ id: f, label: f }))} onChange={(titleFont: MotionFont) => set({ titleFont })} />
          </Row>
          <Row label="Police du texte">
            <Select value={params.bodyFont} options={MOTION_FONTS.map((f) => ({ id: f, label: f }))} onChange={(bodyFont: MotionFont) => set({ bodyFont })} />
          </Row>
          <Row label="Signature finale" hint="Vide = pas de carte de fin">
            <TextInput value={params.brand} onChange={(brand) => set({ brand })} />
          </Row>
          <Button variant="ghost" className="w-fit" onClick={() => setParams(preset.defaults())}>
            Valeurs par défaut
          </Button>
        </Section>
      </div>
    </div>
  );
};

type ExportJob = { id: string; status: "en-attente" | "en-cours" | "termine" | "annule" | "erreur"; progress: number; message: string; error: string | null; result: { output: string; elapsedMs: number } | null };

/** Bouton « Exporter » : rendu MP4 par le worker de l'application, suivi de la tâche jusqu'au fichier final. */
const ExportButton: React.FC<{ compositionId: "StingProduit" | "ShowreelBoucle" }> = ({ compositionId }) => {
  const [job, setJob] = useState<ExportJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const running = job?.status === "en-attente" || job?.status === "en-cours";
  useEffect(() => {
    if (!job || !running) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/editor/jobs/${job.id}`);
        const body = await res.json();
        if (body.ok) setJob(body.data);
        else setError(body.error ?? "Suivi de l'export impossible.");
      } catch {
        setError("Suivi de l'export impossible (serveur injoignable).");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [job, running]);
  const start = async () => {
    setError(null);
    try {
      const res = await fetch("/api/motion/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ compositionId }) });
      const body = await res.json();
      if (body.ok) setJob(body.data);
      else setError(body.error ?? "Export refusé.");
    } catch {
      setError("Export impossible (serveur injoignable).");
    }
  };
  return (
    <div className="space-y-1.5" aria-live="polite">
      <Button variant="primary" className="w-fit" onClick={start} loading={running} disabled={running}>
        {running ? `Export… ${Math.round((job?.progress ?? 0) * 100)} %` : "Exporter en MP4"}
      </Button>
      {running ? <p className="text-xs text-ink-muted">{job?.message}</p> : null}
      {job?.status === "termine" && job.result ? <p className="text-xs text-emerald-300">Exporté en {(job.result.elapsedMs / 1000).toFixed(0)} s : <span className="break-all">{job.result.output}</span></p> : null}
      {job?.status === "erreur" ? <p className="text-xs text-red-300">⚠ {job.error}</p> : null}
      {job?.status === "annule" ? <p className="text-xs text-ink-muted">Export annulé.</p> : null}
      {error ? <p className="text-xs text-red-300">⚠ {error}</p> : null}
    </div>
  );
};

/** Prototype en validation (référence 3 adaptée en 2D) : aperçu et export, textes par défaut, non généralisé. */
const StingPrototype: React.FC = () => (
  <div className="grid gap-5 lg:grid-cols-[minmax(260px,420px)_minmax(0,1fr)]">
    <div className="overflow-hidden rounded-xl border border-line bg-black">
      <Player component={StingProduit} inputProps={{}} durationInFrames={STING_FRAMES} fps={STING_FPS} compositionWidth={STING_SIZE} compositionHeight={STING_SIZE} style={{ width: "100%", aspectRatio: "1 / 1" }} controls loop clickToPlay acknowledgeRemotionLicense />
    </div>
    <div className="space-y-2 text-sm text-ink-soft">
      <p>
        <span className="font-semibold text-ink">Sting produit 12 s — prototype.</span> Inspiré de la référence 3 et adapté en 2D : en-tête qui sort de la brume, curseur, icône et carrés en orbite, boîte de saisie en verre, page réponse, carte, deux cartes à titre de verre, disque logo, carte de fin.
      </p>
      <p className="text-xs text-ink-muted">Composition « StingProduit » (1080×1080, 30 i/s, 360 images). Pas de musique (aucune piste à licence vérifiée). Non généralisé : textes par défaut uniquement, en attente de validation.</p>
      <ExportButton compositionId="StingProduit" />
    </div>
  </div>
);

/** Prototype « Showreel en boucle » (référence 1) : morphing, 2D → 3D, bande-son synthétisée, flou tmix à l'export, boucle. */
const ShowreelPrototype: React.FC = () => (
  <div className="grid gap-5 lg:grid-cols-[minmax(300px,560px)_minmax(0,1fr)]">
    <div className="overflow-hidden rounded-xl border border-line bg-black">
      <Player component={ShowreelBoucle} inputProps={{}} durationInFrames={SR_FRAMES} fps={SR_FPS} compositionWidth={SR_W} compositionHeight={SR_H} style={{ width: "100%", aspectRatio: "16 / 9" }} controls loop clickToPlay acknowledgeRemotionLicense />
    </div>
    <div className="space-y-2 text-sm text-ink-soft">
      <p>
        <span className="font-semibold text-ink">Showreel en boucle 15 s — prototype.</span> Inspiré de la référence 1 : chaque plan naît du précédent (forme → trait → mot → écran bleu → carte de données → 3D → formes → titre → cercle du début).
      </p>
      <p className="text-xs text-ink-muted">120 BPM, bande-son synthétisée en code (aucune piste externe). L'export rend 3 sous-images par image puis applique le flou de mouvement FFmpeg (tmix). Dernière image identique à la première. 30 i/s (la référence demande 60).</p>
      <ExportButton compositionId="ShowreelBoucle" />
    </div>
  </div>
);

/** DR STUDIO Motion Library : références consultables et presets exécutables. */
export const MotionLibraryApp: React.FC = () => {
  const [selected, setSelected] = useState<string>(MOTION_REFERENCES[0].id);
  const ref = MOTION_REFERENCES.find((r) => r.id === selected)!;
  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">DR STUDIO</p>
          <h1 className="text-2xl font-bold text-ink">Motion Library V1</h1>
          <p className="text-sm text-ink-muted">
            {MOTION_REFERENCES.length} références (prompts originaux archivés) · {MOTION_PRESETS.length} preset exécutable (maison DR STUDIO). Les références sont consultables : leurs capacités ne sont pas encore prises en charge par le moteur.
          </p>
        </div>
        <a href="/editor" className="text-sm text-ink-soft underline hover:text-brand">
          ← Éditeur
        </a>
      </header>

      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" aria-label="Références">
        {MOTION_REFERENCES.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => setSelected(r.id)}
              aria-pressed={r.id === selected}
              className={`h-full w-full rounded-lg border p-2 text-left ${r.id === selected ? "border-brand bg-brand/10" : "border-line bg-surface hover:bg-white/5"}`}
            >
              <span className="block text-[11px] text-ink-muted">Réf. {r.number}</span>
              <span className="block text-sm font-semibold text-ink">{r.name}</span>
              <span className="mt-1 inline-block">
                <Badge tone={SUPPORT[r.support].tone}>{SUPPORT[r.support].label}</Badge>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Section title={`Réf. ${ref.number} — ${ref.name}`} hint={ref.basis}>
        <p className="text-xs text-ink-muted">Titre dans le document : « {ref.documentTitle} »{ref.sameBodyAs ? ` · texte identique à la référence ${MOTION_REFERENCES.find((r) => r.id === ref.sameBodyAs)?.number}` : ""}</p>
        <p className="text-sm text-ink-soft">{ref.description}</p>
        <div className="grid gap-3 text-xs text-ink-muted sm:grid-cols-2">
          <p>
            <span className="font-semibold text-ink">Usages :</span> {ref.uses.join(" · ")}
          </p>
          <p>
            <span className="font-semibold text-ink">Formats :</span> {ref.formats.join(" · ")}
          </p>
          <p>
            <span className="font-semibold text-ink">Mouvement :</span> {ref.motion.join(" · ")}
          </p>
          <p>
            <span className="font-semibold text-ink">Contraintes :</span> {ref.constraints.join(" · ")}
          </p>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {ref.dependencies.map((d) => (
            <li key={d.need}>
              <Badge tone={d.available ? "ok" : "err"}>
                {d.available ? "✓" : "✗"} {d.need}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          Source : {ref.source.status === "manquante" ? "prompt original non archivé" : "prompt original archivé mot pour mot"} ({ref.source.path}, SHA-256 {ref.source.sha256.slice(0, 12)}…).
        </p>
      </Section>

      {ref.presetId ? <PresetEditor presetId={ref.presetId} /> : <p className="rounded-lg border border-line bg-night-sunken p-3 text-sm text-ink-muted">Référence consultable seulement : aucun preset exécutable, les capacités marquées ✗ ne sont pas disponibles dans le moteur.</p>}

      <h2 className="pt-2 text-lg font-bold text-ink">Prototype en validation</h2>
      <StingPrototype />
      <ShowreelPrototype />

      <h2 className="pt-2 text-lg font-bold text-ink">Presets exécutables</h2>
      {MOTION_PRESETS.filter((p) => !MOTION_REFERENCES.some((r) => r.presetId === p.id)).map((p) => (
        <PresetEditor key={p.id} presetId={p.id} />
      ))}
    </div>
  );
};
