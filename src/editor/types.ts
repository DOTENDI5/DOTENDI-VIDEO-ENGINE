// Types du moteur de montage DOTENDI.
// Convention : toutes les durées sont en SECONDES. "src" = chronologie de la vidéo d'origine,
// "edit" = chronologie du montage final (après suppression des silences).

export type Interval = { start: number; end: number };

/** Référence vers un média : fichier du projet (workspace) ou ressource intégrée (dossier public/). */
export type MediaRef = { kind: "project" | "builtin"; path: string };

export type MediaInfo = {
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  videoCodec: string;
  hasAudio: boolean;
  audioCodec: string | null;
  sampleRate: number | null;
  channels: number | null;
  sizeBytes: number;
  formatName: string;
  rotation: number;
  /** Métadonnées colorimétriques lues par FFprobe (absentes sur les anciens projets). */
  color?: {
    pixFmt: string | null;
    space: string | null;
    transfer: string | null;
    primaries: string | null;
    range: string | null;
    bitDepth: number | null;
    /** Transfert PQ (smpte2084) ou HLG (arib-std-b67) : contenu HDR. */
    hdr: boolean;
  };
};

// ---------- Silences ----------
export type SilenceMode = "prudent" | "dynamique" | "personnalise";

export type SilenceSettings = {
  enabled: boolean;
  mode: SilenceMode;
  /** Seuil sous lequel le son est considéré comme silence (dBFS, négatif). */
  thresholdDb: number;
  /** Durée minimale d'un silence pour qu'il soit raccourci. */
  minSilenceSec: number;
  /** Marge conservée AVANT la reprise de parole (protège les attaques de consonnes). */
  paddingBeforeSec: number;
  /** Marge conservée APRÈS la fin de parole (protège les fins de mots, respiration). */
  paddingAfterSec: number;
  /** Durée minimale d'un segment conservé ; plus court, il est fusionné avec son voisin. */
  minKeepSec: number;
  /** Une coupe plus courte que ceci n'est pas faite (inutile et risquée). */
  minCutSec: number;
};

export type CutPlan = { kept: Interval[]; removed: Interval[]; sourceDuration: number };

// ---------- Timeline ----------
export type TimelineSegment = {
  index: number;
  srcStart: number;
  srcEnd: number;
  /** Frame de la source où commence le segment (trimBefore). */
  srcStartFrame: number;
  editStartFrame: number;
  editEndFrame: number;
};

export type Timeline = { fps: number; segments: TimelineSegment[]; totalFrames: number };

// ---------- Transcription ----------
export type WordTiming = "whisper" | "estimated" | "manual";

export type Word = {
  id: string;
  text: string;
  start: number; // src
  end: number; // src
  confidence: number | null;
  timing: WordTiming;
};

export type TranscriptSegment = { start: number; end: number; text: string; wordIds: string[] };

export type Transcript = {
  version: 1;
  language: string;
  source: "whisper" | "import-srt" | "manual";
  model: string | null;
  words: Word[];
  segments: TranscriptSegment[];
  edited: boolean;
  warnings: string[];
  createdAt: string;
};

// ---------- Sous-titres ----------
export type CaptionStyleId =
  | "simple"
  | "motParMot"
  | "karaoke"
  | "motsCles"
  | "bandeau"
  | "anime"
  | "createur"
  | "editorial";

export type CaptionSettings = {
  enabled: boolean;
  style: CaptionStyleId;
  fontFamily: string;
  fontWeight: number;
  fontSizePx: number;
  letterSpacingEm: number;
  /** Interligne des sous-titres (1 = lignes serrées ; 1,15 par défaut). */
  lineHeight: number;
  /** Position verticale du centre des sous-titres, en fraction de la hauteur (0 = haut). */
  positionY: number;
  textColor: string;
  highlightColor: string;
  keywordColor: string;
  boxColor: string;
  shadow: boolean;
  strokePx: number;
  uppercase: boolean;
  maxWordsPerPage: number;
  maxCharsPerLine: number;
  maxPageDurationSec: number;
  /** Mots (sans accents ni casse) à mettre en évidence. */
  keywords: string[];
  /** Preset typographique appliqué en dernier (les réglages restent modifiables ensuite). */
  typoPreset: TypoPresetId;
  /** Police des mots mis en évidence ("" = même police que le texte). */
  emphasisFontFamily: string;
  strokeColor: string;
  /** Ombre portée 0..1. */
  shadowStrength: number;
  /** Lueur 0..1 (0 = aucune) et sa couleur. */
  glow: number;
  glowColor: string;
  /** Reflet brillant 0..1 (0 = texte plat). */
  gloss: number;
  /** Palette du système de design appliquée en dernier ("" = couleurs choisies à la main). */
  paletteId: string;
  /** Expressions jamais coupées entre deux pages ou deux lignes (« DR Studio », « porte d'entrée »). */
  keepTogether: string[];
  /** Émojis de la bibliothèque contrôlée (src/editor/emoji.ts), placés sur des mots-clés et plafonnés. */
  emojis: CaptionEmojiSettings;
};

export type CaptionEmojiSettings = {
  enabled: boolean;
  /** Plafond par minute de montage (0 = aucun). */
  maxPerMinute: number;
  /** Écart minimal entre deux émojis (s). */
  minGapSec: number;
  /** Associations ajoutées par le projet : mot (sans accents ni casse) → émoji de la bibliothèque. */
  map: Record<string, string>;
};

export type TypoPresetId = "clean" | "bold" | "cinematic" | "futuristicGloss" | "glamGloss" | "personnalise";

export type CaptionWord = {
  text: string;
  start: number; // edit
  end: number; // edit
  emphasis: boolean;
  estimated: boolean;
  /** Doit rester sur la même page et la même ligne que le mot suivant (sigle + nom, nombre + unité, expression). */
  glue?: boolean;
  /** Émoji affiché après le mot (bibliothèque contrôlée). */
  emoji?: string;
};

export type CaptionPage = { start: number; end: number; words: CaptionWord[] };

// ---------- Zooms ----------
export type EasingId = "linear" | "easeIn" | "easeOut" | "easeInOut" | "smooth" | "spring";

export type ZoomKind =
  | "lentIn"
  | "rapideIn"
  | "lentOut"
  | "rapideOut"
  | "revelation"
  | "reaction"
  | "punchline"
  | "alterne"
  | "panoramique"
  | "microRythme"
  | "rebond"
  | "cameraDynamique"
  | "retourFluide";

export type ZoomEvent = {
  id: string;
  kind: ZoomKind;
  start: number; // edit
  duration: number; // phase d'entrée
  fromScale: number;
  toScale: number;
  anchorX: number; // 0..1
  anchorY: number; // 0..1
  panX: number; // fraction de largeur, appliquée progressivement
  panY: number;
  easing: EasingId;
  hold: number; // maintien à toScale
  returnDuration: number; // 0 = pas de retour
  returnEasing: EasingId;
  intensity: number; // 0..1, information
  source: "auto-mot-cle" | "auto-phrase" | "auto-rythme" | "manuel";
};

export type ZoomSettings = {
  enabled: boolean;
  intensity: number; // 0..1
  maxScale: number;
  anchorX: number;
  anchorY: number;
  /** Alterne cadrage normal / rapproché à chaque coupe (masque les jump cuts). */
  alternateOnCuts: boolean;
  alternateScale: number;
  onKeywords: boolean;
  keywordZoom: ZoomKind;
  /** Zoom au début de chaque nouvelle phrase (après un point, « ? » ou « ! »). */
  onSentences: boolean;
  sentenceZoom: ZoomKind;
  rhythm: boolean;
  rhythmEverySec: number;
  minGapSec: number;
  manual: ZoomEvent[];
  /** Transition visuelle aux coupes : aucune, petit zoom d'impact ou glissement rapide. */
  cutTransition: CutTransition;
  /** Écart minimal entre deux transitions (évite d'en mettre à chaque coupe). */
  cutTransitionMinGapSec: number;
  /** Fluidité : multiplie la durée des mouvements (0,6 = vif, 2 = très doux). */
  smoothness: number;
  /** Recentrage du visage pendant le zoom (0 = reste en place, 1 = rejoint la cible). */
  recenter: number;
  /** Hauteur à l'écran où placer le visage quand on zoome (0 = haut). */
  targetY: number;
  /** Cadrer les zooms sur le visage (repères ou détection), sinon sur le point d'ancrage. */
  followFace: boolean;
  /** Source de la position du visage : détection automatique OU repères manuels (jamais mélangés). */
  faceMode: "auto" | "manuel";
  /** Repères du visage saisis à la main (chronologie SOURCE, coordonnées normalisées). */
  faceKeyframes: { t: number; x: number; y: number; h: number }[];
};

export type CutTransition = "aucune" | "zoom" | "glissement";

/** Zoom calculé à un instant (le cadrage autour du visage est calculé par computeFraming). */
export type CameraState = { scale: number; panX: number; panY: number };

// ---------- Effets graphiques ----------
export type EffectKind =
  | "flash"
  | "shake"
  | "fondu"
  | "flou"
  | "carteTitre"
  | "cercle"
  | "soulignement"
  | "fleche"
  | "compteur"
  | "barreProgression"
  | "emoji"
  | "impact"
  | "encadre"
  | "texteAnime"
  | "graphique"
  | "lottie";

export type EffectEvent = {
  id: string;
  kind: EffectKind;
  start: number; // edit
  duration: number;
  intensity: number;
  text?: string;
  x?: number; // 0..1
  y?: number; // 0..1
  value?: number;
  /** Graphique : valeurs des barres (séparées par des virgules dans l'interface). */
  values?: number[];
  /** Animation Lottie (fichier JSON de la bibliothèque) et sa taille relative à la largeur. */
  media?: MediaRef;
  scale?: number;
  source: "auto" | "manuel";
};

export type EffectsSettings = {
  enabled: boolean;
  flashOnPunchline: boolean;
  shakeOnPunchline: boolean;
  shakeIntensity: number;
  fadeInSec: number;
  fadeOutSec: number;
  progressBar: boolean;
  manual: EffectEvent[];
};

// ---------- B-roll ----------
export type BrollMode = "pleinEcran" | "incrustation" | "fenetre";

export type BrollClip = {
  id: string;
  media: MediaRef;
  mediaType: "video" | "image";
  start: number; // edit
  duration: number;
  srcIn: number;
  mode: BrollMode;
  fit: "cover" | "contain";
  fadeSec: number;
  volume: number;
  keepAudio: boolean;
  /** Mot de la transcription auquel le B-roll est rattaché (il suit les coupes). */
  linkedWordId: string | null;
  /** Étalonnage propre à ce clip (indépendant de la vidéo principale). */
  color?: ColorGrade;
  /** Coin de l'incrustation (mode « incrustation ») : à choisir pour ne pas couvrir le visage. */
  corner?: "hautGauche" | "hautDroite" | "milieuGauche" | "milieuDroite";
};

// ---------- SFX ----------
export type SfxCategory =
  | "whoosh"
  | "impact"
  | "pop"
  | "click"
  | "transition"
  | "riser"
  | "hit"
  | "swoosh"
  | "notification"
  | "ambiance"
  | "revelation"
  | "validation";

export type SfxAsset = {
  id: string;
  category: SfxCategory;
  label: string;
  media: MediaRef;
  durationSec: number | null;
  /** Gain qui ramène la crête du fichier à −3 dBFS (catalogue des rôles sonores) ; absent = 0 dB. */
  gainDb?: number;
  /** Position du transitoire principal dans le fichier (s) : il est placé SUR l'événement visuel. */
  hitSec?: number;
  /** Durée utile jouée (s) et fondu de sortie (s) : pas de coupure sèche des fichiers longs. */
  maxSec?: number;
  fadeOutSec?: number;
};

export type SfxEvent = {
  id: string;
  time: number; // edit
  category: SfxCategory;
  assetId: string;
  media: MediaRef;
  volume: number;
  trigger: "zoom" | "sous-titre" | "effet" | "scene" | "manuel";
  /** Durée jouée (s, défaut 4) ; fondus d'entrée et de sortie (s). */
  durationSec?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
};

export type SfxSettings = {
  enabled: boolean;
  volume: number;
  categories: Record<SfxCategory, boolean>;
  onZoom: boolean;
  onPunchline: boolean;
  onCaptionPop: boolean;
  /** Sons des scènes graphiques : transition à l'entrée, « pop » à l'apparition de chaque élément. */
  onScenes: boolean;
  /** Nappe d'ambiance (rôle « ambiance ») sous les scènes plein écran, très basse, avec fondus. */
  ambianceUnderScenes: boolean;
  minGapSec: number;
  maxPerMinute: number;
  /** Décalage global (négatif = avance le son). */
  offsetSec: number;
  /** Sons ajoutés à la main ou acceptés depuis l'assistant ; `media` = fichier précis choisi. */
  manual: { time: number; category: SfxCategory; volume: number; media?: MediaRef; label?: string }[];
};

// ---------- Audio ----------
export type MusicSettings = {
  enabled: boolean;
  media: MediaRef | null;
  volume: number;
  startOffsetSec: number;
  /** Durée de la musique dans le montage (0 = jusqu'à la fin). Le fondu de sortie s'y applique. */
  durationSec: number;
  fadeInSec: number;
  fadeOutSec: number;
  loop: boolean;
  ducking: boolean;
  /** Niveau de la musique pendant la voix (fraction du volume). */
  duckLevel: number;
  duckAttackSec: number;
  duckReleaseSec: number;
  /** Baisse supplémentaire de la musique sur les punchlines et impacts. */
  dipOnPunchlines: boolean;
  dipLevel: number;
};

export type AudioSettings = {
  voiceVolume: number;
  /** Micro-fondu aux coupes pour éviter les clics. */
  cutFadeFrames: number;
  normalize: boolean;
  targetLufs: number;
  truePeakDb: number;
  /** Si la crête mesurée dépasse truePeakDb sans normalisation, un limiteur est appliqué. */
  clipGuard: boolean;
  /** Réduction du bruit de fond de la voix (traitement FFmpeg non destructif). */
  denoise: "off" | "moderee" | "forte";
};

// ---------- Thème ----------
export type Theme = {
  id: string;
  name: string;
  colors: {
    accent: string;
    accent2: string;
    background: string;
    text: string;
    shadow: string;
  };
  fonts: { caption: string; title: string };
  logo: {
    enabled: boolean;
    media: MediaRef | null;
    text: string;
    position: "hautGauche" | "hautDroite" | "basGauche" | "basDroite";
    sizePx: number;
    opacity: number;
  };
};

// ---------- Scènes graphiques ----------
/** Familles de composition (l'apparence) ; le contenu est décrit par SceneLayout. */
export type ScenePresetId = "editorialBlanc" | "premiumSombre" | "information" | "typoDynamique" | "chronologie" | "carteIllustree";
/**
 * Ce que montre la scène. « nom » est un bandeau sur la vidéo (le visage reste visible) ;
 * toutes les autres remplacent l'image de la personne, plein écran, pendant leur intervalle.
 */
export type SceneLayout = "titre" | "motCle" | "phrase" | "chiffre" | "etapes" | "carte" | "nom" | "murCartes" | "pageProfil" | "manifeste" | "chrono" | "filConducteur" | "logoFin" | "depart" | "commentaire";
export type ScenePalette = { background: string; text: string; accent: string; secondary: string };
export type SceneEnter = "fondu" | "montee" | "revelation";
export type SceneExit = "fondu" | "rapide";

export type GraphicScene = {
  id: string;
  /** Proposition d'origine (null = scène créée à la main) : une proposition acceptée n'est plus reproposée. */
  proposalId: string | null;
  layout: SceneLayout;
  /** null = style du projet. */
  preset: ScenePresetId | null;
  title: string;
  subtitle: string;
  /** Étapes ou dates (mise en page « etapes »). */
  items: string[];
  /** Image ou logo LOCAL réellement présent ; null = composition typographique. */
  media: MediaRef | null;
  /** Premier et dernier mot de la transcription couverts (chronologie SOURCE) : la scène suit les coupes. */
  fromWordId: string;
  toWordId: string;
  /** Garder le visage : la scène est conservée dans la liste mais pas affichée. */
  keepFace: boolean;
  /** Couleurs propres à cette scène (sinon palette du projet). */
  palette: Partial<ScenePalette> | null;
  enter: SceneEnter;
  exit: SceneExit;
  /** Fond : null = règle du projet, "uni" = couleur unie, sinon identifiant d'un dégradé. */
  gradient?: string | null;
  /** Grille de composition : null = choisie automatiquement. */
  grid?: import("./design-system.ts").GridId | null;
  /** Mot (temps source) auquel chaque élément de « items » apparaît : énumération synchronisée sur la parole. */
  itemWordIds?: string[] | null;
};

export type GraphicsSettings = {
  enabled: boolean;
  /** Style par défaut des scènes du projet. */
  preset: ScenePresetId;
  /** Palette commune à toutes les scènes ; null = palette du preset. */
  palette: ScenePalette | null;
  /** Scènes acceptées ou créées (propres au projet, jamais effacées par un recalcul). */
  scenes: GraphicScene[];
  /** Propositions refusées (identifiants stables). */
  rejected: string[];
  /** Masquer les sous-titres pendant une scène qui affiche déjà ce qui est dit. */
  dedupeCaptions: boolean;
  /** Polices des scènes choisies dans la bibliothèque (null = police du style). */
  titleFont: string | null;
  bodyFont: string | null;
  /** Dégradé du projet (null = fonds unis) : appliqué seulement aux titres, chiffres et mots-clés. */
  gradient: string | null;
};

/** Apparence calculée d'une scène (preset + palette + polices). */
export type SceneStyle = {
  preset: ScenePresetId;
  palette: ScenePalette;
  titleFont: string;
  bodyFont: string;
  titleWeight: number;
  bodyWeight: number;
  uppercaseTitle: boolean;
  align: "centre" | "gauche";
  ornament: "lignes" | "arcs" | "blocs" | "frise" | "cadre" | "aucun";
};

/** Scène placée dans le montage (secondes du MONTAGE). */
export type PlannedScene = {
  id: string;
  layout: SceneLayout;
  title: string;
  subtitle: string;
  items: string[];
  media: MediaRef | null;
  start: number;
  duration: number;
  /** Plein écran (remplace la vidéo) ou bandeau (le visage reste visible). */
  fullScreen: boolean;
  /** Bande occupée par les sous-titres visibles pendant la scène (fractions de la hauteur) ; null = aucun. */
  captionsBand: { top: number; bottom: number } | null;
  style: SceneStyle;
  enter: SceneEnter;
  exit: SceneExit;
  /** Fond calculé : uni, ou dégradé avec la couleur de texte lisible sur tous ses arrêts. */
  background: { kind: "uni" } | { kind: "degrade"; id: string; css: string; minContrast: number };
  grid: import("./design-system.ts").GridId;
  /** Instant d'apparition de chaque élément, en secondes depuis le début de la scène ; null = apparition échelonnée. */
  itemTimes?: number[] | null;
  /** Agrandissement des éléments d'une liste (presets plein écran de la Motion Library) ; absent = 1, rendu inchangé. */
  itemScale?: number;
  /** Liste synchronisée centrée comme un bloc (presets de la Motion Library) ; absent = alignée à gauche, rendu inchangé. */
  listAlign?: "centre";
  /** Agrandissement du texte secondaire de la mise en page hiérarchique (1 à 2) ; absent = 1, rendu inchangé. */
  subtitleScale?: number;
};

// ---------- Formats ----------
export type FormatId = "vertical" | "horizontal" | "carre" | "source";

export type ExportSettings = {
  fileName: string;
  outputDir: string | null; // null = dossier exports du workspace
  crf: number;
  x264Preset: "ultrafast" | "veryfast" | "fast" | "medium" | "slow";
  audioBitrate: "128k" | "192k" | "256k";
  /** Échelle de rendu pour l'aperçu rapide (0.25..1). */
  previewScale: number;
};

/** Étalonnage par LUT 3D : fichier .cube de la bibliothèque, intensité 0..1. */
export type ColorGrade = { enabled: boolean; lut: MediaRef | null; intensity: number };

export type ProjectSettings = {
  presetId: string;
  format: FormatId;
  fps: number;
  silence: SilenceSettings;
  captions: CaptionSettings;
  zoom: ZoomSettings;
  effects: EffectsSettings;
  sfx: SfxSettings;
  music: MusicSettings;
  audio: AudioSettings;
  brolls: BrollClip[];
  /** Scènes graphiques et pauses éditoriales (remplacent temporairement l'image de la personne). */
  graphics: GraphicsSettings;
  /** Étalonnage de la vidéo principale. */
  color: ColorGrade;
  theme: Theme;
  export: ExportSettings;
  /** Coupes manuelles (secondes de la vidéo d'origine), appliquées après les coupes automatiques. */
  manualCuts: ManualCuts;
};

/**
 * Coupes décidées à la main, en temps SOURCE : elles restent attachées aux mêmes paroles quand les
 * réglages automatiques changent. « restored » annule une coupe (automatique ou manuelle) sur l'intervalle.
 * Listes triées, sans chevauchement, et disjointes entre elles (la dernière action gagne).
 */
export type ManualCuts = { removed: Interval[]; restored: Interval[] };

// ---------- Plan de montage ----------
export type EditPlan = {
  version: 1;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  source: { media: MediaRef; info: MediaInfo };
  timeline: Timeline;
  cuts: CutPlan;
  /** Échelle de base par segment (alternance aux coupes). */
  baseScales: number[];
  captions: { settings: CaptionSettings; pages: CaptionPage[] };
  zooms: ZoomEvent[];
  zoom: Pick<ZoomSettings, "maxScale" | "anchorX" | "anchorY" | "intensity" | "recenter" | "targetY">;
  /** Trajectoire lissée du visage (chronologie SOURCE) ; null = cadrage sur le point d'ancrage. */
  face: import("./face.ts").FaceTrack | null;
  /** Polices des assets à charger (@font-face) avant de dessiner : seulement celles utilisées. */
  fontFaces: import("./asset-fonts.ts").AssetFont[];
  effects: EffectEvent[];
  /** Fondus d'ouverture / de fermeture de la vidéo (0 = aucun). */
  fades: { inSec: number; outSec: number };
  brolls: BrollClip[];
  sfx: SfxEvent[];
  music: MusicSettings;
  audio: AudioSettings;
  /** Intervalles où la voix est réellement présente, en chronologie du montage. */
  voiceIntervals: Interval[];
  /** Moments forts (punchlines, impacts) où la musique est baissée davantage. */
  musicDips: Interval[];
  /** Transitions aux coupes retenues (instant de la coupe dans le montage). */
  cutTransitions: { time: number; kind: Exclude<CutTransition, "aucune"> }[];
  /** Scènes graphiques retenues, triées et sans chevauchement. */
  scenes: PlannedScene[];
  theme: Theme;
  warnings: string[];
};
