// Moteur de recommandation : propose, n'applique jamais. Chaque suggestion porte sa raison,
// son déclencheur, sa durée utile et une confiance. L'utilisateur accepte, modifie ou refuse.
import { normalizeWord } from "../editor/math.ts";
import type { CaptionPage, EditPlan, Interval, ZoomKind } from "../editor/types.ts";
import type { AssetEntry, SfxRole } from "./types.ts";

export type TriggerType = "zoom-in" | "zoom-out" | "transition" | "mot-cle" | "graphique" | "chiffre" | "revelation" | "impact";

export type SfxSuggestion = {
  id: string;
  time: number; // secondes, chronologie du montage
  trigger: { type: TriggerType; label: string; at: number };
  role: SfxRole;
  assetId: string | null;
  assetName: string | null;
  reason: string;
  usefulDurationSec: number | null;
  confidence: number;
  conflicts: string[];
};

export type MissingRole = { role: SfxRole; neededFor: string; count: number };

type Need = { at: number; lead: number; type: TriggerType; label: string; roles: SfxRole[]; priority: number; ruleConfidence: number; maxDuration: number };

const FAST_IN: ZoomKind[] = ["rapideIn", "punchline", "reaction", "rebond", "cameraDynamique"];
const FAST_OUT: ZoomKind[] = ["rapideOut", "retourFluide"];

/** Rythme local : mots prononcés par seconde autour d'un instant (fenêtre de 4 s). */
export const speechRate = (pages: CaptionPage[], t: number) => {
  const words = pages.flatMap((p) => p.words).filter((w) => w.start >= t - 2 && w.start < t + 2);
  return words.length / 4;
};

/** Budget de sons par minute selon le rythme : on préserve le calme des passages lents. */
const budgetPerMinute = (rate: number) => (rate >= 3 ? 14 : rate >= 2 ? 10 : 6);

const inPause = (t: number, voice: Interval[], minPause: number) => {
  const prevEnd = Math.max(-Infinity, ...voice.filter((v) => v.end <= t).map((v) => v.end));
  const nextStart = Math.min(Infinity, ...voice.filter((v) => v.start >= t).map((v) => v.start));
  return voice.length > 0 && !voice.some((v) => t >= v.start && t <= v.end) && nextStart - prevEnd >= minPause;
};

/** Besoins sonores déduits des événements visuels du plan (aucun son « au hasard »). */
export const collectNeeds = (plan: EditPlan): Need[] => {
  const needs: Need[] = [];
  for (const z of plan.zooms) {
    if (FAST_IN.includes(z.kind)) needs.push({ at: z.start, lead: 0.08, type: "zoom-in", label: `zoom « ${z.kind} »`, roles: ["whoosh", "transition"], priority: 2, ruleConfidence: 0.8, maxDuration: z.duration + 0.4 });
    if (z.kind === "punchline" || z.kind === "reaction") needs.push({ at: z.start + z.duration, lead: 0, type: "impact", label: `fin d'entrée du zoom « ${z.kind} »`, roles: ["impact", "hit"], priority: 3, ruleConfidence: 0.75, maxDuration: 1.2 });
    if (FAST_OUT.includes(z.kind)) needs.push({ at: z.start, lead: 0.05, type: "zoom-out", label: `zoom arrière « ${z.kind} »`, roles: ["whoosh"], priority: 1, ruleConfidence: 0.6, maxDuration: z.duration + 0.3 });
    if (z.kind === "revelation") needs.push({ at: z.start, lead: 0, type: "revelation", label: "zoom de révélation", roles: ["cinematic-rise", "rise", "reveal"], priority: 2, ruleConfidence: 0.6, maxDuration: 3 });
  }
  for (const c of plan.cutTransitions) needs.push({ at: c.time, lead: 0.1, type: "transition", label: `transition « ${c.kind} » à une coupe`, roles: ["transition", "whoosh"], priority: 2, ruleConfidence: 0.8, maxDuration: 0.6 });
  for (const e of plan.effects) {
    if (e.kind === "compteur") needs.push({ at: e.start, lead: 0, type: "chiffre", label: "compteur animé", roles: ["click", "pop"], priority: 2, ruleConfidence: 0.65, maxDuration: 0.4 });
    if (e.kind === "graphique") needs.push({ at: e.start, lead: 0, type: "graphique", label: "graphique", roles: ["pop", "click", "reveal"], priority: 2, ruleConfidence: 0.6, maxDuration: 0.6 });
    if (e.kind === "emoji" || e.kind === "cercle" || e.kind === "fleche" || e.kind === "encadre" || e.kind === "soulignement") {
      needs.push({ at: e.start, lead: 0, type: "graphique", label: `apparition « ${e.kind} »`, roles: ["pop", "click"], priority: 1, ruleConfidence: 0.55, maxDuration: 0.4 });
    }
    if (e.kind === "carteTitre" || e.kind === "texteAnime") needs.push({ at: e.start, lead: 0.05, type: "graphique", label: `apparition « ${e.kind} »`, roles: ["whoosh", "pop"], priority: 1, ruleConfidence: 0.55, maxDuration: 0.6 });
    if (e.kind === "impact") needs.push({ at: e.start, lead: 0, type: "impact", label: "effet d'impact", roles: ["impact", "hit"], priority: 3, ruleConfidence: 0.8, maxDuration: 1.2 });
  }
  // Mots-clés : uniquement les mots mis en évidence, jamais chaque apparition de sous-titre.
  for (const p of plan.captions.pages) {
    const w = p.words.find((x) => x.emphasis);
    if (w) needs.push({ at: w.start, lead: 0.02, type: /\d/.test(w.text) ? "chiffre" : "mot-cle", label: `mot-clé « ${w.text} »`, roles: ["pop", "click"], priority: 0, ruleConfidence: 0.45, maxDuration: 0.35 });
  }
  return needs.sort((a, b) => a.at - b.at || b.priority - a.priority);
};

/** Choix du fichier : meilleure confiance de rôle, durée compatible, pas le même que le précédent du même rôle. */
const pickAsset = (sfx: AssetEntry[], roles: SfxRole[], maxDuration: number, lastByRole: Map<SfxRole, string>) => {
  let best: { a: AssetEntry; role: SfxRole; conf: number } | null = null;
  for (const role of roles) {
    for (const a of sfx) {
      const h = a.roleHypotheses.find((x) => x.role === role);
      if (!h) continue;
      let conf = h.confidence * (role === roles[0] ? 1 : 0.85);
      if (a.durationSec !== null && a.durationSec > maxDuration * 2.5) conf *= 0.6; // trop long pour l'événement
      if (lastByRole.get(role) === a.id) conf *= 0.7; // éviter la répétition du même fichier
      if (!best || conf > best.conf) best = { a, role, conf };
    }
  }
  return best;
};

/**
 * Recommande des SFX pour les événements du plan.
 * - Densité limitée selon le rythme local de la parole ; les longues pauses restent silencieuses.
 * - Conflits signalés avec les SFX déjà placés et entre suggestions (< 0,25 s).
 * - Un rôle sans fichier dans la bibliothèque est listé comme manquant, jamais inventé.
 */
export const recommendSfx = (plan: EditPlan, catalog: AssetEntry[], opts: { minGapSec?: number } = {}) => {
  const sfx = catalog.filter((a) => a.type === "sfx" && a.validation.errors.length === 0);
  const minGap = opts.minGapSec ?? 0.5;
  const pages = plan.captions.pages;
  const suggestions: SfxSuggestion[] = [];
  const missing = new Map<string, MissingRole>();
  const lastByRole = new Map<SfxRole, string>();
  const placed = plan.sfx.map((e) => e.time);
  for (const n of collectNeeds(plan)) {
    const time = Math.max(0, n.at - n.lead);
    if (n.type !== "transition" && inPause(time, plan.voiceIntervals, 1.2)) continue; // préserver les silences
    const rate = speechRate(pages, time);
    const lastMinute = suggestions.filter((s) => s.time > time - 60).length;
    if (lastMinute >= budgetPerMinute(rate) && n.priority < 3) continue;
    // Même famille de son à moins de minGap : doublon, on garde le premier (le plus prioritaire à égalité de temps).
    if (suggestions.some((s) => n.roles.includes(s.role) && Math.abs(s.time - time) < minGap)) continue;
    const pick = pickAsset(sfx, n.roles, n.maxDuration, lastByRole);
    if (!pick) {
      const key = n.roles[0];
      const m = missing.get(key) ?? { role: key, neededFor: n.label, count: 0 };
      m.count++;
      missing.set(key, m);
      continue;
    }
    lastByRole.set(pick.role, pick.a.id);
    const conflicts: string[] = [];
    const clash = placed.filter((t) => Math.abs(t - time) < 0.25);
    if (clash.length) conflicts.push(`${clash.length} SFX déjà placé(s) dans le montage à moins de 0,25 s : risque d'empilement`);
    const stacked = suggestions.find((s) => Math.abs(s.time - time) < 0.15);
    if (stacked) conflicts.push(`se superpose à « ${stacked.assetName} » (${Math.abs(stacked.time - time).toFixed(2)} s d'écart)`);
    const hyp = pick.a.roleHypotheses.find((h) => h.role === pick.role);
    const confidence = Math.round(n.ruleConfidence * pick.conf * (conflicts.length ? 0.7 : 1) * 100) / 100;
    suggestions.push({
      id: `sug-${n.type}-${time.toFixed(2)}`,
      time,
      trigger: { type: n.type, label: n.label, at: n.at },
      role: pick.role,
      assetId: pick.a.id,
      assetName: pick.a.name,
      reason: `${n.label} → son « ${pick.role} » (${hyp?.reasons.join(" ; ") ?? "rôle"}). Rythme local : ${rate.toFixed(1)} mot/s.${n.lead ? ` Placé ${Math.round(n.lead * 1000)} ms avant l'événement.` : ""}`,
      usefulDurationSec: pick.a.durationSec !== null ? Math.min(pick.a.durationSec, n.maxDuration) : null,
      confidence,
      conflicts,
    });
  }
  return { suggestions, missing: [...missing.values()] };
};

// ---------------- B-roll ----------------

export type BrollSuggestion = {
  id: string;
  time: number;
  duration: number;
  assetId: string;
  assetName: string;
  matched: { word: string; via: string }[];
  segmentText: string;
  reason: string;
  confidence: number;
};

const STOP = new Set(["avec", "pour", "dans", "mais", "elle", "nous", "vous", "leur", "cette", "votre", "notre", "sont", "comme", "plus", "tout", "tous", "faire", "etre", "avoir", "simple", "seulement", "quelque", "chose", "parce", "alors", "aussi", "bien", "tres", "quand", "ainsi"]);

/**
 * Propose des B-rolls pour les phrases du montage. Correspondance entre mots prononcés et
 * informations du clip, pondérée par leur fiabilité : sujets vérifiés > tags saisis > mots du nom
 * (hypothèse, confiance plafonnée). Variété : un même clip n'est pas reproposé dans les 20 s,
 * et au plus un B-roll toutes les 6 s.
 */
export const recommendBroll = (plan: EditPlan, catalog: AssetEntry[]): { suggestions: BrollSuggestion[]; uncovered: string[] } => {
  const clips = catalog.filter((a) => (a.type === "broll" || a.type === "image") && a.validation.errors.length === 0);
  const sentences: CaptionPage[][] = [];
  let cur: CaptionPage[] = [];
  for (const p of plan.captions.pages) {
    cur.push(p);
    const last = p.words[p.words.length - 1]?.text ?? "";
    if (/[.!?…]$/.test(last)) {
      sentences.push(cur);
      cur = [];
    }
  }
  if (cur.length) sentences.push(cur);

  const suggestions: BrollSuggestion[] = [];
  const uncovered: string[] = [];
  const lastUse = new Map<string, number>();
  for (const s of sentences) {
    const words = s.flatMap((p) => p.words);
    if (!words.length) continue;
    const start = words[0].start;
    const end = words[words.length - 1].end;
    const text = words.map((w) => w.text).join(" ");
    const spoken = new Set(words.map((w) => normalizeWord(w.text)).filter((w) => w.length >= 4 && !STOP.has(w)));
    // Au plus un B-roll toutes les 6 s : la phrase reste sur le visage.
    if (suggestions.some((x) => Math.abs(x.time - start) < 6)) continue;
    let best: { a: AssetEntry; score: number; matched: { word: string; via: string }[]; nameOnly: boolean } | null = null;
    for (const a of clips) {
      if ((lastUse.get(a.id) ?? -Infinity) > start - 20) continue;
      const sources: [string[], string, number][] = [
        [a.verifiedSubjects, "sujet vérifié", 1.2],
        [a.tags.filter((t) => t.source === "utilisateur").map((t) => t.value), "tag", 1],
        [a.keywords, "mot-clé", 1],
        [a.mood, "ambiance", 0.4],
        [a.tags.filter((t) => t.source === "nom-de-fichier").map((t) => t.value), "nom du fichier (non vérifié)", 0.3],
      ];
      let score = 0;
      const matched: { word: string; via: string }[] = [];
      for (const [values, via, w] of sources) {
        for (const v of values) {
          const nv = normalizeWord(v);
          if (spoken.has(nv) && !matched.some((m) => m.word === nv)) {
            score += w;
            matched.push({ word: nv, via });
          }
        }
      }
      if (score <= 0) continue;
      const nameOnly = matched.every((m) => m.via.startsWith("nom du fichier"));
      if (!best || score > best.score) best = { a, score, matched, nameOnly };
    }
    if (!best) {
      uncovered.push(text.slice(0, 80));
      continue;
    }
    const duration = Math.min(Math.max(1.5, end - start), best.a.durationSec ?? 3, 4);
    lastUse.set(best.a.id, start);
    const confidence = Math.round(Math.min(best.nameOnly ? 0.35 : 0.9, 0.3 + 0.2 * best.score) * 100) / 100;
    suggestions.push({
      id: `brs-${start.toFixed(2)}`,
      time: start,
      duration: Math.round(duration * 10) / 10,
      assetId: best.a.id,
      assetName: best.a.name,
      matched: best.matched,
      segmentText: text,
      reason: `Mots prononcés retrouvés dans le clip : ${best.matched.map((m) => `« ${m.word} » (${m.via})`).join(", ")}.${best.nameOnly ? " Correspondance fondée uniquement sur le nom du fichier : vérifiez le contenu du clip." : ""}`,
      confidence,
    });
  }
  return { suggestions, uncovered };
};

// ---------------- Musique ----------------

export type MusicVolumeAdvice = {
  volume: number;
  gainDb: number;
  targetMusicLufs: number;
  explanation: string;
  measured: boolean;
};

/**
 * Volume initial PRUDENT de la musique, calculé à partir de mesures (LUFS) :
 * avec ducking, la musique vise 12 dB sous la voix hors parole (puis le ducking la baisse encore) ;
 * sans ducking, 18 dB sous la voix en permanence. Le curseur de volume est un facteur linéaire :
 * 0,25 ≈ −12 dB, ce n'est pas « 25 % du volume perçu ».
 */
export const recommendMusicVolume = (voiceLufs: number | null, musicLufs: number | null, ducking: boolean, duckLevel: number): MusicVolumeAdvice => {
  const offset = ducking ? 12 : 18;
  if (voiceLufs === null || musicLufs === null || !Number.isFinite(voiceLufs) || !Number.isFinite(musicLufs)) {
    return {
      volume: 0.15,
      gainDb: Math.round(20 * Math.log10(0.15) * 10) / 10,
      targetMusicLufs: NaN,
      measured: false,
      explanation: "Niveaux non mesurés (voix ou musique) : volume prudent par défaut de 0,15 (≈ −16,5 dB). Mesurez pour une recommandation adaptée.",
    };
  }
  const target = voiceLufs - offset;
  const gainDb = target - musicLufs;
  const raw = Math.pow(10, gainDb / 20);
  const volume = Math.round(Math.max(0.01, Math.min(1, raw)) * 100) / 100;
  const duckDb = ducking ? Math.round(20 * Math.log10(Math.max(0.01, duckLevel)) * 10) / 10 : 0;
  let explanation = `Voix mesurée à ${voiceLufs.toFixed(1)} LUFS, musique à ${musicLufs.toFixed(1)} LUFS. Pour rester ${offset} dB sous la voix${ducking ? " entre les phrases" : ""}, il faut ${gainDb.toFixed(1)} dB → volume ${volume}.`;
  if (ducking) explanation += ` Pendant la parole, le ducking (${duckLevel}) retire encore ${Math.abs(duckDb)} dB : la musique sera environ ${(offset - duckDb).toFixed(0)} dB sous la voix.`;
  if (raw > 1) explanation += " La musique est déjà plus faible que la cible : le volume ne peut pas dépasser 1 (pas d'amplification).";
  explanation += " Vérifiez à l'écoute et sur l'export : la sonie finale est mesurée après le rendu.";
  return { volume, gainDb: Math.round(gainDb * 10) / 10, targetMusicLufs: Math.round(target * 10) / 10, explanation, measured: true };
};
