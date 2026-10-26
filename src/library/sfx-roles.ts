// Catalogue des RÔLES sonores : à quoi sert chaque fichier SFX de la bibliothèque, à quel niveau le jouer, où se trouve
// son transitoire et combien de temps le jouer. Construit depuis public/assets/asset-catalog.json (mesures) et une table
// de rôles par fichier (ci-dessous). Aucun fichier n'est copié ni modifié : le gain est appliqué au rendu.
// Les rôles viennent du nom du fichier et des mesures (attaque, position du pic, durée) — les sons n'ont PAS été écoutés.
import type { SfxCategory } from "../editor/types.ts";

/** Fonction d'un son dans le montage. */
export type SoundRole = "impact" | "accent" | "whoosh-court" | "whoosh-long" | "zoom" | "pop" | "revelation" | "riser" | "ambiance";

export const ROLE_CATEGORIES: Record<SoundRole, SfxCategory[]> = {
  impact: ["impact", "hit"],
  accent: ["impact", "hit"],
  "whoosh-court": ["transition", "whoosh"],
  "whoosh-long": ["whoosh"],
  zoom: ["swoosh"],
  pop: ["pop", "click"],
  revelation: ["revelation", "validation"],
  riser: ["riser"],
  ambiance: ["ambiance"],
};

/** Crête visée après gain (dBFS) et bornes du gain appliqué. */
export const TARGET_PEAK_DB = -3;
const MAX_GAIN_DB = 26; // volume ×20 au rendu (AutoEdit.tsx)
const MIN_GAIN_DB = -12;

type RoleRule = { roles: SoundRole[]; maxSec?: number; fadeOutSec?: number; hitSec?: number; note: string } | { excluded: string };

/**
 * Table par nom de fichier (23/10–25/10/2026). « excluded » = jamais choisi automatiquement, avec la raison.
 * hitSec absent = position du pic mesurée par le catalogue.
 */
export const ROLE_RULES: Record<string, RoleRule> = {
  "impact.wav": { roles: ["impact"], note: "impact court (0,3 s) ; fichier très faible (crête −32 dB), remonté de +26 dB ; licence inconnue" },
  "mixkit-mechanical-technology-movements-3117.wav": { roles: ["accent"], maxSec: 1.2, fadeOutSec: 0.4, note: "accent mécanique à attaque rapide (pic à 0,22 s), seconde voix d'impact pour varier" },
  "mixkit-cinematic-whoosh-fast-transition-1492.wav": { roles: ["whoosh-court"], note: "transition cinématique, souffle qui culmine en fin (pic à 1,07 s) : placé sur le changement de plan" },
  "mixkit-fast-small-sweep-transition-166.wav": { roles: ["whoosh-court"], note: "balayage court (0,78 s)" },
  "mixkit-arrow-whoosh-1491.wav": { roles: ["whoosh-court"], note: "flèche rapide (1,1 s)" },
  "mixkit-air-woosh-1489.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "souffle d'air (2,3 s), joué 1,6 s" },
  "mixkit-fast-whoosh-transition-1490.wav": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.4, note: "whoosh de transition (1,8 s)" },
  "mixkit-cinematic-tunnel-reverb-woosh-1486.wav": { roles: ["whoosh-long"], maxSec: 2.4, fadeOutSec: 0.9, note: "whoosh à réverbération (6,7 s), joué 2,4 s avec fondu" },
  "mixkit-air-zoom-vacuum-2608.wav": { roles: ["zoom"], note: "aspiration de zoom (1,3 s)" },
  "mixkit-futuristic-zoom-move-2626.wav": { roles: ["zoom"], maxSec: 1.4, fadeOutSec: 0.4, note: "mouvement de zoom futuriste (2,2 s)" },
  "mixkit-ui-zoom-in-2617.wav": { roles: ["zoom"], note: "zoom d'interface court (0,66 s, crête −19 dB remontée)" },
  "mixkit-ui-zoom-in-long-sound-2621.wav": { roles: ["zoom"], note: "zoom d'interface (1,15 s, crête −19,5 dB remontée)" },
  "mixkit-interface-device-click-2577.wav": { roles: ["pop"], maxSec: 0.6, fadeOutSec: 0.2, note: "clic d'interface, attaque immédiate" },
  "mixkit-high-tech-notification-bleep-2519.wav": { roles: ["pop"], note: "bip high-tech court (0,56 s)" },
  "mixkit-cybernetic-technology-affirmation-3116.wav": { roles: ["revelation"], fadeOutSec: 0.5, note: "affirmation technologique, attaque immédiate (crête −14 dB remontée)" },
  "mixkit-sci-fi-futuristic-object-open-2528.wav": { roles: ["revelation"], maxSec: 2.5, fadeOutSec: 0.8, note: "ouverture d'objet (4 s), jouée 2,5 s" },
  "chime.wav": { roles: ["revelation"], note: "carillon (0,5 s) ; crête −42 dB, remonté au maximum (+26 dB) : reste faible ; licence inconnue" },
  "mixkit-cinematic-trailer-riser-790.wav": { roles: ["riser"], note: "montée de bande-annonce : pic à la fin (2,52 s) = aboutit sur la révélation" },
  "riser.wav": { roles: ["riser"], note: "montée courte (0,8 s) ; licence inconnue" },
  "mixkit-futuristic-sci-fi-computer-ambience-2507.wav": { roles: ["ambiance"], hitSec: 0, note: "ambiance informatique (23,5 s) : nappe sous les scènes plein écran, si activée" },
  "mixkit-cinematic-riser-helicopter-engine-2719.wav": { excluded: "moteur d'hélicoptère de 13,4 s : hors sujet et trop long pour un accent" },
  "mixkit-game-show-suspense-waiting-667.wav": { excluded: "attente de jeu télévisé (42 s) : hors direction artistique" },
  "mixkit-keyboard-typing-1386.wav": { excluded: "boucle de frappe de 26 s : était classée « clic/pop » à tort" },
  "mixkit-light-rain-loop-2393.wav": { excluded: "pluie en boucle : hors sujet" },
  "mixkit-morning-birds-2472.wav": { excluded: "chants d'oiseaux de 3 min 30 : hors sujet" },
  "mixkit-retro-game-notification-212.wav": { excluded: "notification de jeu rétro : hors direction artistique premium" },
  "mixkit-sci-fi-loading-operative-system-2529.wav": { excluded: "texture très faible (crête −33 dB), pas d'usage identifié" },
  "tick.wav": { excluded: "0,06 s à −44 dB : inaudible même remonté" },
  "whoosh.wav": { excluded: "crête −72 dB : fichier quasiment silencieux" },
};

export type CatalogSfxInput = { id: string; name: string; path: string; durationSec: number | null; audio: { peakDb: number; peakPosition: number; analyzedSec: number } | null; license: { status: string; name?: string | null } };

export type SoundRoleEntry = {
  path: string;
  name: string;
  roles: SoundRole[];
  categories: SfxCategory[];
  durationSec: number | null;
  peakDb: number | null;
  gainDb: number;
  hitSec: number;
  maxSec: number | null;
  fadeOutSec: number | null;
  license: string;
  note: string;
};
export type SoundRoleCatalog = { version: 1; generatedAt: string; targetPeakDb: number; entries: SoundRoleEntry[]; excluded: { path: string; reason: string }[]; unclassified: string[] };

const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

/** Construit le catalogue des rôles depuis les SFX du catalogue d'assets. Un fichier absent de la table est « non classé ». */
export const buildSoundRoles = (sfx: CatalogSfxInput[], now = new Date()): SoundRoleCatalog => {
  const entries: SoundRoleEntry[] = [];
  const excluded: { path: string; reason: string }[] = [];
  const unclassified: string[] = [];
  for (const a of sfx) {
    const rule = ROLE_RULES[a.name];
    if (!rule) {
      unclassified.push(a.path);
      continue;
    }
    if ("excluded" in rule) {
      excluded.push({ path: a.path, reason: rule.excluded });
      continue;
    }
    const peak = a.audio?.peakDb ?? null;
    const gainDb = peak === null ? 0 : round(Math.max(MIN_GAIN_DB, Math.min(MAX_GAIN_DB, TARGET_PEAK_DB - peak)), 1);
    const hit = rule.hitSec ?? (a.audio ? a.audio.peakPosition * (a.audio.analyzedSec || a.durationSec || 0) : 0);
    entries.push({
      path: a.path,
      name: a.name,
      roles: rule.roles,
      categories: [...new Set(rule.roles.flatMap((r) => ROLE_CATEGORIES[r]))],
      durationSec: a.durationSec,
      peakDb: peak,
      gainDb,
      hitSec: round(hit),
      maxSec: rule.maxSec ?? null,
      fadeOutSec: rule.fadeOutSec ?? null,
      license: a.license.status === "documentee" ? (a.license.name ?? "documentée, à confirmer") : "inconnue",
      note: rule.note,
    });
  }
  return { version: 1, generatedAt: now.toISOString(), targetPeakDb: TARGET_PEAK_DB, entries, excluded, unclassified };
};
