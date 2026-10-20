import type { EditPlan } from "./types.ts";

/**
 * Vue « timeline » du plan de montage (fonctions pures, testées).
 * Tout est exprimé en secondes du MONTAGE, comme le lecteur : la vue lit le plan déjà calculé par
 * `buildEditPlan` et ne modifie ni le plan ni le rendu.
 */
export type TimelineTrackId = "video" | "sousTitres" | "zooms" | "broll" | "scenes" | "voix" | "musique" | "sons";

export type TimelineItem = {
  id: string;
  start: number;
  end: number;
  label: string;
  /** Détail affiché quand l'élément est sélectionné. */
  detail: string;
  /** Élément ponctuel (son) : dessiné comme un repère, pas comme une durée. */
  point?: boolean;
};

export type TimelineTrack = { id: TimelineTrackId; label: string; items: TimelineItem[] };

export type TimelineCut = {
  /** Instant de la coupe dans le montage. */
  at: number;
  /** Durée de source retirée à cet endroit. */
  removedSec: number;
  /** Passage retiré, en temps source (pour le restaurer). */
  src: { start: number; end: number };
};

export type TimelineView = {
  total: number;
  sourceDuration: number;
  removedSec: number;
  cuts: TimelineCut[];
  tracks: TimelineTrack[];
};

const sec = (t: number) => `${t.toFixed(1).replace(".", ",")} s`;
const baseName = (p: string) => p.split(/[\\/]/).pop() ?? p;
const shorten = (s: string, n = 40) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export const buildTimelineView = (plan: EditPlan): TimelineView => {
  const fps = plan.fps;
  const total = plan.durationInFrames / fps;
  const clip = (start: number, end: number) => ({ start: Math.max(0, start), end: Math.min(total, end) });
  const segs = plan.timeline.segments;

  const video: TimelineItem[] = segs.map((s) => {
    const start = s.editStartFrame / fps;
    const end = s.editEndFrame / fps;
    return { id: `seg-${s.index}`, start, end, label: `${s.index + 1}`, detail: `Segment ${s.index + 1} · source ${sec(s.srcStart)} → ${sec(s.srcEnd)}` };
  });
  const between: TimelineCut[] = segs.slice(1).map((s, i) => ({ at: s.editStartFrame / fps, removedSec: Math.max(0, s.srcStart - segs[i].srcEnd), src: { start: segs[i].srcEnd, end: s.srcStart } }));
  // Coupes au tout début et à la toute fin de la source (silence initial ou final) : visibles et restaurables
  // comme les autres ; sinon la timeline annonçait une coupe de moins que le panneau des silences.
  const first = segs[0];
  const last = segs[segs.length - 1];
  const edge = (start: number, end: number, at: number): TimelineCut[] => (end - start > 0.001 ? [{ at, removedSec: end - start, src: { start, end } }] : []);
  const cuts: TimelineCut[] = first ? [...edge(0, first.srcStart, 0), ...between, ...edge(last.srcEnd, plan.cuts.sourceDuration, total)] : [];

  const tracks: TimelineTrack[] = [
    { id: "video", label: "Vidéo", items: video },
    {
      id: "sousTitres",
      label: "Sous-titres",
      items: plan.captions.settings.enabled
        ? plan.captions.pages.map((p, i) => {
            const text = p.words.map((w) => w.text).join(" ");
            return { id: `cap-${i}`, ...clip(p.start, p.end), label: shorten(text, 24), detail: `Sous-titre « ${shorten(text, 80)} »` };
          })
        : [],
    },
    {
      id: "zooms",
      label: "Zooms",
      items: plan.zooms.map((z) => ({
        id: `zoom-${z.id}`,
        ...clip(z.start, z.start + z.duration + z.hold + z.returnDuration),
        label: `×${z.toScale.toFixed(2)}`,
        detail: `Zoom ${z.kind} · ×${z.fromScale.toFixed(2)} → ×${z.toScale.toFixed(2)} (${z.source})`,
      })),
    },
    {
      id: "broll",
      label: "B-roll",
      items: plan.brolls.map((b) => ({ id: `broll-${b.id}`, ...clip(b.start, b.start + b.duration), label: baseName(b.media.path), detail: `B-roll ${baseName(b.media.path)} · ${b.mode}` })),
    },
    {
      id: "scenes",
      label: "Scènes",
      items: plan.scenes.map((s) => ({ id: `scene-${s.id}`, ...clip(s.start, s.start + s.duration), label: s.title || s.items.join(" · ") || s.layout, detail: `Scène ${s.layout}${s.title ? ` « ${shorten(s.title, 60)} »` : ""}` })),
    },
    {
      id: "voix",
      label: "Voix",
      items: plan.voiceIntervals.map((v, i) => ({ id: `voix-${i}`, ...clip(v.start, v.end), label: "", detail: "Voix détectée" })),
    },
    {
      id: "musique",
      label: "Musique",
      items:
        plan.music.enabled && plan.music.media
          ? [{ id: "musique", ...clip(0, plan.music.durationSec > 0 ? plan.music.durationSec : total), label: baseName(plan.music.media.path), detail: `Musique ${baseName(plan.music.media.path)}${plan.music.ducking ? " · baisse sous la voix" : ""}` }]
          : [],
    },
    {
      id: "sons",
      label: "Sons",
      items: plan.sfx.map((e) => ({ id: `sfx-${e.id}`, ...clip(e.time, e.time), label: e.category, detail: `Son ${e.category} (${e.trigger})`, point: true })),
    },
  ];

  return {
    total,
    sourceDuration: plan.cuts.sourceDuration,
    removedSec: plan.cuts.removed.reduce((s, r) => s + (r.end - r.start), 0),
    cuts,
    // Les pistes vides sont masquées, sauf la vidéo (toujours présente).
    tracks: tracks.filter((t) => t.id === "video" || t.items.length > 0),
  };
};

const STEPS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];

/** Graduations de la règle : le plus petit pas qui laisse au moins `minGapPx` entre deux repères. */
export const rulerTicks = (total: number, pxPerSec: number, minGapPx = 64): { step: number; ticks: number[] } => {
  if (!(total > 0) || !(pxPerSec > 0)) return { step: 1, ticks: [] };
  const step = STEPS.find((s) => s * pxPerSec >= minGapPx) ?? STEPS[STEPS.length - 1];
  const ticks: number[] = [];
  // Multiplication plutôt qu'additions successives : pas d'erreur d'arrondi cumulée (0,1 + 0,1 + …).
  for (let i = 0; i * step <= total + 1e-9; i++) ticks.push(Math.round(i * step * 1000) / 1000);
  return { step, ticks };
};

/** Position horizontale (0..1 dans la piste) → instant du montage, borné à la durée. */
export const timeAtRatio = (ratio: number, total: number) => Math.min(total, Math.max(0, ratio * total));

export const TIMELINE_ZOOMS = [1, 2, 4, 8, 16] as const;

/** Niveau de zoom voisin (dir = +1 ou −1), borné aux niveaux disponibles. */
export const stepZoom = (zoom: number, dir: 1 | -1): number => {
  const i = TIMELINE_ZOOMS.findIndex((z) => z >= zoom);
  const cur = i < 0 ? TIMELINE_ZOOMS.length - 1 : i;
  return TIMELINE_ZOOMS[Math.min(TIMELINE_ZOOMS.length - 1, Math.max(0, cur + dir))];
};
