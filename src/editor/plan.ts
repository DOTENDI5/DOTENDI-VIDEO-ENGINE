import { buildCaptionPages } from "./captions.ts";
import { assignEmojis } from "./emoji.ts";
import { buildEffects, resolveBrolls } from "./effects.ts";
import { outputSize } from "./presets.ts";
import { buildSfxEvents } from "./sfx.ts";
import { complement, computeCutPlan } from "./silence.ts";
import { buildTimeline, mapIntervals } from "./timeline.ts";
import { doubtfulPassages, sanitizeWords } from "./transcript.ts";
import type { EditPlan, Interval, MediaInfo, MediaRef, ProjectSettings, SfxAsset, Transcript } from "./types.ts";
import { alternateBaseScales, buildZoomEvents, pickCutTransitions, resolveZoomContinuity } from "./zoom.ts";
import { DEFAULT_FACE_OPTIONS, type FaceTrackInput, buildFaceTrack } from "./face.ts";
import { type AssetFont, usedAssetFonts } from "./asset-fonts.ts";
import { captionColorProblems } from "./design-system.ts";
import { duplicateCaptionIntervals, effectsOutsideScenes, hideCaptionsIn, insertRhythmWarnings, planScenes, sceneFontFamilies, signatureIntervals } from "./scenes.ts";

export type PlanInputs = {
  settings: ProjectSettings;
  source: MediaRef;
  info: MediaInfo;
  /** Silences bruts détectés par FFmpeg (chronologie source). null = détection pas encore faite. */
  silences: Interval[] | null;
  transcript: Transcript | null;
  sfxLibrary: SfxAsset[];
  /** Détections de visage fournies par un détecteur (prioritaires sur les repères manuels). */
  faceInput?: FaceTrackInput | null;
  /** Polices trouvées dans public/assets/fonts (catalogue de la bibliothèque). */
  assetFonts?: AssetFont[];
};

/**
 * Construit le plan de montage complet. Fonction pure et déterministe : mêmes entrées → même
 * plan. Elle est appelée par l'aperçu (navigateur) ET par le serveur avant le rendu, ce qui
 * garantit que l'export correspond à ce qui a été prévisualisé.
 */
export const buildEditPlan = ({ settings: s, source, info, silences, transcript, sfxLibrary, faceInput = null, assetFonts = [] }: PlanInputs): EditPlan => {
  const warnings: string[] = [];
  const fps = s.fps;
  const { width, height } = outputSize(s.format, info);

  if (s.silence.enabled && silences === null) {
    warnings.push("Suppression des silences activée mais détection pas encore lancée : aucune coupe appliquée.");
  }
  const cuts = computeCutPlan(silences ?? [], info.durationSec, { ...s.silence, enabled: s.silence.enabled && silences !== null }, s.manualCuts, 1 / fps);
  const timeline = buildTimeline(cuts.kept, fps);
  const totalSec = timeline.totalFrames / fps;

  // Nettoyage systématique : les transcriptions enregistrées avant une correction en profitent aussi.
  const words = transcript ? sanitizeWords(transcript.words) : [];
  if (s.captions.enabled && !transcript) warnings.push("Sous-titres activés mais aucune transcription disponible.");
  // Passages peu sûrs (confiance Whisper mesurée) : signalés, jamais corrigés automatiquement.
  const doubtful = doubtfulPassages(words);
  if (doubtful.length) {
    const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
    warnings.push(`Transcription : ${doubtful.length} passage(s) à vérifier avant l'export — ${doubtful.slice(0, 4).map((d) => `« ${d.text} » (${fmt(d.start)})`).join(", ")}${doubtful.length > 4 ? "…" : ""}. Corrigez ou confirmez chaque mot dans la transcription.`);
  }
  if (s.captions.enabled) for (const p of captionColorProblems(s.captions)) warnings.push(`Sous-titres : ${p}.`);
  const built = s.captions.enabled ? buildCaptionPages(words, timeline, s.captions) : { pages: [], droppedWords: 0 };
  const { droppedWords } = built;
  // Émojis : bibliothèque contrôlée, seulement sur des mots mis en évidence, plafonnés.
  const { pages, placed: emojisPlaced } = assignEmojis(built.pages, s.captions.emojis);
  if (s.captions.enabled && s.captions.emojis.enabled && emojisPlaced === 0) warnings.push("Émojis activés mais aucun placé : aucun mot mis en évidence n'a d'émoji associé (bibliothèque ou associations du projet).");
  if (droppedWords > 0) {
    warnings.push(`${droppedWords} mot(s) de la transcription sont situés dans des passages coupés : ils ne sont pas affichés. Si un mot manque, réduisez le seuil de silence ou augmentez les marges.`);
  }
  // Les mots-clés servent aux zooms même si les sous-titres sont masqués.
  const keywordPages = s.captions.enabled ? pages : buildCaptionPages(words, timeline, { ...s.captions, enabled: true }).pages;

  // Continuité des zooms : chaque mouvement part de l'échelle réelle à son début.
  const cutTimes = timeline.segments.slice(1).map((seg) => seg.editStartFrame / fps);
  const { events: zooms, noops } = resolveZoomContinuity(buildZoomEvents(keywordPages, totalSec, s.zoom, cutTimes), cutTimes, fps);
  for (const z of noops) {
    warnings.push(`Zoom arrière « ${z.kind} » à ${z.start.toFixed(2)} s sans effet : l'image n'est pas zoomée à ce moment (placez-le après un zoom avant ou sur une coupe).`);
  }

  // Visage : détection automatique OU repères manuels selon le mode, stabilisés dans le temps.
  const auto = s.zoom.faceMode === "auto";
  const faceSource: FaceTrackInput | null = auto
    ? faceInput
    : s.zoom.faceKeyframes.length
      ? { source: "manuel", detector: null, samples: s.zoom.faceKeyframes.map((k) => ({ ...k, confidence: 1 })) }
      : null;
  const face =
    // Indépendant de l'activation des zooms : sert aussi au recadrage et au contrôle visuel.
    s.zoom.followFace && faceSource
      ? buildFaceTrack(faceSource, info.durationSec, {
          ...DEFAULT_FACE_OPTIONS,
          fallback: { x: s.zoom.anchorX, y: s.zoom.anchorY, h: DEFAULT_FACE_OPTIONS.fallback.h },
          // Un repère manuel reste valable jusqu'au suivant (il n'y a pas de « perte » à gérer).
          holdLostSec: faceSource.source === "manuel" ? Number.POSITIVE_INFINITY : DEFAULT_FACE_OPTIONS.holdLostSec,
          // Entre deux repères manuels éloignés, une trajectoire plus douce.
          smoothSec: faceSource.source === "manuel" ? 0.6 : DEFAULT_FACE_OPTIONS.smoothSec,
        })
      : null;
  if (s.zoom.enabled && s.zoom.followFace && !face) {
    warnings.push(
      !auto
        ? "Cadrage sur le visage activé mais aucune position de visage connue : les zooms visent le point d'ancrage réglé à la main. Marquez le visage dans l'onglet Zooms."
        : faceSource
          ? "Aucun visage trouvé par la détection : les zooms visent le point d'ancrage."
          : "Détection du visage non lancée : les zooms visent le point d'ancrage. Lancez « Détecter le visage » dans l'onglet Zooms & effets.",
    );
  }
  const baseScales = alternateBaseScales(timeline, s.zoom);
  const effects = buildEffects(zooms, s.effects, totalSec);
  const cutTransitions = pickCutTransitions(timeline, s.zoom);
  const brolls = resolveBrolls(s.brolls, words, timeline, totalSec);
  warnings.push(...brolls.warnings);

  // Scènes graphiques : plein écran par-dessus la vidéo, qui continue dessous (voix intacte).
  const scenes = planScenes(s.graphics, words, timeline, totalSec, { width, height });
  warnings.push(...scenes.warnings);
  warnings.push(...insertRhythmWarnings(scenes.scenes, totalSec));

  // Sons reliés aux événements VISIBLES : zooms hors scènes, entrées et éléments des scènes, transitions.
  const sfx = buildSfxEvents(zooms, pages, effects, sfxLibrary, s.sfx, totalSec, cutTransitions.map((c) => c.time), scenes.scenes);
  for (const c of sfx.skipped) warnings.push(`Aucun fichier SFX disponible pour la catégorie « ${c} » : ces sons sont ignorés.`);
  for (const b of brolls.clips) {
    if (b.mode === "pleinEcran" && scenes.scenes.some((sc) => sc.fullScreen && b.start < sc.start + sc.duration && sc.start < b.start + b.duration)) {
      warnings.push(`B-roll « ${b.media.path} » recouvert par une scène graphique : la scène est affichée au-dessus.`);
    }
  }
  // Pas deux fois la même information : sous-titres masqués quand la scène affiche déjà ce qui est dit.
  // Scènes signature : sous-titres toujours effacés (leur texte est déjà mis en scène) ; ailleurs, seulement les doublons.
  const hidden = [...signatureIntervals(scenes.scenes), ...(s.graphics.dedupeCaptions ? duplicateCaptionIntervals(scenes.scenes, pages) : [])];
  const shownPages = hidden.length ? hideCaptionsIn(pages, hidden) : pages;
  // Bande des sous-titres encore visibles pendant chaque scène : la composition se place à côté, jamais dessous.
  // Hauteur estimée : deux lignes de sous-titres, centrées sur positionY.
  const captionHalf = (2 * s.captions.fontSizePx * 1.3) / height / 2 + 0.02;
  const plannedScenes = scenes.scenes.map((sc) => ({
    ...sc,
    captionsBand:
      s.captions.enabled && shownPages.some((p) => p.words.some((w) => w.end > sc.start && w.start < sc.start + sc.duration))
        ? { top: Math.max(0, s.captions.positionY - captionHalf), bottom: Math.min(1, s.captions.positionY + captionHalf) }
        : null,
  }));
  // Effets visant l'image de la personne (cadres, flèches, textes…) : masqués pendant les scènes plein écran.
  const shownEffects = effectsOutsideScenes(effects, plannedScenes);
  if (shownEffects.hidden.length) warnings.push(`${shownEffects.hidden.length} effet(s) graphique(s) masqué(s) pendant les scènes plein écran : ils visent l'image de la personne, remplacée à ce moment.`);

  if (s.music.enabled && !s.music.media) warnings.push("Musique activée mais aucun fichier choisi.");
  // Une production finale prévoit une musique de fond : son absence est signalée (jamais remplacée en silence).
  if (!s.music.enabled) warnings.push("Aucune musique de fond : importez une musique dont vous avez les droits (onglet Audio), ou confirmez que cette vidéo n'en a pas.");
  if (!info.hasAudio) warnings.push("La vidéo source n'a pas de piste audio : voix, ducking et détection de silence indisponibles.");

  // Présence réelle de la voix = tout ce qui n'est pas un silence détecté.
  const voiceSrc = silences ? complement(silences, info.durationSec) : info.hasAudio ? [{ start: 0, end: info.durationSec }] : [];
  const voiceIntervals = mapIntervals(timeline, voiceSrc);

  // Moments forts : fin d'entrée des zooms punchline/réaction et effets d'impact (fenêtre de 0,6 s).
  const strong = [
    ...zooms.filter((z) => z.kind === "punchline" || z.kind === "reaction").map((z) => z.start + z.duration),
    ...effects.filter((e) => e.kind === "impact" || e.kind === "flash").map((e) => e.start),
  ];
  const musicDips = strong.sort((a, b) => a - b).map((t) => ({ start: Math.max(0, t - 0.1), end: t + 0.5 }));

  return {
    version: 1,
    fps,
    width,
    height,
    durationInFrames: Math.max(1, timeline.totalFrames),
    source: { media: source, info },
    timeline,
    cuts,
    baseScales,
    captions: { settings: s.captions, pages: shownPages },
    zooms,
    zoom: { maxScale: s.zoom.maxScale, anchorX: s.zoom.anchorX, anchorY: s.zoom.anchorY, intensity: s.zoom.intensity, recenter: s.zoom.recenter, targetY: s.zoom.targetY },
    face,
    fontFaces: usedAssetFonts(assetFonts, [s.captions.fontFamily, s.captions.emphasisFontFamily, s.theme.fonts.caption, s.theme.fonts.title, ...sceneFontFamilies(scenes.scenes)]),
    cutTransitions,
    scenes: plannedScenes,
    effects: shownEffects.kept,
    fades: s.effects.enabled ? { inSec: s.effects.fadeInSec, outSec: s.effects.fadeOutSec } : { inSec: 0, outSec: 0 },
    brolls: brolls.clips,
    sfx: sfx.events,
    music: { ...s.music, enabled: s.music.enabled && s.music.media !== null },
    audio: s.audio,
    voiceIntervals,
    musicDips,
    theme: s.theme,
    warnings,
  };
};
