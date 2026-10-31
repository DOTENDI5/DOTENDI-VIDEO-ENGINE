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
/**
 * Un impact déclenché par un zoom au plus toutes les 8 s : sur VIDEO 16, le même impact retombait sur chacun des
 * 4 zooms mots-clés (mesuré le 23/10) — l'effet s'use et ne souligne plus rien.
 */
export const IMPACT_ON_ZOOM_MIN_GAP_SEC = 8;
/** Éléments d'une scène qui reçoivent un « pop » (au-delà, la liste devient un tic sonore). */
const MAX_SCENE_ITEM_SOUNDS = 6;

/** Scène plein écran telle que le moteur SFX la voit (sous-ensemble de PlannedScene). */
export type SfxScene = { start: number; duration: number; fullScreen: boolean; itemTimes?: number[] | null; layout?: string };

/** Instant de la révélation du logo dans la scène logoFin (pivot 3D à mi-course, SignatureScenes.tsx). */
export const LOGO_REVEAL_SEC = 0.55;

/**
 * `time` = instant VISUEL de l'événement. Le son est placé pour que son transitoire (`hitSec` du fichier, mesuré)
 * tombe dessus ; pour un fichier sans mesure, `lead` (avance historique) s'applique.
 */
type Candidate = { time: number; lead: number; category: SfxCategory; volume: number; trigger: SfxEvent["trigger"]; media?: MediaRef; label?: string; durationSec?: number; fadeInSec?: number; uncapped?: boolean };

const dbToGain = (db: number) => 10 ** (db / 20);

/**
 * Niveau de chaque rôle, appliqué à des fichiers ramenés à −3 dBFS de crête (catalogue des rôles). Réglé le 25/10 sur
 * VIDEO 24 par mesure (scripts/studio-sfx-verif.ts) : avec les anciens niveaux, la crête des SFX restait au niveau RMS
 * de la voix (médiane +0,3 dB) ; visé : +5 à +8 dB pour les accents, +3 à +5 dB pour les pops, nappe très basse.
 */
export const SFX_LEVELS = { transition: 1, exit: 0.6, pop: 0.75, popSoft: 0.5, swoosh: 0.75, impact: 1.25, riser: 0.85, revelation: 1.3, leave: 0.9, ambiance: 0.15 } as const;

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
  scenes: SfxScene[] = [],
): { events: SfxEvent[]; skipped: string[] } => {
  if (!s.enabled) return { events: [], skipped: [] };
  const cands: Candidate[] = [];
  // Un zoom qui se produit sous une scène plein écran ne se voit pas : il ne déclenche aucun son.
  const hidden = (t: number) => scenes.some((sc) => sc.fullScreen && t >= sc.start && t < sc.start + sc.duration);
  const visibleZooms = zooms.filter((z) => !hidden(z.start + z.duration));

  // Transition visuelle à une coupe → son de transition, transitoire sur la coupe.
  for (const t of cutTransitions) cands.push({ time: t, lead: 0.1, category: "transition", volume: 0.5, trigger: "effet" });

  if (s.onScenes) {
    for (const sc of scenes) {
      const end = sc.start + sc.duration;
      // Entrée d'un insert : le souffle culmine sur le changement de plan.
      cands.push({ time: sc.start, lead: 0.05, category: "transition", volume: SFX_LEVELS.transition, trigger: "scene" });
      const items = (sc.itemTimes ?? []).slice(0, MAX_SCENE_ITEM_SOUNDS);
      items.forEach((it, i) => {
        // Départ de la personne (scène « depart », dernier élément) : un mouvement qui s'éloigne, pas un « pop ».
        const leaving = sc.layout === "depart" && i === items.length - 1;
        cands.push({ time: sc.start + it, lead: 0, category: leaving ? "whoosh" : "pop", volume: leaving ? SFX_LEVELS.leave : sc.layout === "logoFin" ? SFX_LEVELS.popSoft : SFX_LEVELS.pop, trigger: "scene" });
      });
      if (sc.layout === "logoFin") {
        // Carte finale : montée de tension qui aboutit à la révélation du logo, puis l'accent de révélation.
        const reveal = sc.start + LOGO_REVEAL_SEC;
        // La montée est entendue AVANT son pic : elle n'empile rien, d'où l'exemption des règles d'écart.
        cands.push({ time: reveal, lead: 0.7, category: "riser", volume: SFX_LEVELS.riser, trigger: "scene", uncapped: true });
        cands.push({ time: reveal, lead: 0, category: "revelation", volume: SFX_LEVELS.revelation, trigger: "scene" });
      }
      // Retour à la facecam (sauf en fin de vidéo) : souffle plus discret que l'entrée.
      if (sc.fullScreen && end < totalSec - 0.5) cands.push({ time: end, lead: 0.05, category: "whoosh", volume: SFX_LEVELS.exit, trigger: "scene" });
      if (s.ambianceUnderScenes && sc.fullScreen) cands.push({ time: sc.start, lead: 0, category: "ambiance", volume: SFX_LEVELS.ambiance, trigger: "scene", durationSec: sc.duration, fadeInSec: 0.5, uncapped: true });
    }
  }
  if (s.onZoom) {
    for (const z of visibleZooms) {
      // Entrées rapides (≤ 0,5 s : punchline et rapideIn passés à 0,45 s le 23/10) : le souffle accompagne la poussée.
      if (z.duration > 0 && z.duration <= 0.5 && z.kind !== "microRythme") {
        cands.push({ time: z.start + z.duration / 2, lead: z.duration / 2 + 0.08, category: "swoosh", volume: SFX_LEVELS.swoosh, trigger: "zoom" });
      }
    }
  }
  if (s.onPunchline) {
    for (const z of visibleZooms) {
      if (z.kind === "punchline" || z.kind === "reaction") {
        cands.push({ time: z.start + z.duration, lead: 0, category: "impact", volume: SFX_LEVELS.impact, trigger: "zoom" });
      }
    }
    for (const e of effects) {
      if (e.kind === "flash") cands.push({ time: e.start, lead: 0, category: "hit", volume: 0.6, trigger: "effet" });
      if (e.kind === "impact") cands.push({ time: e.start, lead: 0, category: "impact", volume: 0.75, trigger: "effet" });
    }
  }
  if (s.onCaptionPop) {
    for (const p of pages) cands.push({ time: p.start, lead: 0, category: "pop", volume: 0.35, trigger: "sous-titre" });
  }
  for (const m of s.manual) cands.push({ time: m.time, lead: 0, category: m.category, volume: m.volume, trigger: "manuel", media: m.media, label: m.label });

  const byCat = new Map<SfxCategory, SfxAsset[]>();
  for (const a of library) byCat.set(a.category, [...(byCat.get(a.category) ?? []), a]);
  const rotation = new Map<SfxCategory, number>();
  const events: SfxEvent[] = [];
  const skipped = new Set<string>();
  const priority = (c: Candidate) => (c.trigger === "manuel" ? 0 : c.trigger === "scene" ? 1 : c.trigger === "zoom" ? 2 : c.trigger === "effet" ? 3 : 4);

  // Les règles d'écart comparent les instants VISUELS (le placement du fichier dépend de son transitoire).
  const at = new Map<SfxEvent, number>();
  for (const c of cands.sort((a, b) => a.time - b.time || priority(a) - priority(b))) {
    const visual = c.time + s.offsetSec;
    if (visual >= totalSec) continue;
    if (!s.categories[c.category]) continue;
    if (c.media) {
      // Fichier choisi précisément (assistant ou ajout manuel) : utilisé tel quel.
      const time = Math.max(0, visual - c.lead);
      events.push({ id: stableId("sfx", c.category, time.toFixed(3), c.media.path), time, category: c.category, assetId: c.label ?? c.media.path, media: c.media, volume: c.volume * s.volume, trigger: c.trigger });
      continue;
    }
    const assets = byCat.get(c.category);
    if (!assets?.length) {
      skipped.add(c.category);
      continue;
    }
    const near = (e: SfxEvent, gap: number) => Math.abs((at.get(e) ?? e.time) - visual) < gap;
    if (c.trigger === "zoom" && c.category === "impact" && events.some((e) => e.trigger === "zoom" && e.category === "impact" && near(e, IMPACT_ON_ZOOM_MIN_GAP_SEC))) continue;
    if (c.trigger !== "manuel" && !c.uncapped) {
      // Écart minimal dans la même catégorie (pas de répétition), plancher global anti-empilement.
      if (events.some((e) => e.category === c.category && near(e, s.minGapSec))) continue;
      if (events.some((e) => e.category !== "ambiance" && e.category !== "riser" && near(e, MIN_GLOBAL_GAP_SEC))) continue;
      const lastMinute = events.filter((e) => (at.get(e) ?? e.time) > visual - 60 && e.trigger !== "manuel" && e.category !== "ambiance").length;
      if (lastMinute >= s.maxPerMinute) continue;
    }
    // Rotation : deux événements voisins de la même catégorie ne reçoivent jamais le même fichier (si la catégorie
    // en a au moins deux).
    const i = rotation.get(c.category) ?? 0;
    rotation.set(c.category, i + 1);
    const asset = assets[i % assets.length];
    const time = Math.max(0, visual - (asset.hitSec ?? c.lead));
    const ev: SfxEvent = {
      id: stableId("sfx", c.category, time.toFixed(3), c.trigger),
      time,
      category: c.category,
      assetId: asset.id,
      media: asset.media,
      // Gain du catalogue (crête du fichier ramenée à −3 dBFS) × rôle × réglage global.
      volume: c.volume * s.volume * dbToGain(asset.gainDb ?? 0),
      trigger: c.trigger,
    };
    const dur = c.durationSec ?? asset.maxSec;
    if (dur !== undefined) ev.durationSec = Math.min(dur, asset.durationSec ?? dur);
    if (asset.fadeOutSec !== undefined || c.durationSec !== undefined) ev.fadeOutSec = asset.fadeOutSec ?? 0.5;
    if (c.fadeInSec !== undefined) ev.fadeInSec = c.fadeInSec;
    at.set(ev, visual);
    events.push(ev);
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

/** Au-delà de ce gain, un fichier est trop faible à l'origine pour ouvrir une rotation (le chime à −42 dB ouvrait les révélations). */
export const CLEAN_GAIN_DB_MAX = 12;
const fnv1a = (t: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};
/**
 * Variété d'une vidéo à l'autre : sans cela, la rotation de buildSfxEvents commençait toujours par le même fichier de chaque
 * catégorie et toutes les productions s'ouvraient avec les mêmes sons. Le décalage est déterminé par l'identifiant du projet
 * (donc identique pour l'aperçu, les images fixes et l'export d'un même projet). Seuls les fichiers « propres » (gain ≤
 * CLEAN_GAIN_DB_MAX) tournent ; les plus faibles restent en fin de liste, jamais en tête.
 */
export const rotateForProject = (library: SfxAsset[], seed: string): SfxAsset[] => {
  const cats = [...new Set(library.map((a) => a.category))];
  const out: SfxAsset[] = [];
  for (const c of cats) {
    const all = library.filter((a) => a.category === c);
    const clean = all.filter((a) => (a.gainDb ?? 0) <= CLEAN_GAIN_DB_MAX);
    const weak = all.filter((a) => (a.gainDb ?? 0) > CLEAN_GAIN_DB_MAX);
    const k = clean.length > 1 ? fnv1a(`${seed}|${c}`) % clean.length : 0;
    out.push(...clean.slice(k), ...clean.slice(0, k), ...weak);
  }
  return out;
};
