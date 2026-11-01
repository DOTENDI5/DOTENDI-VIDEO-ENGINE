// Bibliothèque de ressources : types du catalogue, des packs et des recommandations.
// Règle centrale : chaque information indique sa SOURCE. Une hypothèse tirée d'un nom de fichier
// n'a jamais le même statut qu'une information vérifiée par l'utilisateur ou mesurée.

export type AssetType = "sfx" | "music" | "lottie" | "broll" | "image" | "font" | "lut";

/** Dossier de public/assets/ associé à chaque type. */
export const ASSET_DIRS: Record<AssetType, string> = {
  sfx: "sound-effects",
  music: "music",
  lottie: "lottie",
  broll: "videos/b-roll",
  image: "images",
  font: "fonts",
  lut: "luts",
};

export const SUPPORTED_EXT: Record<AssetType, string[]> = {
  sfx: [".wav", ".mp3", ".ogg", ".m4a", ".aac", ".flac"],
  music: [".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac"],
  lottie: [".json"],
  broll: [".mp4", ".mov", ".m4v", ".webm"],
  image: [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"],
  // WOFF/WOFF2 : chargeables par Chrome ; famille déduite du nom de fichier (pas d'analyse des glyphes).
  font: [".ttf", ".otf", ".woff", ".woff2"],
  lut: [".cube"],
};

export type InfoSource = "utilisateur" | "nom-de-fichier" | "analyse" | "mesure";

export type Tag = { value: string; source: InfoSource };

/** Rôle sémantique supposé d'un effet sonore. */
export type SfxRole = "rise" | "cinematic-rise" | "impact" | "hit" | "whoosh" | "pop" | "click" | "transition" | "notification" | "ambiance" | "reveal" | "success";

export type RoleHypothesis = { role: SfxRole; confidence: number; reasons: string[] };

export type License = {
  /** documentee = renseignée par l'utilisateur ; inconnue = rien de documenté (par défaut). */
  status: "documentee" | "inconnue";
  name: string | null;
  source: string | null;
  url: string | null;
  restrictions: string | null;
};

/** Mesures audio calculées sur le signal décodé (aucune déduction du contenu). */
export type AudioAnalysis = {
  analyzedSec: number;
  peakDb: number;
  rmsDb: number;
  /** Temps pour atteindre 90 % de l'enveloppe maximale. */
  attackSec: number;
  /** Position du maximum de l'enveloppe (0 = début, 1 = fin). */
  peakPosition: number;
  /** Pente de l'enveloppe en dB par seconde (positive = le son monte). */
  slopeDbPerSec: number;
  /** Rapport crête / efficace (dB) : élevé = son percussif. */
  crestDb: number;
  /** Taux de passage par zéro (0..1) : indicateur grossier de brillance / bruit. */
  zeroCrossingRate: number;
  /** Fraction du temps au-dessus de −30 dB par rapport au maximum : son « soutenu ». */
  sustain: number;
  /** Périodicité (0..1, autocorrélation) : proche de 1 = son tonal (note), proche de 0 = bruit (souffle). */
  periodicity: number;
  integratedLufs: number | null;
};

export type VideoAnalysis = {
  /** Changements de plan détectés par FFmpeg (scène), en secondes. */
  sceneChanges: number[];
  /** Vignettes générées (chemins relatifs du cache), pour vérification visuelle. */
  thumbnails: string[];
};

export type FontInfo = {
  family: string | null;
  subfamily: string | null;
  fullName: string | null;
  weight: number | null;
  italic: boolean;
  /** Avec empattements (classification PANOSE de la police) ; null si non déclaré. */
  serif: boolean | null;
  unitsPerEm: number | null;
  xHeightRatio: number | null;
  capHeightRatio: number | null;
  avgWidthRatio: number | null;
  /** Caractères français testés absents de la police. */
  missingFrenchChars: string[];
  glyphCount: number | null;
};

export type LottieInfo = { version: string | null; fps: number; frames: number; durationSec: number; width: number; height: number; layers: number; hasImages: boolean };

export type ValidationStatus = "ok" | "incomplet" | "erreur";

export type AssetEntry = {
  /** Stable : dérivé du contenu (empreinte), il ne change pas si le fichier est renommé. */
  id: string;
  type: AssetType;
  name: string;
  /** Chemin relatif à public/ (ex. assets/sound-effects/whoosh.wav), ou chemin absolu pour une police système. */
  path: string;
  origin: "bibliotheque" | "systeme";
  category: string;
  subcategory: string | null;
  format: string;
  sizeBytes: number;
  durationSec: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  sampleRate: number | null;
  channels: number | null;
  hash: string;
  /** Date de modification du fichier : permet de ne pas réanalyser un fichier inchangé. */
  mtimeMs: number;
  tags: Tag[];
  keywords: string[];
  mood: string[];
  /** Échelles 1..5, uniquement si renseignées ou mesurées. */
  intensity: number | null;
  energy: number | null;
  emotion: string[];
  useCases: string[];
  /** B-roll : sujets visibles VÉRIFIÉS par l'utilisateur (jamais déduits). */
  verifiedSubjects: string[];
  /** Moments intéressants (secondes) : changements de plan mesurés ou saisis. */
  momentsOfInterest: number[];
  license: License;
  roleHypotheses: RoleHypothesis[];
  audio: AudioAnalysis | null;
  video: VideoAnalysis | null;
  font: FontInfo | null;
  lottie: LottieInfo | null;
  /** LUT 3D .cube : taille, titre, catégorie supposée d'après le nom (à confirmer). */
  lut: { size: number; title: string | null; guessedCategory: string | null; guessReason: string | null } | null;
  verified: boolean;
  /** Autorisation d'usage donnée par le propriétaire du projet : ce n'est PAS une vérification juridique de la licence. */
  autorisationProprietaire?: AutorisationProprietaire | null;
  validation: { status: ValidationStatus; missing: string[]; errors: string[] };
  duplicateOf: string[];
  notes: string | null;
};

/** Métadonnées saisies à la main (public/assets/asset-metadata.json), par chemin relatif. */
export type UserMetadata = {
  category?: string;
  subcategory?: string;
  tags?: string[];
  keywords?: string[];
  mood?: string[];
  intensity?: number;
  energy?: number;
  emotion?: string[];
  useCases?: string[];
  role?: SfxRole;
  verifiedSubjects?: string[];
  momentsOfInterest?: number[];
  license?: { name?: string; source?: string; url?: string; restrictions?: string };
  verified?: boolean;
  autorisationProprietaire?: AutorisationProprietaire;
  notes?: string;
};

/** Décision du propriétaire du projet (qui, quand, pour quel usage). N'établit pas que la licence est valide. */
export type AutorisationProprietaire = { par: string; le: string; portee: string; note: string };

export type CatalogReport = {
  generatedAt: string;
  counts: Record<AssetType, number>;
  /** Entrées de métadonnées dont le fichier n'existe pas. */
  missingFiles: string[];
  /** Fichiers ignorés (format non pris en charge, mauvais dossier). */
  unsupported: { path: string; reason: string }[];
  duplicates: { hash: string; paths: string[] }[];
  incomplete: { path: string; missing: string[] }[];
  errors: { path: string; error: string }[];
};

export type Catalog = { version: 1; analyzerVersion?: number; generatedAt: string; root: string; assets: AssetEntry[]; report: CatalogReport };

export type Pack = {
  id: string;
  name: string;
  kind: AssetType | "mixte";
  description: string;
  assetIds: string[];
  createdAt: string;
  updatedAt: string;
};

/** Pack thématique calculé (jamais complété avec des fichiers absents). */
export type ThemePack = {
  id: string;
  kind: "music" | "broll" | "font";
  name: string;
  description: string;
  assetIds: string[];
  /** Pourquoi chaque ressource est dans le pack. */
  reasons: Record<string, string>;
  /** Termes pour trouver de nouvelles ressources quand le pack est vide ou maigre. */
  searchKeywords: string[];
  coverage: "vide" | "faible" | "correct";
};
