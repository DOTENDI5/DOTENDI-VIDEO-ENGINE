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
  // --- Superforce / EarnEdits (27/10/2026) : rôles déduits du nom et des mesures ; sons NON écoutés ; licence non confirmée.
  "ee-whooshes-earnedits-fast-small-whoosh-01.mp3": { roles: ["whoosh-court"], note: "petit whoosh rapide (1,0 s), crête −4 dB ; licence non confirmée" },
  "ee-whooshes-earnedits-fast-small-whoosh-02.mp3": { roles: ["whoosh-court"], note: "petit whoosh rapide (1,0 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-fast-small-whoosh-03.mp3": { roles: ["whoosh-court"], note: "petit whoosh rapide (1,1 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-low-fast-whoosh.mp3": { roles: ["whoosh-court"], note: "whoosh grave rapide (1,0 s) ; licence non confirmée" },
  "sf-whooshes-epic-fast-whoosh-345469.mp3": { roles: ["whoosh-court"], note: "whoosh rapide (0,55 s), très court ; licence non confirmée" },
  "sf-whooshes-cinematic-fast-normal-whoosh.wav": { roles: ["whoosh-court"], note: "whoosh cinématique rapide (0,86 s) ; licence non confirmée" },
  "sf-whooshes-cinematic-fast-whoosh.wav": { roles: ["whoosh-court"], maxSec: 1.3, fadeOutSec: 0.3, note: "whoosh cinématique rapide (1,4 s), joué 1,3 s ; licence non confirmée" },
  "ee-whooshes-earnedits-designed-medium-whoosh-01.mp3": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.4, note: "whoosh dessiné moyen (1,6 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-designed-medium-whoosh-02.mp3": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh dessiné moyen (2,5 s), joué 1,6 s ; licence non confirmée" },
  "ee-whooshes-earnedits-medium-whoosh-01.mp3": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh moyen (2,1 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-medium-whoosh-02.mp3": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh moyen (1,85 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-large-whoosh-01.mp3": { roles: ["whoosh-long"], maxSec: 1.8, fadeOutSec: 0.6, note: "grand whoosh (2,5 s), joué 1,8 s ; licence non confirmée" },
  "ee-whooshes-earnedits-large-whoosh-02.mp3": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.4, note: "grand whoosh (1,6 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-large-whoosh-03.mp3": { roles: ["whoosh-long"], maxSec: 1.9, fadeOutSec: 0.6, note: "grand whoosh (2,7 s), joué 1,9 s ; licence non confirmée" },
  "ee-whooshes-earnedits-large-whoosh-04.mp3": { roles: ["whoosh-long"], maxSec: 1.9, fadeOutSec: 0.6, note: "grand whoosh (2,7 s), joué 1,9 s ; licence non confirmée" },
  "ee-whooshes-earnedits-large-whoosh-low-hum.mp3": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.5, note: "grand whoosh avec bourdon grave (1,7 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-whoosh-01.mp3": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.5, note: "whoosh (2,0 s), attaque rapide ; licence non confirmée" },
  "ee-whooshes-earnedits-whoosh-02.mp3": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh (2,1 s), crête −1 dB ; licence non confirmée" },
  "sf-whooshes-cinematic-low-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh cinématique grave (2,2 s) ; licence non confirmée" },
  "sf-whooshes-cinematic-mediam-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh cinématique moyen (2,0 s) ; licence non confirmée" },
  "sf-whooshes-high-and-fast-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.4, fadeOutSec: 0.4, note: "whoosh aigu et rapide (1,6 s) ; licence non confirmée" },
  "sf-whooshes-high-and-fast-woosh.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh aigu et rapide (2,4 s) ; licence non confirmée" },
  "sf-whooshes-simple-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.4, fadeOutSec: 0.4, note: "whoosh simple (1,5 s) ; licence non confirmée" },
  "sf-whooshes-simple-whoosh-2.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh simple (2,0 s) ; licence non confirmée" },
  "sf-whooshes-smooth-and-fast-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.6, fadeOutSec: 0.5, note: "whoosh doux et rapide (1,75 s) ; licence non confirmée" },
  "sf-whooshes-smooth-like-a-butter-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.8, fadeOutSec: 0.7, note: "whoosh très doux (3,75 s), joué 1,8 s ; licence non confirmée" },
  "sf-whooshes-whoosh-deep-light-2.wav": { roles: ["whoosh-long"], maxSec: 1.8, fadeOutSec: 0.7, note: "whoosh profond léger (3,75 s), joué 1,8 s ; licence non confirmée" },
  "sf-whooshes-whoosh-deep-short.wav": { roles: ["whoosh-long"], maxSec: 1.4, fadeOutSec: 0.4, note: "whoosh profond court (2,3 s), attaque rapide ; licence non confirmée" },
  "sf-whooshes-long-whoosh.wav": { roles: ["whoosh-long"], maxSec: 2, fadeOutSec: 0.8, note: "long whoosh (4,3 s), joué 2,0 s ; licence non confirmée" },
  "sf-whooshes-fast-whoosh.wav": { roles: ["whoosh-long"], maxSec: 1.5, fadeOutSec: 0.5, note: "whoosh rapide (2,6 s, crête −14 dB remontée), joué 1,5 s ; licence non confirmée" },
  "ee-whooshes-earnedits-sci-fi-whoosh.mp3": { roles: ["zoom"], maxSec: 1.4, fadeOutSec: 0.4, note: "whoosh sci-fi (1,7 s) ; licence non confirmée" },
  "ee-whooshes-earnedits-sci-fi-sweep-ultra-high.mp3": { roles: ["zoom"], maxSec: 1.2, fadeOutSec: 0.3, note: "balayage très aigu (1,2 s, crête −13 dB remontée) ; licence non confirmée" },
  "ee-whooshes-earnedits-human-swoosh-long.mp3": { roles: ["zoom"], maxSec: 1.2, fadeOutSec: 0.4, note: "swoosh (2,3 s, crête −19 dB remontée), joué 1,2 s ; licence non confirmée" },
  "sf-whooshes-data-whoosh.wav": { roles: ["zoom"], maxSec: 1.4, fadeOutSec: 0.4, note: "whoosh « data » (2,85 s), joué 1,4 s ; licence non confirmée" },
  "sf-gear-smooth-and-premium-gear.wav": { roles: ["zoom"], maxSec: 1.3, fadeOutSec: 0.3, note: "mécanisme qui monte vers un pic (1,34 s) : aspiration de zoom ; licence non confirmée" },
  "ee-impacts-earnedits-dramatic-bass-hit.mp3": { roles: ["impact"], maxSec: 1.4, fadeOutSec: 0.6, note: "impact de basse dramatique (3,4 s), pic à 0,3 s, joué 1,4 s ; licence non confirmée" },
  "ee-impacts-earnedits-firework-impact.mp3": { roles: ["impact"], maxSec: 1.2, fadeOutSec: 0.5, note: "impact « feu d'artifice » (2,15 s), pic à 0,2 s ; licence non confirmée" },
  "ee-impacts-earnedits-low-bomb-impact.mp3": { roles: ["impact"], maxSec: 1.5, fadeOutSec: 0.6, note: "impact grave de type bombe (3,4 s), pic à 0,45 s ; licence non confirmée" },
  "ee-impacts-earnedits-low-hit-01.mp3": { roles: ["impact"], maxSec: 1.5, fadeOutSec: 0.6, note: "coup grave (12 s dont queue) : seule la première seconde et demie est jouée ; licence non confirmée" },
  "ee-impacts-earnedits-low-hit-02.mp3": { roles: ["impact"], maxSec: 1.4, fadeOutSec: 0.6, note: "coup grave (5,2 s), pic immédiat ; licence non confirmée" },
  "ee-whooshes-earnedits-cinematic-whoosh-hit.mp3": { roles: ["revelation"], maxSec: 2.2, fadeOutSec: 0.8, note: "souffle qui culmine en coup à 1,1 s (6,6 s) : réservé à la révélation (en accent, il tombait 1,1 s trop tard près du début de la vidéo, constaté sur le rendu test VIDEO 17), joué 2,2 s ; licence non confirmée" },
  "sf-gear-long-speed-gear.wav": { roles: ["accent"], maxSec: 0.5, fadeOutSec: 0.15, note: "déclic mécanique court (0,47 s) ; licence non confirmée" },
  "sf-gear-middle-gear.wav": { roles: ["accent"], maxSec: 0.7, fadeOutSec: 0.2, note: "mécanisme moyen (0,72 s) ; licence non confirmée" },
  "sf-pop-smooth-pop.wav": { roles: ["pop"], maxSec: 0.5, fadeOutSec: 0.1, note: "pop doux (0,5 s), attaque immédiate ; licence non confirmée" },
  "sf-pop-slow-and-smooth-pop.wav": { roles: ["pop"], maxSec: 0.7, fadeOutSec: 0.2, note: "pop lent et doux (0,72 s) ; licence non confirmée" },
  "sf-pop-sweet-ui-open.wav": { roles: ["pop"], maxSec: 0.9, fadeOutSec: 0.25, note: "ouverture d'interface douce (1,1 s) ; licence non confirmée" },
  "sf-pop-meadia-pop.wav": { roles: ["pop"], maxSec: 0.7, fadeOutSec: 0.2, note: "pop moyen (1,25 s), joué 0,7 s ; licence non confirmée" },
  "sf-clicks-click-2.wav": { roles: ["pop"], maxSec: 0.45, fadeOutSec: 0.1, note: "clic (0,47 s) ; licence non confirmée" },
  "sf-clicks-cinematic-click.wav": { roles: ["pop"], note: "clic cinématique très court (0,09 s) ; licence non confirmée" },
  "sf-clicks-high-click.wav": { roles: ["pop"], note: "clic aigu court (0,15 s) ; licence non confirmée" },
  "sf-clicks-click-1.wav": { roles: ["pop"], maxSec: 0.5, fadeOutSec: 0.15, note: "clic tonal (0,84 s), joué 0,5 s ; licence non confirmée" },
  "ee-accents-earnedits-brass-accent.mp3": { roles: ["revelation"], maxSec: 2.2, fadeOutSec: 0.8, note: "accent de cuivres (3,9 s), pic à 0,5 s, joué 2,2 s ; licence non confirmée" },
  "sf-data-collect-cinematic-data-collect-2.wav": { roles: ["revelation"], maxSec: 2.2, fadeOutSec: 0.8, note: "collecte de données cinématique (3,3 s), pic à 1,4 s ; licence non confirmée" },
  "ee-risers-earnedits-cymbal-riser.mp3": { roles: ["riser"], fadeOutSec: 0.3, note: "montée de cymbale (3 s), pic en fin ; crête −11 dB remontée ; licence non confirmée" },
  "ee-risers-earnedits-spiritual-riser-01.mp3": { roles: ["riser"], fadeOutSec: 0.3, note: "montée « spirituelle » (3 s), pic en fin ; licence non confirmée" },
  "ee-accents-earnedits-sci-fi-buzz.mp3": { roles: ["riser"], fadeOutSec: 0.2, note: "bourdonnement sci-fi qui monte (2,1 s), pic à 1,85 s ; licence non confirmée" },
  "sf-risers-riser-2.wav": { roles: ["riser"], fadeOutSec: 0.3, note: "montée de 6 s dont le pic est à 3 s ; licence non confirmée" },
  "sf-risers-riser.wav": { roles: ["riser"], fadeOutSec: 0.3, note: "montée (2 s), crête −12 dB remontée ; licence non confirmée" },
  "sf-risers-smooth-riser.wav": { roles: ["riser"], fadeOutSec: 0.3, note: "montée douce (2,5 s), pic à 1,9 s ; crête −19 dB remontée ; licence non confirmée" },
  "ee-risers-earnedits-whoosh-riser-01.mp3": { roles: ["riser"], fadeOutSec: 0.3, note: "whoosh qui monte (4,1 s), pic à 2,4 s ; crête −16 dB remontée ; licence non confirmée" },
  "ee-impacts-earnedits-creepy-impact.mp3": { excluded: "ambiance « creepy » : hors direction artistique premium" },
  "ee-impacts-earnedits-repeating-thud-bumps.mp3": { excluded: "série de coups répétés : un seul accent est voulu, pas un rythme" },
  "ee-impacts-earnedits-repeating-thud-knocks.mp3": { excluded: "série de coups répétés : un seul accent est voulu, pas un rythme" },
  "ee-whooshes-earnedits-jet-takeoff.mp3": { excluded: "décollage de jet : hors sujet" },
  "ee-whooshes-earnedits-ultra-fast-whistle.mp3": { excluded: "sifflement très court : effet cartoon, hors direction artistique" },
  "ee-whooshes-earnedits-whoosh-03.mp3": { excluded: "crête −25 dB et très bruité : remonté de +22 dB il ferait du souffle" },
  "ee-whooshes-earnedits-human-whoosh.mp3": { excluded: "crête −21 dB, double emploi avec le swoosh retenu" },
  "ee-whooshes-earnedits-metal-string-rise.mp3": { excluded: "corde métallique (4,8 s) : double emploi avec les risers retenus" },
  "ee-risers-earnedits-spiritual-riser-02.mp3": { excluded: "montée de 6 s au pic à 5,5 s : trop longue pour la carte de fin" },
  "ee-risers-earnedits-whoosh-riser-02.mp3": { excluded: "montée de 5,8 s, crête −14 dB : double emploi" },
  "sf-whooshes-cinematic-long-whoosh.wav": { excluded: "12 s : trop long, hors usage court" },
  "sf-risers-premium-riser.wav": { excluded: "pic immédiat (2 % de la durée) : ce n'est pas une montée" },
  "sf-risers-rjd-riser.wav": { excluded: "montée de 1 s au pic précoce : double emploi" },
  "sf-clicks-mouse-click-198485.wav": { excluded: "fichier de 28,8 s : clics multiples, hors usage" },
  "sf-pop-normal-pop.wav": { excluded: "attaque lente (0,8 s) : pas un pop" },
  "sf-pop-premium-and-smooth-pop.wav": { excluded: "pic à 3 s sur 4 s : pas un pop" },
  "sf-camera-shutters-camera-shutter.wav": { excluded: "obturateur : réservé à un usage manuel (photo, capture), jamais automatique" },
  "sf-camera-shutters-little-bit-hard-cammera-shutter.wav": { excluded: "obturateur : usage manuel uniquement" },
  "sf-camera-shutters-smooth-cammera-shutter.wav": { excluded: "obturateur : usage manuel uniquement" },
  "sf-data-collect-cinematic-data.wav": { excluded: "crête −29 dB : trop faible" },
  "sf-data-collect-data-collect.mp3": { excluded: "deux fichiers portent ce nom normalisé : classement ambigu, à trier à l'écoute" },
  "sf-data-collect-data-collect.wav": { excluded: "deux fichiers portent ce nom normalisé : classement ambigu, à trier à l'écoute" },
  "sf-data-collect-ma-tuttkile-stopwatch-3.wav": { excluded: "chronomètre de 5,6 s : hors usage" },
  "sf-gear-fast-gear.wav": { excluded: "engrenage en accélération de 2,9 s : double emploi" },
  "sf-gear-fast-gear-2.mp3": { excluded: "engrenage en accélération de 2,2 s : double emploi" },
  "sf-gear-soft-gear-1.wav": { excluded: "crête −18 dB : trop faible" },
  "sf-gear-soft-gear-2.wav": { excluded: "crête −14 dB, 2,2 s : double emploi" },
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
