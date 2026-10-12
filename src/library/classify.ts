import type { SfxCategory } from "../editor/types.ts";
import type { AssetType, AudioAnalysis, RoleHypothesis, SfxRole, Tag } from "./types.ts";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Indices de nom de fichier → rôle. Ce ne sont que des HYPOTHÈSES (confiance plafonnée). */
const NAME_HINTS: { role: SfxRole; re: RegExp; label: string }[] = [
  { role: "cinematic-rise", re: /cinematic.*(rise|riser)|(rise|riser).*cinematic|braam|trailer/, label: "« cinematic » + « rise » dans le nom" },
  { role: "rise", re: /\b(rise|riser|riser|build|buildup|montee|swell|uplifter)\b|riser/, label: "« rise / riser / build » dans le nom" },
  { role: "impact", re: /impact|slam|boom|thud|punch/, label: "« impact / boom / punch » dans le nom" },
  { role: "hit", re: /\bhit\b|hit_|_hit|sub.?drop|bass.?drop|stinger/, label: "« hit / sub drop » dans le nom" },
  { role: "whoosh", re: /whoosh|woosh|swoosh|swish|swipe|whip|pass.?by|wind/, label: "« whoosh / swoosh / swipe » dans le nom" },
  { role: "pop", re: /\bpop\b|pop_|_pop|bubble|bulle|blip/, label: "« pop / bubble » dans le nom" },
  { role: "click", re: /click|clic|tick|tap|button|bouton|keyboard|mouse/, label: "« click / tick / tap » dans le nom" },
  { role: "transition", re: /transition|trans_|glitch|zap/, label: "« transition / glitch » dans le nom" },
  { role: "notification", re: /notif|ding|bell|alert|ping/, label: "« notification / ding » dans le nom" },
  { role: "ambiance", re: /ambiance|ambient|ambience|room.?tone|atmos|drone|bed/, label: "« ambiance / drone » dans le nom" },
  { role: "reveal", re: /reveal|shimmer|sparkle|magic|chime/, label: "« reveal / shimmer / chime » dans le nom" },
  { role: "success", re: /success|win|coin|correct|valid|level.?up|achievement/, label: "« success / win / coin » dans le nom" },
];

/** Hypothèses fournies par la forme du signal (mesurée), indépendantes du nom. */
const signalHints = (a: AudioAnalysis, durationSec: number): { role: SfxRole; weight: number; reason: string }[] => {
  const out: { role: SfxRole; weight: number; reason: string }[] = [];
  const noisy = a.periodicity < 0.5;
  const tonal = a.periodicity >= 0.7;
  // Percussif : maximum atteint tout de suite puis décroissance rapide (le facteur de crête seul
  // ne suffit pas : un impact grave et tonal a une crête faible).
  const percussive = a.attackSec <= 0.03 && a.peakPosition <= 0.15 && a.slopeDbPerSec <= -30;
  if (a.slopeDbPerSec >= 6 && a.peakPosition >= 0.6 && durationSec >= 0.6) {
    out.push({ role: "rise", weight: 0.45, reason: `le niveau monte (+${a.slopeDbPerSec} dB/s) et culmine vers la fin (${Math.round(a.peakPosition * 100)} %)` });
    if (durationSec >= 2 && a.zeroCrossingRate < 0.15) out.push({ role: "cinematic-rise", weight: 0.25, reason: "montée longue (≥ 2 s) au timbre plutôt grave" });
  }
  if (percussive && durationSec <= 1.5 && durationSec > 0.15) {
    if (a.zeroCrossingRate < 0.05) out.push({ role: "impact", weight: 0.4, reason: `attaque immédiate puis chute rapide (${a.slopeDbPerSec} dB/s), timbre grave` });
    else out.push({ role: "hit", weight: 0.3, reason: `attaque immédiate puis chute rapide (${a.slopeDbPerSec} dB/s)` });
  }
  if (durationSec <= 0.15 && a.attackSec <= 0.02) out.push({ role: "click", weight: 0.35, reason: `très court (${Math.round(durationSec * 1000)} ms) et attaque nette` });
  if (durationSec > 0.15 && durationSec <= 0.4 && a.attackSec <= 0.03 && tonal && !percussive) out.push({ role: "pop", weight: 0.25, reason: "court, attaque nette, timbre tonal" });
  if (durationSec >= 0.15 && durationSec <= 1.5 && a.peakPosition > 0.15 && a.peakPosition < 0.9 && noisy) {
    out.push({ role: "whoosh", weight: 0.4, reason: `maximum au milieu du son (${Math.round(a.peakPosition * 100)} %) et timbre bruité (périodicité ${a.periodicity})` });
  }
  if (durationSec >= 0.3 && tonal && a.slopeDbPerSec <= -8 && a.attackSec <= 0.15) {
    out.push({ role: "reveal", weight: 0.35, reason: `timbre tonal (périodicité ${a.periodicity}) qui décroît lentement, type carillon` });
  }
  if (durationSec >= 5 && a.sustain >= 0.8 && Math.abs(a.slopeDbPerSec) < 2) out.push({ role: "ambiance", weight: 0.35, reason: "long et stable (niveau constant)" });
  return out;
};

/**
 * Hypothèses de rôle d'un SFX, combinant le nom (≤ 0,45) et la mesure du signal (≤ 0,45).
 * Les deux signaux concordants dépassent 0,6 ; un seul indice reste « à vérifier ».
 * Un rôle confirmé par l'utilisateur prime (confiance 1).
 */
export const inferSfxRoles = (fileName: string, analysis: AudioAnalysis | null, durationSec: number | null, userRole?: SfxRole): RoleHypothesis[] => {
  if (userRole) return [{ role: userRole, confidence: 1, reasons: ["rôle confirmé par l'utilisateur"] }];
  const scores = new Map<SfxRole, { c: number; reasons: string[] }>();
  const add = (role: SfxRole, w: number, reason: string) => {
    const cur = scores.get(role) ?? { c: 0, reasons: [] };
    cur.c += w;
    cur.reasons.push(reason);
    scores.set(role, cur);
  };
  const n = norm(fileName);
  for (const h of NAME_HINTS) if (h.re.test(n)) add(h.role, 0.4, `${h.label} (hypothèse tirée du nom)`);
  if (analysis && durationSec !== null) for (const s of signalHints(analysis, durationSec)) add(s.role, s.weight, `mesure : ${s.reason}`);
  return [...scores.entries()]
    .map(([role, v]) => ({ role, confidence: Math.round(Math.min(0.95, v.c) * 100) / 100, reasons: v.reasons }))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3);
};

/** Mots du nom de fichier, gardés comme tags marqués « nom-de-fichier » (jamais comme vérité). */
export const tagsFromFileName = (fileName: string): Tag[] =>
  [...new Set(norm(fileName.replace(/\.[^.]+$/, "")).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !/^\d+$/.test(w)))].slice(0, 12).map((value) => ({ value, source: "nom-de-fichier" as const }));

/** Catégorie par défaut d'un type (modifiable par l'utilisateur). */
export const defaultCategory = (type: AssetType) =>
  ({ sfx: "SOUND EFFECTS", music: "MUSIC", lottie: "LOTTIE", broll: "B-ROLL", image: "IMAGES", font: "FONTS", lut: "LUTS" })[type];

/** Rôle sonore du catalogue → catégorie SFX de l'éditeur. */
export const ROLE_TO_CATEGORY: Record<SfxRole, SfxCategory[]> = {
  rise: ["riser"],
  "cinematic-rise": ["riser", "revelation"],
  impact: ["impact", "hit"],
  hit: ["hit", "impact"],
  whoosh: ["whoosh", "swoosh", "transition"],
  pop: ["pop"],
  click: ["click", "pop"],
  transition: ["transition"],
  notification: ["notification"],
  ambiance: ["ambiance"],
  reveal: ["revelation", "validation"],
  success: ["validation"],
};

