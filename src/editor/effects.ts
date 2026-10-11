import { normalizeWord, stableId } from "./math.ts";
import type { BrollClip, EffectEvent, EffectKind, EffectsSettings, Timeline, Word, ZoomEvent } from "./types.ts";
import { mapInterval } from "./timeline.ts";

export const EFFECT_LABELS: Record<EffectKind, { label: string; available: boolean }> = {
  flash: { label: "Flash rapide", available: true },
  shake: { label: "Shake contrôlé", available: true },
  fondu: { label: "Fondu noir", available: true },
  flou: { label: "Flou animé", available: true },
  carteTitre: { label: "Carte / panneau d'information", available: true },
  cercle: { label: "Cercle de mise en évidence", available: true },
  soulignement: { label: "Soulignement animé", available: true },
  fleche: { label: "Flèche animée", available: true },
  compteur: { label: "Compteur animé", available: true },
  barreProgression: { label: "Barre de progression", available: true },
  emoji: { label: "Émoji animé", available: true },
  impact: { label: "Impact visuel (flash + secousse + son)", available: true },
  encadre: { label: "Encadré autour d'un élément", available: true },
  texteAnime: { label: "Texte animé (apparition avec rebond)", available: true },
  graphique: { label: "Graphique simple (barres)", available: true },
  lottie: { label: "Animation Lottie (bibliothèque)", available: true },
};

/** Effets automatiques liés aux zooms "punchline" + effets manuels. */
export const buildEffects = (zooms: ZoomEvent[], s: EffectsSettings, totalSec: number): EffectEvent[] => {
  if (!s.enabled) return [];
  const out: EffectEvent[] = [...s.manual];
  for (const z of zooms) {
    if (z.kind !== "punchline" && z.kind !== "reaction") continue;
    const at = z.start + z.duration;
    if (s.flashOnPunchline) out.push({ id: stableId("fx", "flash", at.toFixed(3)), kind: "flash", start: at, duration: 0.2, intensity: 0.35, source: "auto" });
    if (s.shakeOnPunchline) out.push({ id: stableId("fx", "shake", at.toFixed(3)), kind: "shake", start: at, duration: 0.3, intensity: s.shakeIntensity, source: "auto" });
  }
  if (s.progressBar) out.push({ id: "fx_progress", kind: "barreProgression", start: 0, duration: totalSec, intensity: 1, source: "auto" });
  return out.filter((e) => e.start < totalSec).sort((a, b) => a.start - b.start);
};

/** Décalage de tremblement déterministe (px) : sinusoïdes amorties, aucun aléatoire. */
export const shakeOffset = (t: number, e: EffectEvent, amplitudePx: number) => {
  const u = (t - e.start) / e.duration;
  if (u < 0 || u > 1) return { x: 0, y: 0 };
  const decay = (1 - u) ** 2;
  return {
    x: Math.sin(t * 71) * amplitudePx * e.intensity * decay,
    y: Math.cos(t * 53) * amplitudePx * e.intensity * decay,
  };
};

/**
 * Recalcule la position des B-rolls rattachés à un mot : s'il est coupé ou déplacé par la
 * suppression des silences, le B-roll suit. Un B-roll dont le mot a disparu est retiré
 * (et signalé) plutôt que placé au hasard.
 */
export const resolveBrolls = (clips: BrollClip[], words: Word[], tl: Timeline, totalSec: number) => {
  const warnings: string[] = [];
  const out: BrollClip[] = [];
  for (const c of clips) {
    let start = c.start;
    if (c.linkedWordId) {
      const w = words.find((x) => x.id === c.linkedWordId);
      const iv = w ? mapInterval(tl, w.start, w.end) : null;
      if (!iv) {
        warnings.push(`B-roll « ${c.media.path} » retiré : le mot auquel il était rattaché a été coupé ou supprimé.`);
        continue;
      }
      start = iv.start;
    }
    if (start >= totalSec) {
      warnings.push(`B-roll « ${c.media.path} » retiré : il commence après la fin du montage.`);
      continue;
    }
    out.push({ ...c, start, duration: Math.min(c.duration, totalSec - start) });
  }
  return { clips: out, warnings };
};

/**
 * Suggestion de médias : correspondance entre les mots du nom de fichier et les mots prononcés.
 * C'est une aide à la décision fondée sur le NOM du fichier, pas sur son contenu visuel.
 */
export const suggestMedia = (fileNames: string[], words: Word[]) => {
  const spoken = new Map<string, Word>();
  for (const w of words) {
    const n = normalizeWord(w.text);
    if (n.length >= 4 && !spoken.has(n)) spoken.set(n, w);
  }
  const out: { file: string; word: Word; matched: string }[] = [];
  for (const f of fileNames) {
    const base = f.replace(/\.[^.]+$/, "");
    const tokens = base.split(/[\s_\-.]+/).map(normalizeWord).filter((t) => t.length >= 4);
    for (const t of tokens) {
      const w = spoken.get(t);
      if (w) {
        out.push({ file: f, word: w, matched: t });
        break;
      }
    }
  }
  return out;
};
