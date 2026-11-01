"use client";
import React, { useEffect, useState } from "react";
import { EFFECT_LABELS, suggestMedia } from "../../editor/effects";
import { stableId } from "../../editor/math";
import { BUILTIN_PRESETS, FORMATS, THEMES, type EditPreset, applyPreset } from "../../editor/presets";
import { SFX_CATEGORIES } from "../../editor/sfx";
import { SILENCE_MODES } from "../../editor/silence";
import type { BrollMode, CaptionStyleId, EditPlan, EffectKind, FormatId, Interval, ProjectSettings, SfxCategory, Transcript, ZoomKind } from "../../editor/types";
import { coverage, passageInterval } from "../../editor/manual-cuts";
import { ZOOM_PRESETS, makeZoom } from "../../editor/zoom";
import { type Asset, type Job, type ProjectState, api, fmtTime, uploadFile } from "./api";
import { musicPacks } from "../../library/packs";
import { TYPO_PRESETS, applyTypoPreset, fontIsAvailable } from "../../editor/typography";
import { TRANSCRIPTION_MODES, type TranscriptionMode } from "../../editor/transcription-mode";
import { DENOISE_LABELS } from "../../editor/denoise";
import { CaptionPaletteSection } from "./DesignSwatches";
import { choisirMusique, droitsAudio } from "../../library/musique";
import { recommendMusicVolume } from "../../library/recommend";
import type { AssetEntry } from "../../library/types";
import { Badge, Button, ColorInput, ProgressBar, Row, Section, Select, Slider, TextInput, Toggle, Unavailable } from "./ui";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;
type P = { s: ProjectSettings; set: Upd };

// ---------------- Presets ----------------
export const PresetPanel: React.FC<P> = ({ s, set }) => {
  const [presets, setPresets] = useState<EditPreset[]>(BUILTIN_PRESETS);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const load = () => api.presets().then(setPresets).catch((e: Error) => setMsg(e.message));
  useEffect(() => {
    void load();
  }, []);
  const current = presets.find((p) => p.id === s.presetId);
  return (
    <Section title="Profil de montage" hint="Un profil est un point de départ : tous les réglages restent modifiables ensuite.">
      <div className="grid gap-2">
        {presets.map((p) => (
          <div key={p.id} className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 ${p.id === s.presetId ? "border-brand/60 bg-brand/10" : "border-white/10"}`}>
            <div>
              <p className="text-sm font-semibold text-white">
                {p.name} {p.builtin ? null : <Badge tone="info">personnalisé</Badge>}
              </p>
              <p className="text-xs text-zinc-400">{p.description}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button onClick={() => set((cur) => applyPreset(cur, p))}>Appliquer</Button>
              {!p.builtin ? (
                <Button variant="danger" onClick={() => api.deletePreset(p.id).then(load).catch((e: Error) => setMsg(e.message))}>
                  Suppr.
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-zinc-500">Profil actif : {current?.name ?? "personnalisé (modifié)"}</p>
      <Row label="Enregistrer les réglages actuels" hint="Crée un profil personnalisé réutilisable">
        <span className="flex gap-2">
          <TextInput value={name} onChange={setName} placeholder="Nom du profil" />
          <Button
            variant="primary"
            disabled={!name.trim()}
            onClick={() =>
              api
                .savePreset(name, s)
                .then(() => {
                  setName("");
                  setMsg("Profil enregistré.");
                  return load();
                })
                .catch((e: Error) => setMsg(e.message))
            }
          >
            Enregistrer
          </Button>
        </span>
      </Row>
      {msg ? <p className="text-xs text-zinc-400">{msg}</p> : null}
    </Section>
  );
};

// ---------------- Silences ----------------
export const SilencePanel: React.FC<P & { state: ProjectState; plan: EditPlan | null; onDetect: () => void; busy: boolean }> = ({ s, set, state, plan, onDetect, busy }) => {
  const si = s.silence;
  const stale = state.project.silenceRun && state.project.silenceRun.thresholdDb !== si.thresholdDb;
  const setSi = (patch: Partial<typeof si>) => set((c) => ({ ...c, silence: { ...c.silence, ...patch, mode: patch.mode ?? "personnalise" } }));
  const total = state.project.info.durationSec;
  return (
    <Section title="Suppression des silences" hint="Détection par FFmpeg (silencedetect). La vidéo d'origine n'est jamais modifiée : seules les coupes du montage changent.">
      <Toggle label="Supprimer les silences automatiquement" checked={si.enabled} onChange={(v) => set((c) => ({ ...c, silence: { ...c.silence, enabled: v } }))} />
      <Row label="Mode">
        <Select
          value={si.mode}
          options={[
            { id: "prudent", label: "Prudent — garde les pauses naturelles" },
            { id: "dynamique", label: "Dynamique — rythme serré (formats courts)" },
            { id: "personnalise", label: "Personnalisé" },
          ]}
          onChange={(mode) => set((c) => ({ ...c, silence: mode === "personnalise" ? { ...c.silence, mode } : { ...c.silence, mode, ...SILENCE_MODES[mode] } }))}
        />
      </Row>
      <Row label="Seuil de silence" hint="Plus bas = seuls les vrais silences comptent">
        <Slider value={si.thresholdDb} min={-60} max={-20} step={1} digits={0} unit=" dB" onChange={(v) => setSi({ thresholdDb: v })} />
      </Row>
      <Row label="Silence minimal à couper">
        <Slider value={si.minSilenceSec} min={0.1} max={2} step={0.05} unit=" s" onChange={(v) => setSi({ minSilenceSec: v })} />
      </Row>
      <Row label="Marge avant la parole" hint="Protège les attaques de consonnes">
        <Slider value={si.paddingBeforeSec} min={0} max={0.6} step={0.01} unit=" s" onChange={(v) => setSi({ paddingBeforeSec: v })} />
      </Row>
      <Row label="Marge après la parole" hint="Protège les fins de mots et la respiration">
        <Slider value={si.paddingAfterSec} min={0} max={0.8} step={0.01} unit=" s" onChange={(v) => setSi({ paddingAfterSec: v })} />
      </Row>
      <Row label="Segment conservé minimal" hint="Plus court : fusionné avec le voisin (la parole n'est pas supprimée)">
        <Slider value={si.minKeepSec} min={0} max={2} step={0.05} unit=" s" onChange={(v) => setSi({ minKeepSec: v })} />
      </Row>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled={busy || !state.project.info.hasAudio} onClick={onDetect}>
          {state.project.silenceRun ? "Relancer la détection" : "Détecter les silences"}
        </Button>
        {!state.project.info.hasAudio ? <Badge tone="err">Pas de piste audio</Badge> : null}
        {stale ? <Badge tone="warn">Seuil modifié : relancez la détection</Badge> : null}
        {state.project.silenceRun ? <span className="text-xs text-zinc-400">{state.silences?.length ?? 0} silences détectés à {state.project.silenceRun.thresholdDb} dB</span> : null}
      </div>
      {plan ? (
        <div>
          <div className="relative h-5 w-full overflow-hidden rounded bg-emerald-600/60" title="Vert : conservé · Rouge : coupé">
            {plan.cuts.removed.map((r, i) => (
              <div key={i} className="absolute inset-y-0 bg-red-500" style={{ left: `${(r.start / total) * 100}%`, width: `${Math.max(0.2, ((r.end - r.start) / total) * 100)}%` }} />
            ))}
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            {plan.cuts.removed.length} coupe(s) · durée {fmtTime(total)} → {fmtTime(plan.durationInFrames / plan.fps)} ({Math.round((1 - plan.durationInFrames / plan.fps / total) * 100)} % retiré)
          </p>
        </div>
      ) : null}
    </Section>
  );
};

// ---------------- Transcription ----------------
/** Progression d'une tâche affichée à côté du bouton qui l'a lancée. */
export const InlineJob: React.FC<{ job: Job | undefined; onCancel: (id: string) => void }> = ({ job, onCancel }) =>
  job && (job.status === "en-cours" || job.status === "en-attente") ? (
    <div className="grid gap-1">
      <ProgressBar value={job.progress} />
      <p className="flex justify-between text-xs text-zinc-400">
        <span>{job.message}</span>
        <button type="button" className="text-red-300 underline" onClick={() => onCancel(job.id)}>
          Annuler
        </button>
      </p>
    </div>
  ) : job?.status === "erreur" ? (
    <p className="text-xs text-red-300">Échec : {job.error}</p>
  ) : null;

export const TranscriptPanel: React.FC<{
  state: ProjectState;
  transcript: Transcript | null;
  busy: boolean;
  job: Job | undefined;
  onCancel: (id: string) => void;
  onTranscribe: (prompt: string, mode: TranscriptionMode, force: boolean) => void;
  onChanged: () => void;
  onSeekSource: (srcSec: number, untilSec?: number) => void;
  currentSrc: number | null;
  /** Coupes finales du montage (temps source) : mots barrés quand ils sont coupés. */
  cuts: Interval[];
  onCutPassage: (iv: Interval) => void;
  onRestorePassage: (iv: Interval) => void;
}> = ({ state, transcript, busy, job, onCancel, onTranscribe, onChanged, onSeekSource, currentSrc, cuts, onCutPassage, onRestorePassage }) => {
  const [prompt, setPrompt] = useState(state.project.transcriptRequest?.prompt ?? "DOTENDI");
  const [mode, setMode] = useState<TranscriptionMode>(state.project.transcriptRequest?.mode ?? "rapide");
  const hasFast = state.whisperModels.includes("ggml-medium-q5_0.bin");
  const last = state.project.transcriptRequest ?? null;
  // Même vidéo, même mode, même amorce : relancer réutiliserait le résultat (aucun calcul).
  const sameAsLast = !!transcript && !!last && last.mode === mode && last.prompt.trim() === prompt.trim();
  const [selected, setSelected] = useState<string | null>(null);
  // Fin de la sélection de passage (Maj + clic) ; null = un seul mot.
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);
  const [draft, setDraft] = useState({ text: "", start: 0, end: 0 });
  const [msg, setMsg] = useState<string | null>(null);
  const words = transcript?.words ?? [];
  const ia = words.findIndex((w) => w.id === selected);
  const ib = rangeEnd ? words.findIndex((w) => w.id === rangeEnd) : ia;
  const [lo, hi] = ia >= 0 && ib >= 0 ? [Math.min(ia, ib), Math.max(ia, ib)] : [-1, -1];
  const passage = lo >= 0 ? passageInterval(words, lo, hi, state.project.info.durationSec) : null;
  const passageCut = passage ? coverage(passage, cuts) : 0;
  const isCut = (w: { start: number; end: number }) => coverage(w, cuts) >= 0.5;
  // Correction du texte : seulement quand un seul mot est sélectionné.
  const word = lo >= 0 && lo === hi ? words[lo] : null;
  useEffect(() => {
    if (word) setDraft({ text: word.text, start: word.start, end: word.end });
  }, [word]);
  const speed = state.whisperSpeeds[mode];
  const estimateSec = state.project.info.durationSec * speed;
  // En secondes sous deux minutes : « environ 2 min » pour 65 s de calcul induisait en erreur.
  const estimate = estimateSec < 120 ? `${Math.max(5, Math.round(estimateSec / 5) * 5)} s` : `${Math.ceil(estimateSec / 60)} min`;

  const save = async () => {
    if (!word) return;
    try {
      const patch: { text?: string; start?: number; end?: number } = {};
      if (draft.text !== word.text) patch.text = draft.text;
      if (draft.start !== word.start) patch.start = draft.start;
      if (draft.end !== word.end) patch.end = draft.end;
      await api.editWord(state.project.id, word.id, patch);
      setMsg("Correction enregistrée.");
      setSelected(null);
      onChanged();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <Section title="Transcription" hint="Whisper.cpp en local (aucun envoi sur Internet). Les horodatages au mot sont approximatifs : vérifiez et corrigez si besoin.">
      <Row label="Noms propres à reconnaître" hint="Aide Whisper à écrire les marques correctement">
        <TextInput value={prompt} onChange={setPrompt} placeholder="DOTENDI, Ouagadougou…" />
      </Row>
      <Row label="Mode" hint={TRANSCRIPTION_MODES[mode].tradeoff}>
        <Select
          value={mode}
          options={[
            { id: "rapide", label: `Rapide${hasFast ? " (medium compressé, glouton)" : " (medium, glouton)"}` },
            { id: "precis", label: "Précis (medium complet, faisceau 5)" },
          ]}
          onChange={setMode}
        />
      </Row>
      {last && transcript ? (
        <p className="text-xs text-zinc-400">
          Transcription actuelle : mode {TRANSCRIPTION_MODES[last.mode].label}, modèle {last.model}. Elle est réutilisée telle quelle quand vous changez les couleurs, zooms, polices ou thèmes : rien n'est recalculé.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" loading={busy} disabled={busy || !state.project.info.hasAudio} onClick={() => {
            // Une nouvelle transcription remplace les mots corrigés à la main : on demande d'abord.
            if (transcript?.edited && !window.confirm("Vos corrections de mots seront remplacées par la nouvelle transcription. Continuer ?")) return;
            onTranscribe(prompt, mode, sameAsLast);
          }}>
          {!transcript ? "Transcrire avec Whisper" : sameAsLast ? "Retranscrire (forcer le recalcul)" : "Retranscrire avec ces réglages"}
        </Button>
        <label className="cursor-pointer rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-500/20 focus-within:ring-2 focus-within:ring-brand">
          Importer un SRT / VTT
          <input
            type="file"
            accept=".srt,.vtt"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                await api.importSrt(state.project.id, await f.text());
                setMsg("Sous-titres importés.");
                onChanged();
              } catch (err) {
                setMsg((err as Error).message);
              }
            }}
          />
        </label>
        <span className="text-xs text-zinc-500">Durée estimée sur ce PC : environ {estimate} ({speed} s de calcul par seconde de vidéo, mode {TRANSCRIPTION_MODES[mode].label.toLowerCase()}).</span>
      </div>
      <InlineJob job={job} onCancel={onCancel} />
      {transcript ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="info">{transcript.words.length} mots</Badge>
            <Badge tone="info">source : {transcript.source}</Badge>
            {transcript.edited ? <Badge tone="ok">corrigée à la main</Badge> : null}
          </div>
          {transcript.warnings.map((w, i) => (
            <p key={i} className="text-xs text-amber-300">
              ⚠ {w}
            </p>
          ))}
          <div className="max-h-72 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-3 leading-8">
            {transcript.words.map((w, i) => {
              const playing = currentSrc !== null && currentSrc >= w.start && currentSrc < w.end;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={(e) => {
                    if (e.shiftKey && selected) {
                      setRangeEnd(w.id);
                      return;
                    }
                    setSelected(w.id);
                    setRangeEnd(null);
                    if (!isCut(w)) onSeekSource(w.start, w.end);
                  }}
                  title={`${w.start.toFixed(2)} → ${w.end.toFixed(2)} s (${w.timing === "whisper" ? "Whisper" : w.timing === "manual" ? "manuel" : "estimé"})${isCut(w) ? " · coupé du montage" : ""}`}
                  aria-pressed={i >= lo && i <= hi}
                  className={`mr-1 rounded px-1 text-sm ${isCut(w) ? "line-through decoration-red-400/80 " : ""}${i >= lo && i <= hi ? "bg-brand text-night font-semibold" : isCut(w) ? "text-zinc-500" : playing ? "bg-brand/30 text-white" : w.timing === "estimated" ? "text-zinc-400 underline decoration-dotted" : "text-zinc-200 hover:bg-white/10"}`}
                >
                  {w.text}
                </button>
              );
            })}
          </div>
          {passage ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-night-sunken p-2 text-xs text-ink-soft">
              <span>
                Passage : {hi - lo + 1} mot{hi > lo ? "s" : ""} · {fmtTime(passage.start)} → {fmtTime(passage.end)} ({(passage.end - passage.start).toFixed(2).replace(".", ",")} s, vidéo d&apos;origine)
                {passageCut > 0.99 ? " · déjà coupé" : passageCut > 0.01 ? " · en partie coupé" : ""}
              </span>
              {passageCut < 0.99 ? (
                <Button variant="danger" onClick={() => onCutPassage(passage)}>
                  Supprimer ce passage
                </Button>
              ) : null}
              {passageCut > 0.01 ? (
                <Button variant="secondary" onClick={() => onRestorePassage(passage)}>
                  Restaurer ce passage
                </Button>
              ) : null}
              <span className="text-ink-muted">Maj + clic sur un autre mot pour étendre la sélection · Ctrl+Z pour annuler.</span>
            </div>
          ) : null}
          {word ? (
            <div className="grid gap-2 rounded-lg border border-brand/40 p-3">
              <Row label="Texte du mot" hint="Plusieurs mots possibles ; vide = supprimer">
                <TextInput value={draft.text} onChange={(v) => setDraft({ ...draft, text: v })} />
              </Row>
              <Row label="Début / fin (s, vidéo d'origine)">
                <span className="flex gap-2">
                  <input type="number" step={0.01} className="w-24 rounded border border-white/15 bg-night-raised px-2 py-1 text-sm text-white" value={draft.start} onChange={(e) => setDraft({ ...draft, start: Number(e.target.value) })} />
                  <input type="number" step={0.01} className="w-24 rounded border border-white/15 bg-night-raised px-2 py-1 text-sm text-white" value={draft.end} onChange={(e) => setDraft({ ...draft, end: Number(e.target.value) })} />
                </span>
              </Row>
              <div className="flex gap-2">
                <Button variant="primary" onClick={() => void save()}>
                  Enregistrer la correction
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSelected(null);
                    setRangeEnd(null);
                  }}
                >
                  Fermer
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">{passage ? "Sélection de plusieurs mots : correction du texte mot par mot (cliquez un seul mot)." : "Cliquez sur un mot pour l'écouter et le corriger ; Maj + clic pour sélectionner un passage à supprimer. Mots soulignés en pointillés : timing estimé ; barrés : coupés du montage."}</p>
          )}
        </>
      ) : (
        <p className="text-xs text-zinc-500">Aucune transcription pour l&apos;instant.</p>
      )}
      {msg ? <p className="text-xs text-zinc-300">{msg}</p> : null}
    </Section>
  );
};

// ---------------- Sous-titres ----------------
const CAPTION_STYLES: { id: CaptionStyleId; label: string }[] = [
  { id: "simple", label: "1. Simple et lisible" },
  { id: "motParMot", label: "2. Dynamique mot par mot" },
  { id: "karaoke", label: "3. Mot prononcé mis en évidence" },
  { id: "motsCles", label: "4. Mots importants colorés" },
  { id: "bandeau", label: "5. Bandeau / encadré" },
  { id: "anime", label: "6. Animation d'entrée et de sortie" },
  { id: "createur", label: "7. Créateur (épais, fort contraste)" },
  { id: "editorial", label: "8. Éditorial (mot clé géant, italique)" },
];

/** Réglages qui définissent un preset typographique (les modifier = preset « personnalisé »). */
/** Couleurs des sous-titres : les modifier à la main détache la palette (elle reste réinitialisable). */
const COLOR_KEYS = new Set(["textColor", "keywordColor", "highlightColor", "strokeColor", "boxColor", "glowColor"]);
const TYPO_KEYS = new Set(["fontFamily", "fontWeight", "letterSpacingEm", "uppercase", "textColor", "highlightColor", "strokePx", "strokeColor", "shadowStrength", "glow", "glowColor", "gloss", "emphasisFontFamily"]);

export const CaptionPanel: React.FC<P & { fontOptions: { id: string; label: string }[] }> = ({ s, set, fontOptions }) => {
  const c = s.captions;
  // Toute modification manuelle d'un réglage typographique fait passer le preset en « personnalisé ».
  const setC = (patch: Partial<typeof c>) =>
    set((cur) => ({ ...cur, captions: { ...cur.captions, ...patch, typoPreset: Object.keys(patch).some((k) => TYPO_KEYS.has(k)) ? "personnalise" : cur.captions.typoPreset, paletteId: Object.keys(patch).some((k) => COLOR_KEYS.has(k)) ? "" : cur.captions.paletteId } }));
  const [available, setAvailable] = useState<Record<string, boolean>>({});
  useEffect(() => {
    // Vérification réelle dans le navigateur : la police est-elle installée et utilisée ?
    const fams = [...new Set([c.fontFamily, c.emphasisFontFamily].filter(Boolean))];
    setAvailable(Object.fromEntries(fams.map((f) => [f, fontIsAvailable(f, c.fontWeight)])));
  }, [c.fontFamily, c.emphasisFontFamily, c.fontWeight]);
  return (
    <Section title="Sous-titres" hint="Placés automatiquement dans la zone sûre (hors des boutons de TikTok / Reels).">
      <Toggle label="Afficher les sous-titres" checked={c.enabled} onChange={(v) => setC({ enabled: v })} />
      <Row label="Style">
        <Select value={c.style} options={CAPTION_STYLES} onChange={(style) => setC({ style })} />
      </Row>
      <div className="grid gap-1">
        <span className="text-sm text-zinc-200">Typographie</span>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(TYPO_PRESETS) as (keyof typeof TYPO_PRESETS)[]).map((id) => (
            <Button key={id} variant={c.typoPreset === id ? "primary" : "secondary"} title={TYPO_PRESETS[id].description} onClick={() => set((cur) => ({ ...cur, captions: { ...applyTypoPreset(cur.captions, id), paletteId: "" } }))}>
              {TYPO_PRESETS[id].label}
            </Button>
          ))}
          {c.typoPreset === "personnalise" ? <Badge tone="info">personnalisé</Badge> : null}
        </div>
        <span className="text-[11px] text-zinc-500">{c.typoPreset !== "personnalise" ? TYPO_PRESETS[c.typoPreset].description : "Réglages modifiés à la main."}</span>
      </div>
      <CaptionPaletteSection c={c} set={set} />
      <Row label="Police des mots-clés" hint="Vide = même police que le texte">
        <Select value={c.emphasisFontFamily} options={[{ id: "", label: "— même police —" }, ...fontOptions]} onChange={(emphasisFontFamily) => setC({ emphasisFontFamily })} />
      </Row>
      <div className="flex flex-wrap gap-1 text-xs">
        {Object.entries(available).map(([f, ok]) => (
          <Badge key={f} tone={ok ? "ok" : "err"}>
            {f} : {ok ? "disponible" : "absente (police de secours utilisée)"}
          </Badge>
        ))}
      </div>
      <Row label="Couleur du contour">
        <ColorInput value={c.strokeColor} onChange={(v) => setC({ strokeColor: v })} />
      </Row>
      <Row label="Ombre douce">
        <Slider value={c.shadowStrength} min={0} max={1} step={0.05} onChange={(v) => setC({ shadowStrength: v })} />
      </Row>
      <Row label="Lueur" hint="0 = aucune">
        <Slider value={c.glow} min={0} max={1} step={0.05} onChange={(v) => setC({ glow: v })} />
      </Row>
      <Row label="Couleur de la lueur">
        <ColorInput value={c.glowColor} onChange={(v) => setC({ glowColor: v })} />
      </Row>
      <Row label="Reflet brillant" hint="0 = texte plat ; subtil vers 0,3 ; marqué au-delà de 0,6">
        <Slider value={c.gloss} min={0} max={1} step={0.05} onChange={(v) => setC({ gloss: v })} />
      </Row>
      <Row label="Police">
        <Select value={c.fontFamily} options={fontOptions} onChange={(fontFamily) => setC({ fontFamily })} />
      </Row>
      <Row label="Taille" hint="Pour une largeur de 1080 px">
        <Slider value={c.fontSizePx} min={36} max={130} step={1} digits={0} unit=" px" onChange={(v) => setC({ fontSizePx: v })} />
      </Row>
      <Row label="Graisse">
        <Slider value={c.fontWeight} min={400} max={900} step={100} digits={0} onChange={(v) => setC({ fontWeight: v })} />
      </Row>
      <Row label="Espacement des lettres">
        <Slider value={c.letterSpacingEm} min={-0.05} max={0.2} step={0.01} unit=" em" onChange={(v) => setC({ letterSpacingEm: v })} />
      </Row>
      <Row label="Position verticale" hint="0 = haut, 1 = bas (bornée à la zone sûre)">
        <Slider value={c.positionY} min={0.1} max={0.9} step={0.01} onChange={(v) => setC({ positionY: v })} />
      </Row>
      <Row label="Mots par écran">
        <Slider value={c.maxWordsPerPage} min={1} max={10} step={1} digits={0} onChange={(v) => setC({ maxWordsPerPage: v })} />
      </Row>
      <Row label="Caractères par ligne">
        <Slider value={c.maxCharsPerLine} min={8} max={32} step={1} digits={0} onChange={(v) => setC({ maxCharsPerLine: v })} />
      </Row>
      <Row label="Couleur du texte">
        <ColorInput value={c.textColor} onChange={(v) => setC({ textColor: v })} />
      </Row>
      <Row label="Couleur du mot prononcé">
        <ColorInput value={c.highlightColor} onChange={(v) => setC({ highlightColor: v })} />
      </Row>
      <Row label="Couleur des mots-clés">
        <ColorInput value={c.keywordColor} onChange={(v) => setC({ keywordColor: v })} />
      </Row>
      <Row label="Couleur du bandeau">
        <ColorInput value={c.boxColor} onChange={(v) => setC({ boxColor: v })} />
      </Row>
      <Row label="Contour">
        <Slider value={c.strokePx} min={0} max={14} step={1} digits={0} unit=" px" onChange={(v) => setC({ strokePx: v })} />
      </Row>
      <Toggle label="Ombre portée" checked={c.shadow} onChange={(v) => setC({ shadow: v })} />
      <Toggle label="Majuscules" checked={c.uppercase} onChange={(v) => setC({ uppercase: v })} />
      <Row label="Mots-clés" hint="Séparés par des virgules. Chiffres et « ! » sont déjà mis en valeur.">
        <TextInput value={c.keywords.join(", ")} onChange={(v) => setC({ keywords: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="gratuit, résultat, clients" />
      </Row>
    </Section>
  );
};

// ---------------- Zooms et effets ----------------
const ZOOM_OPTIONS = (Object.keys(ZOOM_PRESETS) as ZoomKind[]).map((k) => ({ id: k, label: ZOOM_PRESETS[k].label }));
const EFFECT_OPTIONS = (Object.keys(EFFECT_LABELS) as EffectKind[]).map((k) => ({ id: k, label: EFFECT_LABELS[k].label }));

type FaceMarking = { marking: boolean; setMarking: (v: boolean) => void; size: number; setSize: (v: number) => void; currentSrc: number | null };
type FaceAuto = { run: { frames: number; found: number } | null; durationSec: number; secondsPerSecond: number; detecting: boolean; onDetect: () => void };
const FACE_MODE_OPTIONS = [
  { id: "auto" as const, label: "Automatique (détection du visage)" },
  { id: "manuel" as const, label: "Manuel (repères cliqués)" },
];

export const MotionPanel: React.FC<P & { currentEdit: number; plan: EditPlan | null; catalog: AssetEntry[] | null; face: FaceMarking; auto: FaceAuto }> = ({ s, set, currentEdit, plan, catalog, face, auto }) => {
  const z = s.zoom;
  const e = s.effects;
  const setZ = (patch: Partial<typeof z>) => set((cur) => ({ ...cur, zoom: { ...cur.zoom, ...patch } }));
  const setE = (patch: Partial<typeof e>) => set((cur) => ({ ...cur, effects: { ...cur.effects, ...patch } }));
  const [manualKind, setManualKind] = useState<ZoomKind>("rapideIn");
  const [fxKind, setFxKind] = useState<EffectKind>("carteTitre");
  const [fxText, setFxText] = useState("");
  const [fxDur, setFxDur] = useState(2);
  const lotties = (catalog ?? []).filter((a) => a.type === "lottie" && a.validation.errors.length === 0);
  const [lottiePath, setLottiePath] = useState<string>("");
  return (
    <>
      <Section title="Cadrage sur le visage" hint="Le zoom vise le visage : échelle et position sont animées ensemble, le front et le menton restent dans le cadre, jamais de bande noire.">
        <Toggle label="Cadrer les zooms sur le visage" checked={z.followFace} onChange={(v) => setZ({ followFace: v })} />
        <Row label="Position du visage">
          <Select
            value={z.faceMode}
            options={FACE_MODE_OPTIONS}
            onChange={(faceMode) => {
              if (faceMode === "auto") face.setMarking(false); // le marquage n'existe qu'en mode Manuel
              setZ({ faceMode });
            }}
          />
        </Row>
        {z.faceMode === "auto" ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" loading={auto.detecting} disabled={auto.detecting} onClick={auto.onDetect}>
                {auto.run ? "Relancer la détection" : "Détecter le visage"}
              </Button>
              <span className="text-xs text-zinc-400">Analyse locale, environ {Math.max(1, Math.round(auto.durationSec * auto.secondsPerSecond))} s sur ce PC.</span>
            </div>
            {auto.run ? (
              auto.run.found > 0 ? (
                <p className="text-xs text-zinc-300">
                  Visage trouvé sur {Math.round((auto.run.found / Math.max(1, auto.run.frames)) * 100)} % des images ({auto.run.found}/{auto.run.frames}).
                </p>
              ) : (
                <p className="text-xs text-amber-200">Aucun visage trouvé : les zooms visent le point d&apos;ancrage.</p>
              )
            ) : null}
          </div>
        ) : null}
        {z.faceMode === "manuel" ? (<>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={face.marking ? "primary" : "secondary"} onClick={() => face.setMarking(!face.marking)}>
            {face.marking ? "Terminer le marquage" : "Marquer le visage sur l'aperçu"}
          </Button>
          <span className="text-xs text-zinc-400">{face.marking ? "Avancez la vidéo puis cliquez sur le visage. Un repère tous les quelques secondes suffit s'il bouge." : `${z.faceKeyframes.length} repère(s) de visage.`}</span>
        </div>
        <Row label="Taille du visage" hint="Hauteur menton → front, en part de l'image">
          <Slider value={face.size} min={0.08} max={0.6} step={0.01} onChange={face.setSize} />
        </Row>
        {z.faceKeyframes.length ? (
          <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
            {z.faceKeyframes.map((k) => (
              <li key={k.t} className="flex items-center justify-between rounded border border-white/10 px-2 py-1 text-zinc-300">
                {k.t.toFixed(2)} s (source) · x {Math.round(k.x * 100)} % · y {Math.round(k.y * 100)} % · taille {Math.round(k.h * 100)} %
                <Button variant="ghost" onClick={() => setZ({ faceKeyframes: z.faceKeyframes.filter((x) => x.t !== k.t) })}>Retirer</Button>
              </li>
            ))}
          </ul>
        ) : null}
        {z.faceKeyframes.length ? <Button variant="ghost" className="w-fit" onClick={() => setZ({ faceKeyframes: [] })}>Effacer tous les repères</Button> : null}
        </>) : null}
        <Row label="Fluidité" hint="Durée des mouvements (1 = normal, 2 = très doux)">
          <Slider value={z.smoothness} min={0.6} max={2.5} step={0.05} unit="×" onChange={(v) => setZ({ smoothness: v })} />
        </Row>
        <Row label="Recentrage du visage" hint="0 = reste en place, 1 = rejoint la cible pendant le zoom">
          <Slider value={z.recenter} min={0} max={1} step={0.05} onChange={(v) => setZ({ recenter: v })} />
        </Row>
        <Row label="Hauteur du visage à l'écran" hint="Position visée pendant le zoom (0 = haut)">
          <Slider value={z.targetY} min={0.2} max={0.6} step={0.01} onChange={(v) => setZ({ targetY: v })} />
        </Row>
      </Section>
      <Section title="Zooms (caméra virtuelle)" hint="Zooms déterministes et continus : chaque mouvement part de l'échelle réelle, courbes sans à-coup.">
        <Toggle label="Activer les zooms" checked={z.enabled} onChange={(v) => setZ({ enabled: v })} />
        <Row label="Intensité">
          <Slider value={z.intensity} min={0} max={1.5} step={0.05} onChange={(v) => setZ({ intensity: v })} />
        </Row>
        <Row label="Zoom maximal">
          <Slider value={z.maxScale} min={1} max={1.8} step={0.01} unit="×" onChange={(v) => setZ({ maxScale: v })} />
        </Row>
        <Row label="Point d'ancrage horizontal" hint="0,5 = centre">
          <Slider value={z.anchorX} min={0} max={1} step={0.01} onChange={(v) => setZ({ anchorX: v })} />
        </Row>
        <Row label="Point d'ancrage vertical" hint="Placez-le sur le visage (≈ 0,35)">
          <Slider value={z.anchorY} min={0} max={1} step={0.01} onChange={(v) => setZ({ anchorY: v })} />
        </Row>
        <Toggle label="Alterner cadrage normal / rapproché à chaque coupe" hint="Masque les sauts d'image des coupes" checked={z.alternateOnCuts} onChange={(v) => setZ({ alternateOnCuts: v })} />
        <Row label="Cadrage rapproché">
          <Slider value={z.alternateScale} min={1} max={1.3} step={0.01} unit="×" onChange={(v) => setZ({ alternateScale: v })} />
        </Row>
        <Toggle label="Zoom automatique sur les mots-clés" checked={z.onKeywords} onChange={(v) => setZ({ onKeywords: v })} />
        <Row label="Type de zoom sur mot-clé">
          <Select value={z.keywordZoom} options={ZOOM_OPTIONS} onChange={(keywordZoom) => setZ({ keywordZoom })} />
        </Row>
        <Toggle label="Zoom au début de chaque phrase" hint="Repéré par la ponctuation de la transcription" checked={z.onSentences} onChange={(v) => setZ({ onSentences: v })} />
        <Row label="Type de zoom de phrase">
          <Select value={z.sentenceZoom} options={ZOOM_OPTIONS} onChange={(sentenceZoom) => setZ({ sentenceZoom })} />
        </Row>
        <Toggle label="Micro-zooms rythmiques" checked={z.rhythm} onChange={(v) => setZ({ rhythm: v })} />
        <Row label="Rythme">
          <Slider value={z.rhythmEverySec} min={2} max={15} step={0.5} unit=" s" onChange={(v) => setZ({ rhythmEverySec: v })} />
        </Row>
        <Row label="Transition aux coupes" hint="Appliquée à certaines coupes seulement, avec un son de transition">
          <Select
            value={z.cutTransition}
            options={[
              { id: "aucune", label: "Aucune (coupe franche)" },
              { id: "zoom", label: "Petit zoom d'impact" },
              { id: "glissement", label: "Glissement rapide avec flou" },
            ]}
            onChange={(cutTransition) => setZ({ cutTransition })}
          />
        </Row>
        <Row label="Écart minimal entre transitions">
          <Slider value={z.cutTransitionMinGapSec} min={1} max={15} step={0.5} unit=" s" onChange={(v) => setZ({ cutTransitionMinGapSec: v })} />
        </Row>
        <Row label="Écart minimal entre zooms">
          <Slider value={z.minGapSec} min={0} max={10} step={0.5} unit=" s" onChange={(v) => setZ({ minGapSec: v })} />
        </Row>
        <Row label="Ajouter un zoom manuel" hint={`À la position actuelle de l'aperçu (${fmtTime(currentEdit)})`}>
          <span className="flex gap-2">
            <Select value={manualKind} options={ZOOM_OPTIONS} onChange={setManualKind} />
            <Button onClick={() => setZ({ manual: [...z.manual, makeZoom(manualKind, currentEdit, z.intensity, { x: z.anchorX, y: z.anchorY }, "manuel")] })}>Ajouter</Button>
          </span>
        </Row>
        {z.manual.length ? (
          <ul className="space-y-1 text-xs">
            {z.manual.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded border border-white/10 px-2 py-1 text-zinc-300">
                {ZOOM_PRESETS[m.kind].label} à {fmtTime(m.start)}
                <Button variant="ghost" onClick={() => setZ({ manual: z.manual.filter((x) => x.id !== m.id) })}>
                  Retirer
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {plan ? <p className="text-xs text-zinc-500">{plan.zooms.length} zoom(s) dans le montage actuel.</p> : null}
        <Unavailable>détection automatique du visage : aucune bibliothèque de détection n&apos;est installée et le navigateur n&apos;en fournit pas. Marquez le visage à la main ci-dessous (détection automatique possible avec un modèle à télécharger, sur votre accord).</Unavailable>
      </Section>

      <Section title="Effets visuels" hint="Chaque effet est optionnel. À utiliser quand il sert le propos.">
        <Toggle label="Activer les effets" checked={e.enabled} onChange={(v) => setE({ enabled: v })} />
        <Toggle label="Flash sur les punchlines" checked={e.flashOnPunchline} onChange={(v) => setE({ flashOnPunchline: v })} />
        <Toggle label="Shake léger sur les punchlines" checked={e.shakeOnPunchline} onChange={(v) => setE({ shakeOnPunchline: v })} />
        <Row label="Intensité du shake">
          <Slider value={e.shakeIntensity} min={0} max={1} step={0.05} onChange={(v) => setE({ shakeIntensity: v })} />
        </Row>
        <Row label="Fondu d'ouverture">
          <Slider value={e.fadeInSec} min={0} max={2} step={0.05} unit=" s" onChange={(v) => setE({ fadeInSec: v })} />
        </Row>
        <Row label="Fondu de fin">
          <Slider value={e.fadeOutSec} min={0} max={3} step={0.05} unit=" s" onChange={(v) => setE({ fadeOutSec: v })} />
        </Row>
        <Toggle label="Barre de progression décorative" checked={e.progressBar} onChange={(v) => setE({ progressBar: v })} />
        <Row label="Ajouter un effet" hint={`À ${fmtTime(currentEdit)}`}>
          <span className="grid gap-2">
            <Select value={fxKind} options={EFFECT_OPTIONS} onChange={setFxKind} />
            {fxKind === "lottie" ? (
              lotties.length ? (
                <Select value={lottiePath} options={[{ id: "", label: "— choisir une animation —" }, ...lotties.map((a) => ({ id: a.path, label: `${a.name} (${a.durationSec ?? "?"} s)` }))]} onChange={setLottiePath} />
              ) : (
                <span className="text-xs text-zinc-500">Aucune animation Lottie dans la bibliothèque (public/assets/lottie/).</span>
              )
            ) : null}
            <span className="flex gap-2">
              <TextInput
                value={fxText}
                onChange={setFxText}
                placeholder={fxKind === "graphique" ? "Valeurs : 30, 55, 80" : fxKind === "compteur" ? "Nombre cible, ex. 250" : fxKind === "emoji" ? "Émoji, ex. 🔥" : "Texte (optionnel)"}
              />
              <input type="number" min={0.2} max={10} step={0.1} className="w-20 rounded border border-white/15 bg-night-raised px-2 text-sm text-white" value={fxDur} onChange={(ev) => setFxDur(Number(ev.target.value))} title="Durée (s)" />
              <Button
                disabled={fxKind === "lottie" && !lottiePath}
                onClick={() =>
                  setE({
                    manual: [
                      ...e.manual,
                      {
                        id: stableId("fx", fxKind, currentEdit.toFixed(3), e.manual.length),
                        kind: fxKind,
                        start: currentEdit,
                        duration: fxDur,
                        intensity: 0.6,
                        text: fxKind === "graphique" ? undefined : fxText || undefined,
                        x: 0.5,
                        y: fxKind === "carteTitre" ? 0.18 : fxKind === "texteAnime" ? 0.3 : 0.35,
                        value: fxKind === "compteur" ? Number(fxText.replace(/[^\d]/g, "")) || 100 : undefined,
                        values: fxKind === "graphique" ? fxText.split(/[,; ]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0).slice(0, 8) : undefined,
                        media: fxKind === "lottie" && lottiePath ? { kind: "builtin", path: lottiePath } : undefined,
                        scale: fxKind === "lottie" ? 0.35 : undefined,
                        source: "manuel",
                      },
                    ],
                  })
                }
              >
                Ajouter
              </Button>
            </span>
          </span>
        </Row>
        {e.manual.length ? (
          <ul className="space-y-1 text-xs">
            {e.manual.map((m) => (
              <li key={m.id} className="flex items-center justify-between rounded border border-white/10 px-2 py-1 text-zinc-300">
                {EFFECT_LABELS[m.kind].label} à {fmtTime(m.start)} ({m.duration} s){m.text ? ` — « ${m.text} »` : ""}
                <Button variant="ghost" onClick={() => setE({ manual: e.manual.filter((x) => x.id !== m.id) })}>
                  Retirer
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </Section>
    </>
  );
};

// ---------------- Audio : musique + SFX ----------------
const AudioPreview: React.FC<{ src: string }> = ({ src }) => <audio controls preload="none" src={src} className="h-8 w-full" />;

export const AudioPanel: React.FC<P & { state: ProjectState; currentEdit: number; onAssetsChanged: () => void; plan: EditPlan | null; catalog: AssetEntry[] | null; denoise: { missing: boolean; preparing: boolean; onPrepare: () => void } }> = ({ s, set, state, currentEdit, onAssetsChanged, plan, catalog, denoise }) => {
  const m = s.music;
  const fx = s.sfx;
  const setM = (patch: Partial<typeof m>) => set((cur) => ({ ...cur, music: { ...cur.music, ...patch } }));
  const setFx = (patch: Partial<typeof fx>) => set((cur) => ({ ...cur, sfx: { ...cur.sfx, ...patch } }));
  const [upCat, setUpCat] = useState<SfxCategory>("pop");
  const [manualCat, setManualCat] = useState<SfxCategory>("impact");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [folderMsg, setFolderMsg] = useState<string | null>(null);
  const musics = state.assets.filter((a) => a.kind === "musique");
  const libraryMusic = (catalog ?? []).filter((a) => a.type === "music" && a.validation.errors.length === 0);
  const libraryMusicCount = libraryMusic.length;
  const [autoMsg, setAutoMsg] = useState<string | null>(null);
  // Durée du montage (choix automatique : un morceau qui la couvre est préféré, sinon boucle).
  const autoDurationSec = plan ? plan.durationInFrames / plan.fps : 60;
  // Mesures de la musique choisie (faites une fois, gardées dans le projet) et volume proposé.
  const musicKey = m.media ? `${m.media.kind}:${m.media.path}` : null;
  const measured = musicKey ? (state.project.musicLoudness?.[musicKey] ?? null) : null;
  const [advice, setAdvice] = useState<{ key: string; volume: number; explanation: string } | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const suggestVolume = async () => {
    if (!m.media || !musicKey) return;
    setMeasuring(true);
    setMsg(null);
    try {
      const [voice, music] = await Promise.all([api.voiceLoudness(state.project.id), api.musicLoudness(state.project.id, m.media)]);
      const r = recommendMusicVolume(voice.voiceLufs, music.lufs, m.ducking, m.duckLevel);
      setAdvice({ key: musicKey, volume: r.volume, explanation: r.explanation });
      onAssetsChanged();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setMeasuring(false);
    }
  };
  const base = `/api/editor/projects/${state.project.id}/file/`;
  const urlOf = (ref: { kind: string; path: string }) => (ref.kind === "builtin" ? `/${ref.path}` : `${base}${ref.path.split("/").map(encodeURIComponent).join("/")}`);

  const upload = async (kind: "musique" | "sfx", file: File, rename?: string) => {
    setBusy(kind);
    setMsg(null);
    try {
      const f = rename ? new File([file], rename, { type: file.type }) : file;
      const res = (await uploadFile(`/api/editor/projects/${state.project.id}/assets?kind=${kind}`, f, () => {})) as { relPath: string };
      if (kind === "musique") setM({ enabled: true, media: { kind: "project", path: res.relPath } });
      onAssetsChanged();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Section title="Voix" hint="Piste principale issue de la vidéo.">
        <Row label="Volume de la voix">
          <Slider value={s.audio.voiceVolume} min={0} max={2} step={0.05} unit="×" onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, voiceVolume: v } }))} />
        </Row>
        <Row label="Micro-fondu aux coupes" hint="Évite les clics audio">
          <Slider value={s.audio.cutFadeFrames} min={0} max={4} step={1} digits={0} unit=" img" onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, cutFadeFrames: v } }))} />
        </Row>
        <Toggle label="Normaliser le niveau sonore à l'export" hint="Mesure EBU R128 en 2 passes ; la vidéo n'est pas réencodée" checked={s.audio.normalize} onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, normalize: v } }))} />
        <Toggle
          label="Protection anti-saturation"
          hint="Mesure la crête après le rendu ; applique un limiteur seulement si elle dépasse l'objectif ci-dessous"
          checked={s.audio.clipGuard}
          onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, clipGuard: v } }))}
        />
        <Row label="Crête maximale (true peak)">
          <Slider value={s.audio.truePeakDb} min={-6} max={-0.5} step={0.5} digits={1} unit=" dBTP" onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, truePeakDb: v } }))} />
        </Row>
        <Row label="Objectif de sonie" hint="−14 LUFS : valeur courante des plateformes">
          <Slider value={s.audio.targetLufs} min={-24} max={-9} step={0.5} digits={1} unit=" LUFS" onChange={(v) => set((c) => ({ ...c, audio: { ...c.audio, targetLufs: v } }))} />
        </Row>
      </Section>

      <LibraryMusicPicker s={s} set={set} state={state} catalog={catalog} />
      <Section title="Réduction du bruit de fond" hint="Filtre FFmpeg (afftdn) sur la voix. Le fichier original n'est jamais modifié : une copie traitée est créée et peut être abandonnée à tout moment.">
        <Row label="Niveau">
          <Select value={s.audio.denoise} options={(["off", "moderee", "forte"] as const).map((id) => ({ id, label: DENOISE_LABELS[id] }))} onChange={(denoise) => set((cur) => ({ ...cur, audio: { ...cur.audio, denoise } }))} />
        </Row>
        {!state.project.info.hasAudio ? <p className="text-xs text-zinc-400">Cette vidéo n'a pas de piste audio : rien à débruiter.</p> : null}
        {s.audio.denoise !== "off" && state.project.info.hasAudio ? (
          <>
            <p className="text-xs text-amber-200">Une réduction forte peut adoucir les consonnes (s, ch, f) et créer un son « métallique ». Écoutez le résultat ; revenez à « Désactivée » pour retrouver le son original.</p>
            <div className="flex flex-wrap items-center gap-2">
              {denoise.missing ? (
                <Button variant="primary" loading={denoise.preparing} disabled={denoise.preparing || !state.project.info.hasAudio} onClick={denoise.onPrepare}>
                  Préparer l'aperçu traité
                </Button>
              ) : (
                <Badge tone="ok">Traitement actif dans l'aperçu et l'export</Badge>
              )}
              <span className="text-xs text-zinc-400">{denoise.missing ? "L'aperçu joue encore le son original. L'export applique le traitement automatiquement." : "Vous entendez la version traitée."}</span>
            </div>
          </>
        ) : null}
      </Section>
      <Section title="Musique de fond" hint="Utilisez uniquement des musiques dont vous avez les droits.">
        <Toggle label="Ajouter une musique" checked={m.enabled} onChange={(v) => setM({ enabled: v })} />
        <Row label="Fichier">
          <span className="grid gap-2">
            <Select
              value={m.media ? `${m.media.kind}:${m.media.path}` : ""}
              options={[
                { id: "", label: musics.length || m.media ? "— choisir —" : "— aucune musique importée —" },
                ...libraryMusic.map((a) => ({ id: `builtin:${a.path}`, label: `${a.name} (bibliothèque · ${droitsAudio(a).libelle})` })),
                ...(m.media?.kind === "builtin" && !libraryMusic.some((a) => a.path === m.media!.path) ? [{ id: `builtin:${m.media.path}`, label: `${m.media.path.split("/").pop()} (bibliothèque)` }] : []),
                ...musics.map((a) => ({ id: `project:${a.path}`, label: `${a.name} (importée dans le projet)` })),
              ]}
              onChange={(v) => {
                if (!v) return setM({ media: null });
                const [kind, ...rest] = v.split(":");
                setM({ media: { kind: kind as "project" | "builtin", path: rest.join(":") } });
              }}
            />
            {libraryMusic.length ? (
              <Button
                variant="secondary"
                className="w-fit"
                onClick={() => {
                  // Choix automatique parmi les morceaux utilisables (droits vérifiés ou autorisés par le propriétaire).
                  const c = choisirMusique(libraryMusic, { dureeSec: Math.max(1, autoDurationSec), graine: state.project.id, mots: state.project.name });
                  if (!c) return setAutoMsg("Aucun morceau utilisable : droits ni vérifiés ni autorisés par le propriétaire.");
                  setM({ enabled: true, media: { kind: "builtin", path: c.morceau.path }, loop: c.morceau.durationSec !== null && c.morceau.durationSec < autoDurationSec ? true : m.loop });
                  setAutoMsg(`« ${c.morceau.name} » choisie automatiquement : ${c.raison}.`);
                }}
              >
                Choisir automatiquement
              </Button>
            ) : null}
            {autoMsg ? <span className="text-xs text-zinc-400">{autoMsg}</span> : null}
            {m.media?.kind === "builtin" ? <span className="text-xs text-zinc-400">Droits : {droitsAudio(libraryMusic.find((a) => a.path === m.media!.path)).libelle}</span> : null}
            <label className="cursor-pointer text-xs text-brand underline">
              {busy === "musique" ? "Import…" : "Importer une musique (MP3, WAV, M4A…)"}
              <input type="file" accept=".mp3,.wav,.m4a,.aac,.ogg,.flac" className="hidden" onChange={(e) => e.target.files?.[0] && void upload("musique", e.target.files[0])} />
            </label>
            {m.media ? <AudioPreview src={urlOf(m.media)} /> : null}
            {!m.media && !musics.length && !libraryMusicCount ? (
              <p className="text-xs text-zinc-400">Aucune musique disponible : le projet n'en contient pas et la bibliothèque (public/assets/music) est vide. Importez un fichier dont vous avez les droits ; rien n'est téléchargé automatiquement.</p>
            ) : null}
            {m.media ? (
              <span className="grid gap-2">
                {measured ? (
                  <span className="text-xs text-zinc-400">
                    Durée {measured.durationSec !== null ? fmtTime(measured.durationSec) : "inconnue"} · sonie {measured.lufs.toFixed(1)} LUFS · crête {measured.truePeakDb.toFixed(1)} dBTP
                  </span>
                ) : null}
                <span className="flex flex-wrap gap-2">
                  <Button variant="secondary" loading={measuring} onClick={() => void suggestVolume()}>
                    Suggérer un volume mesuré
                  </Button>
                  <Button variant="danger" onClick={() => { setM({ media: null, enabled: false }); setAdvice(null); }}>
                    Retirer du montage
                  </Button>
                </span>
                {advice && advice.key === musicKey ? (
                  <span className="grid gap-1 rounded-md border border-white/10 p-2 text-xs text-zinc-300">
                    <span>{advice.explanation}</span>
                    <Button variant="primary" className="w-fit" onClick={() => setM({ volume: advice.volume })}>
                      Appliquer le volume {advice.volume}
                    </Button>
                  </span>
                ) : null}
                <span className="text-[11px] text-zinc-500">« Retirer du montage » garde le fichier : il reste dans la liste.</span>
              </span>
            ) : null}
          </span>
        </Row>
        <Row label="Volume">
          <Slider value={m.volume} min={0} max={1} step={0.01} onChange={(v) => setM({ volume: v })} />
        </Row>
        <Row label="Démarrer la musique à" hint="Position dans le fichier musical">
          <Slider value={m.startOffsetSec} min={0} max={180} step={0.5} unit=" s" onChange={(v) => setM({ startOffsetSec: v })} />
        </Row>
        <Row label="Durée de la musique" hint="0 = jusqu'à la fin de la vidéo">
          <Slider value={m.durationSec} min={0} max={Math.ceil(plan ? plan.durationInFrames / plan.fps : 60)} step={0.5} unit=" s" onChange={(v) => setM({ durationSec: v })} />
        </Row>
        <Row label="Fondu d'entrée">
          <Slider value={m.fadeInSec} min={0} max={5} step={0.1} unit=" s" onChange={(v) => setM({ fadeInSec: v })} />
        </Row>
        <Row label="Fondu de sortie">
          <Slider value={m.fadeOutSec} min={0} max={8} step={0.1} unit=" s" onChange={(v) => setM({ fadeOutSec: v })} />
        </Row>
        <Toggle label="Boucler si la musique est plus courte" checked={m.loop} onChange={(v) => setM({ loop: v })} />
        <Toggle label="Baisser la musique pendant la voix (ducking)" hint="Basé sur la présence réelle de voix (détection de silence)" checked={m.ducking} onChange={(v) => setM({ ducking: v })} />
        <Row label="Niveau pendant la voix">
          <Slider value={m.duckLevel} min={0} max={1} step={0.05} onChange={(v) => setM({ duckLevel: v })} />
        </Row>
        <Row label="Attaque / relâchement">
          <span className="grid gap-1">
            <Slider value={m.duckAttackSec} min={0} max={1} step={0.05} unit=" s" onChange={(v) => setM({ duckAttackSec: v })} />
            <Slider value={m.duckReleaseSec} min={0} max={2} step={0.05} unit=" s" onChange={(v) => setM({ duckReleaseSec: v })} />
          </span>
        </Row>
        <Toggle label="Baisser encore la musique sur les punchlines et impacts" checked={m.dipOnPunchlines} onChange={(v) => setM({ dipOnPunchlines: v })} />
        <Row label="Niveau sur les moments forts">
          <Slider value={m.dipLevel} min={0} max={1} step={0.05} onChange={(v) => setM({ dipLevel: v })} />
        </Row>
        {m.ducking && !state.project.silenceRun ? <p className="text-xs text-amber-300">⚠ Sans détection des silences, la voix est considérée présente partout : la musique restera baissée.</p> : null}
      </Section>

      <Section title="Effets sonores (SFX)" hint="Chaque son est déclenché par un événement visuel (zoom, punchline, apparition de texte) ou ajouté à la main.">
        <Toggle label="Activer les SFX" checked={fx.enabled} onChange={(v) => setFx({ enabled: v })} />
        <Row label="Volume des SFX">
          <Slider value={fx.volume} min={0} max={2} step={0.05} unit="×" onChange={(v) => setFx({ volume: v })} />
        </Row>
        <Toggle label="Swoosh sur les zooms rapides" checked={fx.onZoom} onChange={(v) => setFx({ onZoom: v })} />
        <Toggle label="Impact sur les punchlines" checked={fx.onPunchline} onChange={(v) => setFx({ onPunchline: v })} />
        <Toggle label="Pop à chaque apparition de sous-titre" checked={fx.onCaptionPop} onChange={(v) => setFx({ onCaptionPop: v })} />
        <Toggle label="Sons des scènes (entrée + chaque élément qui apparaît)" checked={fx.onScenes} onChange={(v) => setFx({ onScenes: v })} />
        <Row label="Écart minimal (même catégorie)">
          <Slider value={fx.minGapSec} min={0} max={5} step={0.1} unit=" s" onChange={(v) => setFx({ minGapSec: v })} />
        </Row>
        <Row label="Maximum par minute">
          <Slider value={fx.maxPerMinute} min={0} max={60} step={1} digits={0} onChange={(v) => setFx({ maxPerMinute: v })} />
        </Row>
        <Row label="Décalage des sons" hint="Négatif = le son arrive plus tôt">
          <Slider value={fx.offsetSec} min={-0.5} max={0.5} step={0.01} unit=" s" onChange={(v) => setFx({ offsetSec: v })} />
        </Row>
        <div className="grid grid-cols-2 gap-1">
          {SFX_CATEGORIES.map((c) => {
            const count = state.sfxLibrary.filter((a) => a.category === c.id).length;
            return (
              <Toggle key={c.id} label={`${c.label} (${count})`} disabled={count === 0} checked={fx.categories[c.id] && count > 0} onChange={(v) => setFx({ categories: { ...fx.categories, [c.id]: v } })} />
            );
          })}
        </div>
        <Row label="Importer un SFX" hint="Rangé dans la catégorie choisie">
          <span className="flex gap-2">
            <Select value={upCat} options={SFX_CATEGORIES} onChange={setUpCat} />
            <label className="shrink-0 cursor-pointer rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-500/20 focus-within:ring-2 focus-within:ring-brand">
              {busy === "sfx" ? "Import…" : "Fichier…"}
              <input type="file" accept=".mp3,.wav,.m4a,.ogg" className="hidden" onChange={(e) => e.target.files?.[0] && void upload("sfx", e.target.files[0], `${upCat} - ${e.target.files[0].name}`)} />
            </label>
          </span>
        </Row>
        <Row label="Importer un dossier de SFX" hint="Catégorie devinée d'après le nom (whoosh, impact, pop, click…) ; sinon la catégorie choisie ci-dessus">
          <label className="w-fit cursor-pointer rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-500/20 focus-within:ring-2 focus-within:ring-brand">
            {busy === "dossier" ? folderMsg ?? "Import…" : "Choisir un dossier…"}
            <input
              type="file"
              multiple
              className="hidden"
              // Attribut non standard (pris en charge par Chrome et Edge) : sélection d'un dossier entier.
              {...({ webkitdirectory: "" } as Record<string, string>)}
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []).filter((f) => /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(f.name));
                if (!files.length) {
                  setMsg("Aucun fichier audio dans ce dossier.");
                  return;
                }
                setBusy("dossier");
                setMsg(null);
                let done = 0;
                const skipped: string[] = [];
                for (const f of files) {
                  setFolderMsg(`Import ${done + 1}/${files.length}…`);
                  const cat = guessSfxCategory(f.name) ?? upCat;
                  try {
                    await uploadFile(`/api/editor/projects/${state.project.id}/assets?kind=sfx`, new File([f], `${cat} - ${f.name}`, { type: f.type }), () => {});
                    done++;
                  } catch {
                    skipped.push(f.name);
                  }
                }
                setBusy(null);
                setFolderMsg(null);
                setMsg(`${done} son(s) importé(s)${skipped.length ? `, ${skipped.length} refusé(s) : ${skipped.slice(0, 3).join(", ")}` : ""}.`);
                onAssetsChanged();
              }}
            />
          </label>
        </Row>
        <details className="text-sm text-zinc-300">
          <summary className="cursor-pointer text-xs text-zinc-400">Bibliothèque ({state.sfxLibrary.length} sons) — écouter</summary>
          <ul className="mt-2 space-y-1">
            {state.sfxLibrary.map((a) => (
              <li key={a.id} className="grid grid-cols-[1fr_180px] items-center gap-2 text-xs">
                <span>
                  {a.label} <Badge tone="info">{a.category}</Badge>
                </span>
                <AudioPreview src={urlOf(a.media)} />
              </li>
            ))}
          </ul>
        </details>
        <Row label="Ajouter un SFX manuel" hint={`À ${fmtTime(currentEdit)}`}>
          <span className="flex gap-2">
            <Select value={manualCat} options={SFX_CATEGORIES} onChange={setManualCat} />
            <Button onClick={() => setFx({ manual: [...fx.manual, { time: currentEdit, category: manualCat, volume: 0.8 }] })}>Ajouter</Button>
          </span>
        </Row>
        {fx.manual.length ? (
          <ul className="space-y-1 text-xs">
            {fx.manual.map((x, i) => (
              <li key={i} className="flex items-center justify-between rounded border border-white/10 px-2 py-1 text-zinc-300">
                {x.category} à {fmtTime(x.time)}
                <Button variant="ghost" onClick={() => setFx({ manual: fx.manual.filter((_, j) => j !== i) })}>
                  Retirer
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {plan ? <p className="text-xs text-zinc-500">{plan.sfx.length} son(s) placés dans le montage actuel.</p> : null}
        {msg ? <p className="text-xs text-zinc-300">{msg}</p> : null}
      </Section>
    </>
  );
};

/**
 * Musiques de la bibliothèque, regroupées par pack thématique. La musique n'est JAMAIS choisie
 * automatiquement : l'utilisateur écoute, compare et clique « Utiliser ce morceau ».
 */
const LibraryMusicPicker: React.FC<P & { state: ProjectState; catalog: AssetEntry[] | null }> = ({ s, set, state, catalog }) => {
  const [voiceLufs, setVoiceLufs] = useState<number | null>(state.project.voiceLufs ?? null);
  const [measuring, setMeasuring] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pack, setPack] = useState("tous");
  const musics = (catalog ?? []).filter((a) => a.type === "music" && a.validation.errors.length === 0);
  const packs = musicPacks(catalog ?? []);
  const shown = pack === "tous" ? musics : musics.filter((a) => packs.find((p) => p.id === pack)?.assetIds.includes(a.id));
  const currentPack = packs.find((p) => p.id === pack);
  const measure = async () => {
    setMeasuring(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/editor/projects/${state.project.id}/voice-loudness`, { method: "POST" }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error);
      setVoiceLufs(r.data.voiceLufs);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setMeasuring(false);
    }
  };
  return (
    <Section title="Musiques de la bibliothèque" hint="Aucune musique n'est ajoutée sans votre choix. Le volume proposé est un point de départ calculé à partir des niveaux mesurés.">
      {catalog === null ? <p className="text-xs text-zinc-500">Chargement de la bibliothèque…</p> : null}
      <div className="flex flex-wrap gap-1">
        <Button variant={pack === "tous" ? "secondary" : "ghost"} onClick={() => setPack("tous")}>
          Toutes ({musics.length})
        </Button>
        {packs.map((p) => (
          <Button key={p.id} variant={pack === p.id ? "secondary" : "ghost"} onClick={() => setPack(p.id)}>
            {p.name} ({p.assetIds.length})
          </Button>
        ))}
      </div>
      {catalog !== null && musics.length === 0 ? (
        <p className="text-xs text-zinc-400">Aucune musique dans la bibliothèque (public/assets/music/). Ajoutez des fichiers dont vous avez les droits, renseignez leur ambiance et leur licence, puis actualisez le catalogue.</p>
      ) : null}
      {currentPack && currentPack.coverage !== "correct" ? (
        <p className="text-xs text-zinc-400">
          Pack {currentPack.coverage === "vide" ? "vide" : "peu fourni"}. Pistes de recherche : {currentPack.searchKeywords.map((k) => `« ${k} »`).join(", ")} (vérifiez la licence avant tout téléchargement).
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
        <span>Voix de la vidéo : {voiceLufs !== null ? `${voiceLufs} LUFS (mesuré)` : "non mesurée"}</span>
        {voiceLufs === null ? (
          <Button disabled={measuring} onClick={() => void measure()}>
            {measuring ? "Mesure…" : "Mesurer la voix"}
          </Button>
        ) : null}
      </div>
      {shown.map((a) => {
        const advice = recommendMusicVolume(voiceLufs, a.audio?.integratedLufs ?? null, s.music.ducking, s.music.duckLevel);
        const active = s.music.media?.kind === "builtin" && s.music.media.path === a.path;
        return (
          <div key={a.id} className={`grid gap-1 rounded-lg border p-2 text-xs ${active ? "border-brand/60 bg-brand/10" : "border-white/10"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-white">{a.name}</span>
              <span className="flex gap-1">
                {droitsAudio(a).statut === "verifiee" ? <Badge tone="ok">{droitsAudio(a).libelle}</Badge> : droitsAudio(a).statut === "autorisee_proprietaire" ? <Badge tone="warn">{droitsAudio(a).libelle}</Badge> : <Badge tone="err">{droitsAudio(a).libelle}</Badge>}
                {active ? <Badge tone="info">utilisée</Badge> : null}
              </span>
            </div>
            <p className="text-zinc-400">
              {a.durationSec !== null ? `${Math.floor(a.durationSec / 60)} min ${Math.round(a.durationSec % 60)} s` : "durée inconnue"} · {a.mood.length ? `ambiance : ${a.mood.join(", ")}` : "ambiance non renseignée"} · sonie {a.audio?.integratedLufs ?? "?"} LUFS
            </p>
            <audio controls preload="none" src={`/api/library/file/${encodeURIComponent(a.id)}`} className="h-8 w-full" />
            <p className="text-zinc-300">{advice.explanation}</p>
            <Button
              variant="primary"
              className="w-fit"
              onClick={() => {
                set((cur) => ({ ...cur, music: { ...cur.music, enabled: true, media: { kind: "builtin", path: a.path }, volume: advice.volume } }));
                setMsg(`« ${a.name} » utilisée avec le volume ${advice.volume}. Ajustez début, fin, fondus et ducking ci-dessous.`);
              }}
            >
              Utiliser ce morceau (volume {advice.volume})
            </Button>
          </div>
        );
      })}
      {msg ? <p className="text-xs text-zinc-300">{msg}</p> : null}
    </Section>
  );
};

/** Catégorie SFX devinée à partir du nom de fichier (français et anglais). */
const SFX_NAME_HINTS: [SfxCategory, RegExp][] = [
  ["swoosh", /swoosh|swish/i],
  ["whoosh", /whoosh|woosh|wind/i],
  ["impact", /impact|punch|boom|slam/i],
  ["hit", /hit|bass|sub|grave/i],
  ["pop", /pop|bubble|bulle/i],
  ["click", /click|clic|tap|button|bouton/i],
  ["transition", /transition|trans/i],
  ["riser", /riser|rise|montee|montée|build/i],
  ["notification", /notif|ding|bell|alert/i],
  ["ambiance", /ambiance|ambient|ambience|room|atmos/i],
  ["revelation", /reveal|revel|révél|shimmer|sparkle/i],
  ["validation", /success|valid|correct|win|coin|chime/i],
];
export const guessSfxCategory = (name: string): SfxCategory | null => SFX_NAME_HINTS.find(([, re]) => re.test(name))?.[0] ?? null;

// ---------------- B-roll ----------------
export const BrollPanel: React.FC<P & { state: ProjectState; currentEdit: number; currentWordId: string | null; onAssetsChanged: () => void }> = ({ s, set, state, currentEdit, currentWordId, onAssetsChanged }) => {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const media = state.assets.filter((a) => a.kind === "broll");
  const words = state.transcript?.words ?? [];
  const suggestions = suggestMedia(media.map((m) => m.name), words);
  const isImage = (a: Asset) => /\.(png|jpe?g|webp|gif)$/i.test(a.name);

  const add = (a: Asset, start: number, linkedWordId: string | null) =>
    set((cur) => ({
      ...cur,
      brolls: [
        ...cur.brolls,
        { id: stableId("b", a.path, start.toFixed(3), cur.brolls.length), media: { kind: "project", path: a.path }, mediaType: isImage(a) ? "image" : "video", start, duration: 3, srcIn: 0, mode: "pleinEcran", fit: "cover", fadeSec: 0.2, volume: 0, keepAudio: false, linkedWordId },
      ],
    }));
  const patch = (id: string, p: Partial<ProjectSettings["brolls"][number]>) => set((cur) => ({ ...cur, brolls: cur.brolls.map((b) => (b.id === id ? { ...b, ...p } : b)) }));

  return (
    <Section title="B-rolls et illustrations" hint="Vidéos, images, captures, logos. Les suggestions comparent le NOM du fichier aux mots prononcés : vérifiez toujours qu'elles conviennent.">
      <label className="w-fit cursor-pointer rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-500/20 focus-within:ring-2 focus-within:ring-brand">
        {busy ? "Import…" : "Importer des médias (vidéo ou image)…"}
        <input
          type="file"
          multiple
          accept=".mp4,.mov,.m4v,.webm,.png,.jpg,.jpeg,.webp,.gif"
          className="hidden"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            setBusy(true);
            setMsg(null);
            try {
              for (const f of files) await uploadFile(`/api/editor/projects/${state.project.id}/assets?kind=broll`, f, () => {});
              onAssetsChanged();
            } catch (err) {
              setMsg((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      <label className="w-fit cursor-pointer rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-sm text-sky-100 hover:bg-sky-500/20 focus-within:ring-2 focus-within:ring-brand">
        {busy ? "Import…" : "Importer un dossier de médias…"}
        <input
          type="file"
          multiple
          className="hidden"
          {...({ webkitdirectory: "" } as Record<string, string>)}
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []).filter((f) => /\.(mp4|mov|m4v|webm|png|jpe?g|webp|gif)$/i.test(f.name));
            if (!files.length) {
              setMsg("Aucune vidéo ni image dans ce dossier.");
              return;
            }
            setBusy(true);
            setMsg(null);
            const refused: string[] = [];
            for (const f of files) {
              try {
                await uploadFile(`/api/editor/projects/${state.project.id}/assets?kind=broll`, f, () => {});
              } catch {
                refused.push(f.name);
              }
            }
            setBusy(false);
            setMsg(`${files.length - refused.length} média(s) importé(s)${refused.length ? `, refusés : ${refused.slice(0, 3).join(", ")}` : ""}.`);
            onAssetsChanged();
          }}
        />
      </label>
      {media.length === 0 ? <p className="text-xs text-zinc-500">Aucun média importé. Sans média, aucune séquence d&apos;illustration n&apos;est ajoutée.</p> : null}
      {media.map((a) => (
        <div key={a.path} className="flex items-center justify-between gap-2 text-sm text-zinc-300">
          <span className="truncate">{a.name}</span>
          <span className="flex shrink-0 gap-1">
            <Button onClick={() => add(a, currentEdit, null)}>Ajouter à {fmtTime(currentEdit)}</Button>
            <Button disabled={!currentWordId} title="Le B-roll suivra ce mot si les coupes changent" onClick={() => add(a, currentEdit, currentWordId)}>
              Rattacher au mot
            </Button>
          </span>
        </div>
      ))}
      {suggestions.length ? (
        <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2 text-xs text-sky-200">
          <p className="mb-1 font-semibold">Suggestions (nom de fichier ↔ mot prononcé)</p>
          {suggestions.map((sg) => {
            const a = media.find((m) => m.name === sg.file)!;
            return (
              <div key={sg.file} className="flex items-center justify-between gap-2">
                <span>
                  « {sg.file} » ↔ « {sg.word.text} » à {fmtTime(sg.word.start)} (source)
                </span>
                <Button variant="ghost" onClick={() => add(a, 0, sg.word.id)}>
                  Ajouter
                </Button>
              </div>
            );
          })}
        </div>
      ) : null}
      {s.brolls.map((b) => (
        <div key={b.id} className="grid gap-2 rounded-lg border border-white/10 p-3">
          <div className="flex items-center justify-between text-sm text-white">
            <span className="truncate">{b.media.path.split("/").pop()}</span>
            <Button variant="danger" onClick={() => set((cur) => ({ ...cur, brolls: cur.brolls.filter((x) => x.id !== b.id) }))}>
              Retirer
            </Button>
          </div>
          {b.linkedWordId ? <Badge tone="info">rattaché au mot « {words.find((w) => w.id === b.linkedWordId)?.text ?? "?"} »</Badge> : null}
          {!b.linkedWordId ? (
            <Row label="Début dans le montage">
              <Slider value={b.start} min={0} max={Math.max(1, state.project.info.durationSec)} step={0.1} unit=" s" onChange={(v) => patch(b.id, { start: v })} />
            </Row>
          ) : null}
          <Row label="Durée">
            <Slider value={b.duration} min={0.5} max={15} step={0.1} unit=" s" onChange={(v) => patch(b.id, { duration: v })} />
          </Row>
          {b.mediaType === "video" ? (
            <Row label="Point d'entrée dans le média">
              <Slider value={b.srcIn} min={0} max={120} step={0.1} unit=" s" onChange={(v) => patch(b.id, { srcIn: v })} />
            </Row>
          ) : null}
          <Row label="Affichage">
            <Select<BrollMode>
              value={b.mode}
              options={[
                { id: "pleinEcran", label: "Plein écran" },
                { id: "fenetre", label: "Fenêtre (carte au-dessus)" },
                { id: "incrustation", label: "Image dans l'image (coin)" },
              ]}
              onChange={(mode) => patch(b.id, { mode })}
            />
          </Row>
          {b.mode === "incrustation" ? (
            <Row label="Position de l'incrustation" hint="Choisissez un coin qui ne cache pas le visage">
              <Select<NonNullable<typeof b.corner>>
                value={b.corner ?? "hautDroite"}
                options={[
                  { id: "hautDroite", label: "Haut droite" },
                  { id: "hautGauche", label: "Haut gauche" },
                  { id: "milieuDroite", label: "Milieu droite" },
                  { id: "milieuGauche", label: "Milieu gauche" },
                ]}
                onChange={(corner) => patch(b.id, { corner })}
              />
            </Row>
          ) : null}
          <Row label="Recadrage">
            <Select<"cover" | "contain">
              value={b.fit}
              options={[
                { id: "cover", label: "Remplir (recadre)" },
                { id: "contain", label: "Afficher en entier" },
              ]}
              onChange={(fit) => patch(b.id, { fit })}
            />
          </Row>
          <Row label="Fondu">
            <Slider value={b.fadeSec} min={0} max={1.5} step={0.05} unit=" s" onChange={(v) => patch(b.id, { fadeSec: v })} />
          </Row>
          {b.mediaType === "video" ? (
            <>
              <Toggle label="Garder le son du B-roll" checked={b.keepAudio} onChange={(v) => patch(b.id, { keepAudio: v })} />
              <Row label="Volume du B-roll">
                <Slider value={b.volume} min={0} max={1.5} step={0.05} onChange={(v) => patch(b.id, { volume: v })} />
              </Row>
            </>
          ) : null}
        </div>
      ))}
      {msg ? <p className="text-xs text-zinc-300">{msg}</p> : null}
    </Section>
  );
};

// ---------------- Thème ----------------
export const ThemePanel: React.FC<P & { state: ProjectState; fontOptions: { id: string; label: string }[]; onAssetsChanged: () => void }> = ({ s, set, state, fontOptions, onAssetsChanged }) => {
  const t = s.theme;
  const setT = (fn: (th: typeof t) => typeof t) => set((cur) => ({ ...cur, theme: fn(structuredClone(cur.theme)) }));
  const logos = state.assets.filter((a) => a.kind === "logo");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Section title="Thème visuel" hint="Couleurs et typographie centralisées. Le fond bleu sert aux bandeaux et cartes, jamais à remplacer l'image filmée.">
      <Row label="Thème de départ">
        <Select value={t.id} options={THEMES.map((x) => ({ id: x.id, label: x.name }))} onChange={(id) => setT(() => structuredClone(THEMES.find((x) => x.id === id)!))} />
      </Row>
      <Row label="Accent">
        <ColorInput value={t.colors.accent} onChange={(v) => setT((th) => ({ ...th, colors: { ...th.colors, accent: v } }))} />
      </Row>
      <Row label="Couleur secondaire">
        <ColorInput value={t.colors.accent2} onChange={(v) => setT((th) => ({ ...th, colors: { ...th.colors, accent2: v } }))} />
      </Row>
      <Row label="Fond des cartes et bandeaux">
        <ColorInput value={t.colors.background} onChange={(v) => setT((th) => ({ ...th, colors: { ...th.colors, background: v } }))} />
      </Row>
      <Row label="Texte">
        <ColorInput value={t.colors.text} onChange={(v) => setT((th) => ({ ...th, colors: { ...th.colors, text: v } }))} />
      </Row>
      <Row label="Police des titres">
        <Select value={t.fonts.title} options={fontOptions} onChange={(v) => setT((th) => ({ ...th, fonts: { ...th.fonts, title: v } }))} />
      </Row>
      <Toggle label="Afficher le logo" checked={t.logo.enabled} onChange={(v) => setT((th) => ({ ...th, logo: { ...th.logo, enabled: v } }))} />
      <Row label="Logo image" hint="Sinon, le texte ci-dessous est affiché">
        <span className="grid gap-1">
          <Select value={t.logo.media?.path ?? ""} options={[{ id: "", label: "— texte —" }, ...logos.map((a) => ({ id: a.path, label: a.name }))]} onChange={(p) => setT((th) => ({ ...th, logo: { ...th.logo, media: p ? { kind: "project", path: p } : null } }))} />
          <label className="cursor-pointer text-xs text-brand underline">
            Importer un logo (PNG transparent conseillé)
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const res = (await uploadFile(`/api/editor/projects/${state.project.id}/assets?kind=logo`, f, () => {})) as { relPath: string };
                  setT((th) => ({ ...th, logo: { ...th.logo, enabled: true, media: { kind: "project", path: res.relPath } } }));
                  onAssetsChanged();
                } catch (err) {
                  setMsg((err as Error).message);
                }
              }}
            />
          </label>
        </span>
      </Row>
      <Row label="Texte du logo">
        <TextInput value={t.logo.text} onChange={(v) => setT((th) => ({ ...th, logo: { ...th.logo, text: v } }))} />
      </Row>
      <Row label="Position">
        <Select
          value={t.logo.position}
          options={[
            { id: "hautGauche", label: "Haut gauche" },
            { id: "hautDroite", label: "Haut droite" },
            { id: "basGauche", label: "Bas gauche" },
            { id: "basDroite", label: "Bas droite" },
          ]}
          onChange={(position) => setT((th) => ({ ...th, logo: { ...th.logo, position } }))}
        />
      </Row>
      <Row label="Taille">
        <Slider value={t.logo.sizePx} min={16} max={120} step={1} digits={0} unit=" px" onChange={(v) => setT((th) => ({ ...th, logo: { ...th.logo, sizePx: v } }))} />
      </Row>
      <Row label="Opacité">
        <Slider value={t.logo.opacity} min={0.1} max={1} step={0.05} onChange={(v) => setT((th) => ({ ...th, logo: { ...th.logo, opacity: v } }))} />
      </Row>
      {msg ? <p className="text-xs text-red-300">{msg}</p> : null}
    </Section>
  );
};

// ---------------- Export ----------------
export const ExportPanel: React.FC<P & { plan: EditPlan | null }> = ({ s, set, plan }) => {
  const e = s.export;
  const setE = (patch: Partial<typeof e>) => set((cur) => ({ ...cur, export: { ...cur.export, ...patch } }));
  const [picking, setPicking] = useState(false);
  const [pickMsg, setPickMsg] = useState<string | null>(null);
  // Estimation grossière (CRF ≈ débit variable) : indicative, la taille réelle est affichée après l'export.
  const estMb = plan ? ((plan.durationInFrames / plan.fps) * (plan.width * plan.height * plan.fps * 0.07 * Math.pow(0.89, e.crf - 18))) / 8 / 1e6 : null;
  return (
    <Section title="Format et export">
      <Row label="Format">
        <Select<FormatId> value={s.format} options={(Object.keys(FORMATS) as FormatId[]).map((k) => ({ id: k, label: FORMATS[k].label }))} onChange={(format) => set((c) => ({ ...c, format }))} />
      </Row>
      <Row label="Images par seconde">
        <Select value={String(s.fps)} options={["24", "25", "30", "50", "60"].map((x) => ({ id: x, label: `${x} i/s` }))} onChange={(v) => set((c) => ({ ...c, fps: Number(v) }))} />
      </Row>
      <Row label="Nom du fichier" hint="Jamais d'écrasement : un numéro est ajouté si besoin">
        <TextInput value={e.fileName} onChange={(fileName) => setE({ fileName })} />
      </Row>
      <Row label="Dossier d'export" hint="Vide = dossier exports du logiciel. La fenêtre Windows peut s'ouvrir derrière le navigateur.">
        <span className="grid gap-1">
          <span className="flex gap-2">
            <TextInput value={e.outputDir ?? ""} onChange={(v) => setE({ outputDir: v.trim() ? v : null })} placeholder="(dossier exports par défaut)" />
            <Button
              disabled={picking}
              onClick={async () => {
                setPicking(true);
                setPickMsg(null);
                try {
                  const r = await api.pickFolder();
                  if (r.path) setE({ outputDir: r.path });
                  else setPickMsg("Aucun dossier choisi.");
                } catch (err) {
                  setPickMsg((err as Error).message);
                } finally {
                  setPicking(false);
                }
              }}
            >
              {picking ? "Fenêtre ouverte…" : "Parcourir…"}
            </Button>
            {e.outputDir ? (
              <Button variant="ghost" onClick={() => setE({ outputDir: null })}>
                Par défaut
              </Button>
            ) : null}
          </span>
          {pickMsg ? <span className="text-xs text-zinc-400">{pickMsg}</span> : null}
        </span>
      </Row>
      <Row label="Qualité (CRF)" hint="Plus bas = meilleure qualité, fichier plus lourd">
        <Slider value={e.crf} min={16} max={30} step={1} digits={0} onChange={(crf) => setE({ crf })} />
      </Row>
      <Row label="Vitesse d'encodage">
        <Select
          value={e.x264Preset}
          options={[
            { id: "veryfast", label: "Très rapide" },
            { id: "fast", label: "Rapide" },
            { id: "medium", label: "Équilibré (recommandé)" },
            { id: "slow", label: "Lent (fichier plus léger)" },
          ]}
          onChange={(x264Preset) => setE({ x264Preset })}
        />
      </Row>
      {/* Le débit audio n'est plus réglable ici : AAC 192 kb/s (export final) et 128 kb/s (aperçu),
          adaptés aux réseaux sociaux. Le paramètre reste dans le moteur (export.audioBitrate). */}
      <Row label="Échelle de l'aperçu rapide">
        <Slider value={e.previewScale} min={0.25} max={1} step={0.05} unit="×" onChange={(previewScale) => setE({ previewScale })} />
      </Row>
      {plan ? (
        <p className="text-xs text-zinc-400">
          Sortie : {plan.width}×{plan.height}, {plan.fps} i/s, {fmtTime(plan.durationInFrames / plan.fps)} · taille estimée ≈ {estMb ? `${Math.round(estMb)} Mo` : "?"} (indicatif)
        </p>
      ) : null}
    </Section>
  );
};
