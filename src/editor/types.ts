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
  | "createur";

export type CaptionSettings = {
  enabled: boolean;
  style: CaptionStyleId;
  fontFamily: string;
  fontWeight: number;
  fontSizePx: number;
  letterSpacingEm: number;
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
};

export type CaptionWord = {
  text: string;
  start: number; // edit
  end: number; // edit
  emphasis: boolean;
  estimated: boolean;
};

export type CaptionPage = { start: number; end: number; words: CaptionWord[] };

// ---------- Zooms ----------
export type EasingId = "linear" | "easeIn" | "easeOut" | "easeInOut" | "spring";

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
};

export type CutTransition = "aucune" | "zoom" | "glissement";

export type CameraState = { scale: number; anchorX: number; anchorY: number; translateX: number; translateY: number };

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

export type SfxAsset = { id: string; category: SfxCategory; label: string; media: MediaRef; durationSec: number | null };

export type SfxEvent = {
  id: string;
  time: number; // edit
  category: SfxCategory;
  assetId: string;
  media: MediaRef;
  volume: number;
  trigger: "zoom" | "sous-titre" | "effet" | "manuel";
};

export type SfxSettings = {
  enabled: boolean;
  volume: number;
  categories: Record<SfxCategory, boolean>;
  onZoom: boolean;
  onPunchline: boolean;
  onCaptionPop: boolean;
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
  theme: Theme;
  export: ExportSettings;
};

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
  zoom: Pick<ZoomSettings, "maxScale" | "anchorX" | "anchorY" | "intensity">;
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
  theme: Theme;
  warnings: string[];
};
