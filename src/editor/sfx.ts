import { stableId } from "./math.ts";
import type { CaptionPage, EffectEvent, MediaRef, SfxAsset, SfxCategory, SfxEvent, SfxSettings, ZoomEvent } from "./types.ts";

export const SFX_CATEGORIES: { id: SfxCategory; label: string }[] = [
  { id: "whoosh", label: "Whoosh (déplacements)" },
  { id: "swoosh", label: "Swoosh (zooms)" },
  { id: "impact", label: "Impact (punchlines)" },
  { id: "hit", label: "Hit grave" },
  { id: "pop", label: "Pop (apparitions de texte)" },
  { id: "click", label: "Click (interfaces)" },
  { id: "transition", label: "Transition" },
  { id: "riser", label: "Riser (montées)" },
  { id: "notification", label: "Notification" },
  { id: "ambiance", label: "Ambiance" },
  { id: "revelation", label: "Révélation" },
  { id: "validation", label: "Validation / résultat" },
];

/** SFX fournis avec le projet (public/audio). Les catégories sans fichier restent vides. */
export const BUILTIN_SFX: SfxAsset[] = [
  { id: "builtin-whoosh", category: "whoosh", label: "Whoosh", media: { kind: "builtin", path: "audio/whoosh.wav" }, durationSec: 0.25 },
  { id: "builtin-whoosh-transition", category: "transition", label: "Whoosh (transition)", media: { kind: "builtin", path: "audio/whoosh.wav" }, durationSec: 0.25 },
  { id: "builtin-whoosh-swoosh", category: "swoosh", label: "Whoosh (zoom)", media: { kind: "builtin", path: "audio/whoosh.wav" }, durationSec: 0.25 },
  { id: "builtin-impact", category: "impact", label: "Impact", media: { kind: "builtin", path: "audio/impact.wav" }, durationSec: 0.3 },
  { id: "builtin-impact-hit", category: "hit", label: "Impact grave", media: { kind: "builtin", path: "audio/impact.wav" }, durationSec: 0.3 },
  { id: "builtin-tick", category: "pop", label: "Tick", media: { kind: "builtin", path: "audio/tick.wav" }, durationSec: 0.06 },
  { id: "builtin-tick-click", category: "click", label: "Click", media: { kind: "builtin", path: "audio/tick.wav" }, durationSec: 0.06 },
  { id: "builtin-riser", category: "riser", label: "Riser", media: { kind: "builtin", path: "audio/riser.wav" }, durationSec: 0.8 },
  { id: "builtin-chime", category: "validation", label: "Chime", media: { kind: "builtin", path: "audio/chime.wav" }, durationSec: 0.5 },
  { id: "builtin-chime-reveal", category: "revelation", label: "Chime (révélation)", media: { kind: "builtin", path: "audio/chime.wav" }, durationSec: 0.5 },
];

const MIN_GLOBAL_GAP_SEC = 0.15;

type Candidate = { time: number; category: SfxCategory; volume: number; trigger: SfxEvent["trigger"]; media?: MediaRef; label?: string };

/**
 * Moteur d'événements audio relié à la timeline : chaque son découle d'un événement visuel
 * (zoom, punchline, apparition de texte, effet) ou d'un ajout manuel. Pas de son « au hasard ».
 * - écart minimal entre deux sons, plafond par minute ;
 * - rotation entre les fichiers d'une catégorie pour éviter de répéter le même son à la suite ;
 * - une catégorie sans fichier disponible est ignorée (jamais de fichier inventé).
 */
export const buildSfxEvents = (
  zooms: ZoomEvent[],
  pages: CaptionPage[],
  effects: EffectEvent[],
  library: SfxAsset[],
  s: SfxSettings,
  totalSec: number,
  cutTransitions: number[] = [],
): { events: SfxEvent[]; skipped: string[] } => {
  if (!s.enabled) return { events: [], skipped: [] };
  const cands: Candidate[] = [];

  // Transition visuelle à une coupe → son de transition, calé un peu avant la coupe.
  for (const t of cutTransitions) cands.push({ time: t - 0.1, category: "transition", volume: 0.5, trigger: "effet" });

  if (s.onZoom) {
    for (const z of zooms) {
      if (z.duration > 0 && z.duration <= 0.45 && z.kind !== "microRythme") {
        cands.push({ time: z.start - 0.08, category: "swoosh", volume: 0.6, trigger: "zoom" });
      }
    }
  }
  if (s.onPunchline) {
    for (const z of zooms) {
      if (z.kind === "punchline" || z.kind === "reaction") {
        cands.push({ time: z.start + z.duration, category: "impact", volume: 0.7, trigger: "zoom" });
      }
    }
    for (const e of effects) {
      if (e.kind === "flash") cands.push({ time: e.start, category: "hit", volume: 0.6, trigger: "effet" });
      if (e.kind === "impact") cands.push({ time: e.start, category: "impact", volume: 0.75, trigger: "effet" });
    }
  }
  if (s.onCaptionPop) {
    for (const p of pages) cands.push({ time: p.start, category: "pop", volume: 0.35, trigger: "sous-titre" });
  }
  for (const m of s.manual) cands.push({ time: m.time, category: m.category, volume: m.volume, trigger: "manuel", media: m.media, label: m.label });

  const byCat = new Map<SfxCategory, SfxAsset[]>();
  for (const a of library) byCat.set(a.category, [...(byCat.get(a.category) ?? []), a]);
  const rotation = new Map<SfxCategory, number>();
  const events: SfxEvent[] = [];
  const skipped = new Set<string>();
  const priority = (c: Candidate) => (c.trigger === "manuel" ? 0 : c.trigger === "zoom" ? 1 : c.trigger === "effet" ? 2 : 3);

  for (const c of cands.sort((a, b) => a.time - b.time || priority(a) - priority(b))) {
    const time = Math.max(0, c.time + s.offsetSec);
    if (time >= totalSec) continue;
    if (!s.categories[c.category]) continue;
    if (c.media) {
      // Fichier choisi précisément (assistant ou ajout manuel) : utilisé tel quel.
      events.push({ id: stableId("sfx", c.category, time.toFixed(3), c.media.path), time, category: c.category, assetId: c.label ?? c.media.path, media: c.media, volume: c.volume * s.volume, trigger: c.trigger });
      continue;
    }
    const assets = byCat.get(c.category);
    if (!assets?.length) {
      skipped.add(c.category);
      continue;
    }
    if (c.trigger !== "manuel") {
      // Écart minimal dans la même catégorie (pas de répétition), plancher global anti-empilement.
      if (events.some((e) => e.category === c.category && Math.abs(e.time - time) < s.minGapSec)) continue;
      if (events.some((e) => Math.abs(e.time - time) < MIN_GLOBAL_GAP_SEC)) continue;
      const lastMinute = events.filter((e) => e.time > time - 60 && e.trigger !== "manuel").length;
      if (lastMinute >= s.maxPerMinute) continue;
    }
    const i = rotation.get(c.category) ?? 0;
    rotation.set(c.category, i + 1);
    const asset = assets[i % assets.length];
    events.push({
      id: stableId("sfx", c.category, time.toFixed(3), c.trigger),
      time,
      category: c.category,
      assetId: asset.id,
      media: asset.media,
      volume: c.volume * s.volume,
      trigger: c.trigger,
    });
  }
  // Deux sons au même instant (même fichier ou même déclencheur) auraient le même identifiant :
  // on les rend uniques, sinon l'aperçu React peut en dupliquer ou en omettre un.
  const seen = new Map<string, number>();
  for (const e of events) {
    const n = seen.get(e.id) ?? 0;
    seen.set(e.id, n + 1);
    if (n > 0) e.id = `${e.id}_${n}`;
  }
  return { events, skipped: [...skipped] };
};
