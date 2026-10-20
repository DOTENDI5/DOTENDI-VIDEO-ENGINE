// DR STUDIO Motion Library — fiches des dix références motion design.
// Source : les dix premiers prompts du document « PROMPT MOTION.docx » fourni par l'utilisateur le 18/10/2026
// (choix de l'utilisateur), archivés mot pour mot dans docs/motion-library/sources/document-prompt-motion/
// (un fichier par prompt + manifeste avec empreintes SHA-256 + copie du .docx). Une fiche DÉCRIT un prompt ;
// elle n'est pas exécutable. Les fiches 01 à 10 de la mission (résumés) sont conservées dans sources/ref-XX.md,
// marquées comme remplacées.
import type { SupportLevel } from "./schema.ts";

export type SourceStatus = "archivee" | "manquante";

export type MotionReference = {
  /** Identifiant stable (ne jamais réutiliser ni renommer). */
  id: string;
  number: number;
  name: string;
  /** Titre écrit par l'utilisateur dans le document (tel quel, sans la balise qui le suit). */
  documentTitle: string;
  category: "showreel" | "survol-3d" | "sting-produit" | "film-produit";
  description: string;
  uses: string[];
  constraints: string[];
  /** Structure temporelle définie par le prompt (secondes). */
  timing: { totalSec: number | null; outline: string[] } | null;
  motion: string[];
  audio: string[];
  formats: string[];
  /** Variables qu'un futur preset devrait exposer (d'après les entrées du prompt). */
  variables: string[];
  /** Capacités demandées par le prompt, avec leur état dans NOTRE moteur (Remotion 2D, CPU, sans WebGL). */
  dependencies: { need: string; available: boolean }[];
  support: SupportLevel;
  /** Preset exécutable associé, s'il existe. */
  presetId: string | null;
  source: { status: SourceStatus; path: string; sha256: string };
  /** Corps identique à celui d'une autre référence (seul le titre du document diffère). */
  sameBodyAs: string | null;
  basis: string;
};

const BASIS = "Prompt original archivé mot pour mot (document « PROMPT MOTION.docx », 18/10/2026) ; fiche rédigée à partir de ce texte.";
const DIR = "docs/motion-library/sources/document-prompt-motion";
const src = (n: number, sha256: string) => ({ status: "archivee" as const, path: `${DIR}/prompt-${String(n).padStart(2, "0")}.txt`, sha256 });
const dep = (need: string, available: boolean) => ({ need, available });

// Briques communes aux prompts « showreel 15 s » (1, 4, 7) et « film produit à objet conducteur » (5, 6, 8, 10).
const SHOWREEL_DEPS = [
  dep("Typographie cinétique", true),
  dep("Titre final", true),
  // Capacités démontrées par le prototype « Showreel en boucle » (src/motion/fx, tests/editor/showreel-boucle.test.ts).
  dep("Morphing de formes et de texte d'un plan à l'autre", true),
  dep("Passage 2D → 3D (CSS 3D, sans WebGL)", true),
  dep("Bande-son générée en code (synthèse PCM ; Web Audio n'est pas capturé au rendu), synchronisée à 120 BPM", true),
  dep("Flou de mouvement par sous-images (ffmpeg tmix)", true),
  dep("Boucle : dernière image identique à la première", true),
  dep("60 i/s (le prototype est en 30 i/s)", false),
];
const THROUGH_LINE_DEPS = [
  dep("Titres, mots-clés, carte de fin", true),
  dep("Objet conducteur qui se transforme d'une scène à l'autre", false),
  dep("Interface réelle reconstruite en calques vectoriels", false),
  dep("Curseur qui pilote clics et glisser-déposer", false),
  dep("Caméra « screen studio » (zoom de 1,0 à 1,04 par scène)", false),
  dep("Bande-son générée en code, synchronisée à 120 BPM", true),
];
const SHOWREEL = {
  category: "showreel" as const,
  description: "Showreel de 15 s : chaque plan naît du précédent (formes, texte et couleurs se transforment au lieu de couper ou de fondre) ; typographie cinétique, morphing, moment 2D → 3D, moment données ou interface, titre final ; la dernière image rejoint la première (boucle).",
  uses: ["Bande démo d'agence", "Ouverture d'identité"],
  constraints: ["Une seule police (Geist, Inter ou une display Google Fonts)", "Trois couleurs au plus + noir et blanc", "Interdits : particules, lueurs, lens flares, secousses, séparation RVB, fondus enchaînés, dégradés génériques, rebonds, pauses > 0,5 s"],
  timing: { totalSec: 15, outline: ["120 BPM, un événement par temps", "1re mesure : accroche", "Une technique par mesure", "Dernière mesure pleine : moment le plus fort", "Dernière demi-mesure : titre final, boucle"] },
  motion: ["Ressorts et courbes exponentielles en fonction du temps", "Flou qui suit vitesse et direction"],
  audio: ["Bande-son générée : grosse caisse à chaque temps, montée vers la dernière mesure, impact à chaque changement de scène"],
  formats: ["16:9 (1920×1080), 60 i/s"],
  variables: ["concept (une ligne)", "police", "palette (3 couleurs)", "titre final"],
  dependencies: SHOWREEL_DEPS,
  support: "partiel" as const,
  presetId: null,
};

export const MOTION_REFERENCES: MotionReference[] = [
  { id: "pm-01-showreel-15s", number: 1, name: "Showreel créatif de 15 s en boucle", documentTitle: "prompt numero 1 syle creatif animation mili metre ultra synchronniser", ...SHOWREEL, source: src(1, "a065ab2e9a93d09645043ac4d9dc6c9240cc4a088e3b729976f6754fc9f04390"), sameBodyAs: null, basis: BASIS },
  {
    id: "pm-02-galerie-3d", number: 2, name: "Galerie 3D de cartes vidéo (three.js)", documentTitle: "prompt 2 animation 3D continue", category: "survol-3d",
    description: "La galerie Prompt Motion réimaginée en espace 3D de cartes vidéo sur des murs courbes ; caméra de cinéma (travelling, grue, orbite, mise au point) jusqu'au plan signature où les couloirs forment les lettres PROMPT MOTION vus d'en haut.",
    uses: ["Présentation d'une galerie ou d'un catalogue"], constraints: ["Une page HTML, three.js depuis un CDN", "Matériaux physiques, ombres douces, tone mapping ACES", "60 i/s sur portable", "Contenu propre à Prompt Motion : à remplacer par celui du client"],
    timing: { totalSec: 20, outline: ["6 plans d'environ 3 s", "Macro puis mise au point", "Recul sur le mur de cartes", "Grue au-dessus des couloirs", "Une carte se décroche, le prompt s'envole en texte 3D", "Plan signature", "Logotype et adresse"] },
    motion: ["Mouvements de caméra nommés, entrées/sorties adoucies", "Réactions physiques (ressorts) entre objets"], audio: ["Non précisé"],
    formats: ["16:9 (1920×1080)"], variables: ["affiches des cartes", "mot du plan signature", "couleur d'accent"],
    dependencies: [dep("Rendu 3D WebGL (three.js)", false), dep("Profondeur de champ, ombres, matériaux physiques", false), dep("Texte 3D", false)],
    support: "experimental", presetId: null, source: src(2, "c5a1af1c82de53c55408eade05f1690fa4b7ccdd09fabdb26ce62629430f8794"), sameBodyAs: null, basis: BASIS,
  },
  {
    id: "pm-03-sting-produit-12s", number: 3, name: "Sting produit carré de 12 s (style keynote)", documentTitle: "prompt 3 direction creative ecran animer", category: "sting-produit",
    description: "Sting produit 1080×1080, 12 s, timing à l'image près : en-tête qui sort d'une brume bleue, curseur qui clique, icône d'app avec carrés en orbite, barre de menus, boîte de saisie en verre dépoli où le prompt s'écrit, page de réponse, cartes empilées, disque logo, carte de fin noire.",
    uses: ["Lancement d'application", "Annonce produit courte"], constraints: ["8 séquences aux images exactes (f0–f359)", "Coupes sèches à f72, f101, f159", "Aucun violet, magenta ni orange", "Une seule image figée (S7)"],
    timing: { totalSec: 12, outline: ["S1 en-tête + fenêtre + clic", "S2 icône + orbite", "S3 barre de menus + saisie", "S4 page de réponse", "S5 carte", "S6 deux cartes", "S7 disque logo", "S8 carte de fin"] },
    motion: ["Entrées déjà en mouvement (ease-out exponentiel)", "Flou directionnel", "Verre dépoli"], audio: ["Musique 124 BPM, effets synthétisés aux instants donnés, −14 LUFS, crête −1 dBTP"],
    formats: ["1:1 (1080×1080), 29,97 / 59,94 i/s"], variables: ["nom du produit", "logo", "couleurs de marque", "phrase tapée", "page réponse", "deux noms de fonctions", "musique"],
    dependencies: [dep("Curseur macOS animé", false), dep("Verre dépoli et flous directionnels SVG", false), dep("Synchronisation à l'image près sur une musique", false), dep("Normalisation audio −14 LUFS", true)],
    support: "reference-seule", presetId: null, source: src(3, "3b7122112e3741a89bc907ebbfec61bfabbf4106785c44c67d35288e8f0247e7"), sameBodyAs: null, basis: BASIS,
  },
  { id: "pm-04-showreel-telecom", number: 4, name: "Showreel de 15 s — titre « télécom et réseaux »", documentTitle: "prompt 03  direction creative application avec des fonctionalite ou stysteme informatique plus pour les entreprise dans la telecom et les reseaux", ...SHOWREEL, source: src(4, "1f890077cf951acfb21c0c0a85fac78604155e2184f637874fe843fe0eb71406"), sameBodyAs: "pm-01-showreel-15s", basis: `${BASIS} Corps identique au prompt 1 : seul le titre du document diffère (intention : entreprises télécom et réseaux).` },
  {
    id: "pm-05-film-produit-20s", number: 5, name: "Film produit de 20 s à objet conducteur (AgentHud)", documentTitle: "prompt high tech realiste aussi pour les entreprise avec banque et micro finance ou encore technology", category: "film-produit",
    description: "Film de 20 s construit depuis le code et l'interface réels du produit : un objet conducteur tiré du produit (curseur, bouton, marque du logo, donnée) se transforme dans chaque scène et devient le logo de la carte de fin.",
    uses: ["Film produit SaaS, banque, microfinance, technologie (intention du titre)"], constraints: ["Ne jamais inventer de fonctionnalité", "Une police, un accent réservé à l'objet conducteur", "Mêmes interdits que le showreel"],
    timing: { totalSec: 20, outline: ["Accroche : le problème en 3 à 5 mots", "3 ou 4 moments du produit", "Moment fort sur le temps fort, objet → logo, carte de fin"] },
    motion: ["Ressorts à faible dépassement", "Rien n'apparaît de rien", "Caméra jamais immobile"], audio: ["Bande-son générée, 120 BPM"],
    formats: ["16:9 (1920×1080), 60 i/s"], variables: ["captures de l'interface (3 à 6)", "logo", "couleurs et police", "musique"],
    dependencies: [...THROUGH_LINE_DEPS, dep("Lecture du code source du produit", false)],
    support: "reference-seule", presetId: null, source: src(5, "ede0b02579a70d412a8dda74a7a37aa69dfeb159680a9afda6299a24dab76308"), sameBodyAs: null, basis: BASIS,
  },
  {
    id: "pm-06-intro-site-15s", number: 6, name: "Intro de site de 15 s à objet conducteur", documentTitle: "prompt 05", category: "film-produit",
    description: "Intro de 15 s pour un site (URL fournie), avec ses vrais éléments (logo, captures, textes) ; même principe d'objet conducteur ; musique composée et coupes synchronisées.",
    uses: ["Présentation de site ou de service en ligne"], constraints: ["Éléments réels du site uniquement, jamais de chiffre inventé"],
    timing: { totalSec: 15, outline: ["Accroche", "3 ou 4 moments", "Objet → logo, carte de fin"] },
    motion: ["Comme la référence 5"], audio: ["Musique composée, coupes synchronisées"],
    formats: ["16:9 (1920×1080), 60 i/s"], variables: ["URL", "captures", "logo", "couleurs et police", "musique"],
    dependencies: [...THROUGH_LINE_DEPS, dep("Capture automatique du site", false)],
    support: "reference-seule", presetId: null, source: src(6, "fc46593eccffa08ee28daabf99ba91c0bde35fd685b77330a11b6fc455252fc4"), sameBodyAs: null, basis: BASIS,
  },
  { id: "pm-07-showreel-sans-titre", number: 7, name: "Showreel de 15 s — exemplaire sans titre", documentTitle: "prompt 07", ...SHOWREEL, source: src(7, "86a5fc4e743e5acce822d77988ffb819a28cc3f1fd46869d3326d5145ef51dc8"), sameBodyAs: "pm-01-showreel-15s", basis: `${BASIS} Corps identique au prompt 1.` },
  {
    id: "pm-08-showreel-produit-recherche", number: 8, name: "Showreel produit de 15 s après recherche (quickdesign)", documentTitle: "prompt 08 presentation d'un produit", category: "film-produit",
    description: "Showreel de 15 s d'un produit (quickdesign) après recherche sur ce qu'il fait, pour qui, son interface et sa marque ; objet conducteur ; jamais d'écran, de fonction ni de chiffre inventé.",
    uses: ["Présentation d'un produit"], constraints: ["Recherche factuelle préalable", "Interface réelle"],
    timing: { totalSec: 15, outline: ["Accroche", "3 ou 4 moments", "Objet → logo, carte de fin"] },
    motion: ["Comme la référence 5"], audio: ["Bande-son générée, 120 BPM"],
    formats: ["16:9 (1920×1080), 60 i/s"], variables: ["produit", "captures", "logo", "couleurs et police", "musique"],
    dependencies: [...THROUGH_LINE_DEPS, dep("Recherche web sur le produit", false)],
    support: "reference-seule", presetId: null, source: src(8, "e8c96bf8b09ec4c175b21ce9a239432de34250342526ccb779b858b72401b981"), sameBodyAs: null, basis: BASIS,
  },
  {
    id: "pm-09-survol-3d-landing", number: 9, name: "Survol 3D d'une landing page en défilement continu", documentTitle: "prompt 09 scroll infinie", category: "survol-3d",
    description: "Survol 3D de 14,5 s d'une landing page posée à plat : un seul mouvement de caméra (glisse à vitesse constante, montée à la verticale, plongée), éléments qui se soulèvent vers l'objectif, profondeur de champ très courte, carte titre finale.",
    uses: ["Présentation d'un site ou d'une page d'atterrissage"], constraints: ["Aucune coupe", "Capture réelle de la page (Playwright)", "Rendu GPU WebGL2"],
    timing: { totalSec: 14.5, outline: ["Vol 0–8,2 s", "Montée 7,75–9,25 s", "Vue zénithale 9,25–9,47 s", "Plongée 9,47–9,97 s", "Carte titre 9,97–14,5 s"] },
    motion: ["Courbe de vitesse unique intégrée", "Profondeur de champ par pixel", "Éléments soulevés avec ombre portée"], audio: ["Impact à 9,97 s, souffles à 8,66 et 9,80 s"],
    formats: ["1440×1152, 60 i/s"], variables: ["lien de la page", "nom et logo", "phrase de fin en deux parties", "musique (facultative)"],
    dependencies: [dep("Rendu WebGL2 sur GPU", false), dep("Capture et découpage de la page en calques", false), dep("Profondeur de champ par pixel", false), dep("Carte titre finale", true)],
    support: "experimental", presetId: null, source: src(9, "1071a3085e0248502763530f20fe5c41e91c2dd01e49190e374b2d8c10ebc3a0"), sameBodyAs: null, basis: BASIS,
  },
  {
    id: "pm-10-showreel-fal", number: 10, name: "Showreel de 15 s pour @fal (génération d'images par API)", documentTitle: "prompt 09 presentation de voiture", category: "film-produit",
    description: "Showreel de 15 s pour @fal après recherche ; objet conducteur ; images générées avec l'API fal. Le titre du document parle de présentation de voiture, mais le texte décrit un showreel @fal.",
    uses: ["Présentation d'un produit (intention du titre : voiture)"], constraints: ["Service externe payant (API fal) : aucune intégration sans accord", "Recherche factuelle préalable"],
    timing: { totalSec: 15, outline: ["Accroche", "3 ou 4 moments", "Objet → logo, carte de fin"] },
    motion: ["Comme la référence 5"], audio: ["Bande-son générée, 120 BPM"],
    formats: ["16:9 (1920×1080), 60 i/s"], variables: ["produit", "captures", "logo", "couleurs et police", "musique"],
    dependencies: [...THROUGH_LINE_DEPS, dep("Génération d'images par API externe (fal)", false)],
    support: "reference-seule", presetId: null, source: src(10, "768faea17d2d4b92b442377975f20d6a74b33a0fc048706e462174974f1597f5"), sameBodyAs: null, basis: BASIS,
  },
];
