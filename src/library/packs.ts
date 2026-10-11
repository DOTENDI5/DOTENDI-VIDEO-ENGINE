import { mobileLegibility } from "./font-parse.ts";
import type { AssetEntry, ThemePack } from "./types.ts";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

type Theme = { id: string; name: string; description: string; words: string[]; searchKeywords: string[] };

/** Thèmes musicaux : mots attendus dans l'ambiance, l'émotion, les tags ou mots-clés SAISIS. */
export const MUSIC_THEMES: Theme[] = [
  { id: "musique-motivation", name: "Motivation et réussite", description: "Montées positives, énergie qui pousse à l'action.", words: ["motivation", "motivant", "reussite", "success", "inspirant", "inspiring", "uplifting", "victoire", "positif"], searchKeywords: ["uplifting motivational", "inspiring corporate", "success background music"] },
  { id: "musique-emotion", name: "Émotion et tristesse", description: "Piano, cordes, ambiance intime.", words: ["emotion", "emotionnel", "triste", "tristesse", "sad", "melancolie", "melancholic", "piano", "touchant"], searchKeywords: ["sad piano", "emotional cinematic", "melancholic strings"] },
  { id: "musique-documentaire", name: "Documentaire et réflexion", description: "Nappes calmes, réflexion, narration.", words: ["documentaire", "documentary", "reflexion", "calme", "ambient", "narration", "pensif"], searchKeywords: ["documentary ambient", "reflective background", "calm narration music"] },
  { id: "musique-corporate", name: "Sobre, neutre et corporate", description: "Discrète, professionnelle, sans aspérité.", words: ["corporate", "sobre", "neutre", "neutral", "business", "professionnel", "clean", "minimal"], searchKeywords: ["corporate minimal", "business background", "neutral presentation music"] },
  { id: "musique-suspense", name: "Suspense et tension", description: "Pulsations, tension, attente.", words: ["suspense", "tension", "tense", "thriller", "mystere", "mystery", "dark", "sombre"], searchKeywords: ["suspense tension", "dark cinematic pulse", "mystery background"] },
  { id: "musique-energie", name: "Énergique et dynamique", description: "Rythme marqué pour formats courts.", words: ["energique", "energetic", "dynamique", "dynamic", "upbeat", "rapide", "hype", "sport"], searchKeywords: ["upbeat energetic", "dynamic short video", "hype beat"] },
];

export const BROLL_THEMES: Theme[] = [
  { id: "broll-motivation", name: "Motivation, discipline et réussite", description: "Effort, entraînement, réussite.", words: ["motivation", "discipline", "reussite", "success", "sport", "effort", "victoire", "objectif"], searchKeywords: ["running sunrise", "gym training", "mountain summit success"] },
  { id: "broll-introspection", name: "Tristesse, solitude et introspection", description: "Personnes seules, pluie, regard pensif.", words: ["triste", "tristesse", "solitude", "seul", "introspection", "pluie", "rain", "pensif", "melancolie"], searchKeywords: ["person alone window rain", "lonely street night", "pensive portrait"] },
  { id: "broll-business", name: "Business, travail et entrepreneuriat", description: "Bureau, réunion, ordinateur, poignée de main.", words: ["business", "travail", "bureau", "office", "entreprise", "entrepreneur", "reunion", "meeting", "client", "vente"], searchKeywords: ["office meeting", "entrepreneur laptop", "handshake business"] },
  { id: "broll-documentaire", name: "Documentaire et analyse", description: "Plans d'illustration, archives, données.", words: ["documentaire", "analyse", "donnees", "data", "archive", "carte", "map", "statistique"], searchKeywords: ["data analysis screen", "archive footage", "map close up"] },
  { id: "broll-corporate", name: "Ambiance sobre et corporate", description: "Plans neutres, architecture, détails.", words: ["corporate", "sobre", "neutre", "architecture", "detail", "minimal"], searchKeywords: ["modern office architecture", "minimal desk detail", "corporate lobby"] },
  { id: "broll-tech", name: "Technologie et innovation", description: "Écrans, code, objets connectés.", words: ["technologie", "tech", "innovation", "code", "ordinateur", "computer", "smartphone", "telephone", "digital", "numerique", "ia"], searchKeywords: ["coding screen close up", "smartphone hand", "technology innovation"] },
  { id: "broll-quotidien", name: "Vie quotidienne et contexte urbain", description: "Rue, transport, marché, foule.", words: ["quotidien", "ville", "city", "urbain", "rue", "street", "marche", "market", "foule", "transport"], searchKeywords: ["city street people", "market africa", "urban traffic"] },
];

const userWords = (a: AssetEntry) => [...a.mood, ...a.emotion, ...a.keywords, ...a.useCases, ...a.verifiedSubjects, ...a.tags.filter((t) => t.source === "utilisateur").map((t) => t.value)].map(norm);
const nameWords = (a: AssetEntry) => a.tags.filter((t) => t.source === "nom-de-fichier").map((t) => norm(t.value));

/**
 * Packs construits uniquement à partir des fichiers présents. Une ressource entre dans un pack si
 * ses métadonnées SAISIES contiennent un mot du thème ; un mot trouvé seulement dans le nom de fichier
 * l'ajoute avec la mention « hypothèse : à vérifier ». Aucun fichier n'est inventé pour remplir un pack.
 */
const buildThemePacks = (assets: AssetEntry[], themes: Theme[], kind: "music" | "broll"): ThemePack[] =>
  themes.map((t) => {
    const reasons: Record<string, string> = {};
    for (const a of assets) {
      const fromUser = userWords(a).filter((w) => t.words.includes(w));
      const fromName = nameWords(a).filter((w) => t.words.includes(w));
      if (fromUser.length) reasons[a.id] = `métadonnées : ${[...new Set(fromUser)].join(", ")}`;
      else if (fromName.length) reasons[a.id] = `hypothèse : « ${[...new Set(fromName)].join(", ")} » dans le nom du fichier (à vérifier)`;
    }
    const ids = Object.keys(reasons);
    return { id: t.id, kind, name: t.name, description: t.description, assetIds: ids, reasons, searchKeywords: t.searchKeywords, coverage: ids.length === 0 ? "vide" : ids.length < 3 ? "faible" : "correct" };
  });

export const musicPacks = (catalog: AssetEntry[]) => buildThemePacks(catalog.filter((a) => a.type === "music"), MUSIC_THEMES, "music");
export const brollPacks = (catalog: AssetEntry[]) => buildThemePacks(catalog.filter((a) => a.type === "broll"), BROLL_THEMES, "broll");

/** Packs typographiques, à partir des mesures réelles des polices disponibles. */
export const fontPacks = (catalog: AssetEntry[]): ThemePack[] => {
  const fonts = catalog.filter((a) => a.type === "font" && a.font && a.font.missingFrenchChars.length === 0);
  const rules: { id: string; name: string; description: string; test: (a: AssetEntry) => string | null; searchKeywords: string[] }[] = [
    {
      id: "polices-sous-titres",
      name: "Sous-titres dynamiques très lisibles",
      description: "Graisse forte et grande hauteur d'x pour la lecture sur téléphone.",
      test: (a) => {
        const l = mobileLegibility(a.font!);
        return l.score >= 65 && (a.font!.weight ?? 0) >= 600 ? `lisibilité mobile ${l.score}/100, graisse ${a.font!.weight}` : null;
      },
      searchKeywords: ["Montserrat ExtraBold", "Poppins Bold", "Inter Black"],
    },
    {
      id: "polices-mots-cles",
      name: "Mots-clés percutants",
      description: "Très épaisses ou très hautes, pour un mot isolé.",
      test: (a) => ((a.font!.weight ?? 0) >= 800 ? `graisse ${a.font!.weight}` : (a.font!.xHeightRatio ?? 0) >= 0.6 ? `hauteur d'x très grande (${a.font!.xHeightRatio})` : null),
      searchKeywords: ["Anton", "Bebas Neue", "Archivo Black"],
    },
    {
      id: "polices-documentaire",
      name: "Style documentaire",
      description: "Avec empattements, ton posé.",
      test: (a) => (a.font!.serif === true && (a.font!.weight ?? 400) <= 600 ? "police à empattements (PANOSE)" : null),
      searchKeywords: ["Lora", "Merriweather", "Source Serif"],
    },
    {
      id: "polices-corporate",
      name: "Style corporate",
      description: "Sans empattements, graisse moyenne, neutre.",
      // Hauteur d'x < 0,6 : exclut les polices d'affichage (ex. Impact, 0,648) qui déclarent pourtant 400.
      test: (a) =>
        a.font!.serif === false && (a.font!.weight ?? 0) >= 400 && (a.font!.weight ?? 0) <= 600 && (a.font!.xHeightRatio ?? 0) < 0.6
          ? `sans empattements, graisse ${a.font!.weight}, hauteur d'x ${a.font!.xHeightRatio}`
          : null,
      searchKeywords: ["Inter", "IBM Plex Sans", "Source Sans 3"],
    },
    {
      id: "polices-emotion",
      name: "Style émotionnel",
      description: "Empattements ou italique, plus de douceur.",
      test: (a) => (a.font!.serif === true || a.font!.italic ? (a.font!.italic ? "italique" : "police à empattements (PANOSE)") : null),
      searchKeywords: ["Playfair Display", "Cormorant Garamond", "DM Serif Display"],
    },
    {
      id: "polices-titres-chiffres",
      name: "Titres et chiffres",
      description: "Graisse forte pour les titres, compteurs et montants.",
      test: (a) => ((a.font!.weight ?? 0) >= 700 || (a.font!.xHeightRatio ?? 0) >= 0.6 ? `graisse ${a.font!.weight}, hauteur d'x ${a.font!.xHeightRatio}` : null),
      searchKeywords: ["Oswald", "Barlow Condensed", "Roboto Condensed Bold"],
    },
  ];
  return rules.map((r) => {
    const reasons: Record<string, string> = {};
    for (const a of fonts) {
      const why = r.test(a);
      if (why) reasons[a.id] = why;
    }
    const ids = Object.keys(reasons);
    return { id: r.id, kind: "font" as const, name: r.name, description: r.description, assetIds: ids, reasons, searchKeywords: r.searchKeywords, coverage: ids.length === 0 ? "vide" : ids.length < 2 ? "faible" : "correct" };
  });
};
