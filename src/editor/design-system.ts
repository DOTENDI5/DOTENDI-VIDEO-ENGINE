// Système de design DOTENDI : registre unique des palettes, dégradés, grilles et polices des
// CRÉATIONS VIDÉO (sous-titres et scènes graphiques). Le thème de l'interface (bleu nuit et jaune)
// n'en dépend pas. Module pur : aperçu et export lisent les mêmes valeurs.
//
// Les rôles des couleurs (texte, mot important, contour, fond…) ne sont PAS déduits de l'ordre
// des couleurs fournies : ils sont choisis par calcul de contraste, et une couleur ajoutée pour
// atteindre la lisibilité est signalée comme « dérivée ».
import { contrastRatio, hsl, luminance, mixHex } from "./color.ts";
import type { CaptionSettings, FormatId, ScenePalette } from "./types.ts";

export type NamedColor = { name: string; hex: string };

// ---------- Palettes de sous-titres ----------
export type CaptionRoles = {
  /** Texte courant des sous-titres. */
  text: string;
  /** Mots importants (mots-clés, chiffres). */
  keyword: string;
  /** Mot en cours de lecture (karaoké, bandeau). */
  highlight: string;
  /** Contour et ombre : garantit la lisibilité sur n'importe quelle image. */
  stroke: string;
  /** Fond des styles à bandeau. */
  box: string;
};
export type CaptionPalette = {
  id: string;
  name: string;
  colors: NamedColor[];
  roles: CaptionRoles;
  /** Rôles dont la couleur ne fait pas partie de la palette fournie (ajoutée pour la lisibilité). */
  derived: (keyof CaptionRoles)[];
  notes: string[];
};

const INK = "#111111";
const WHITE = "#FFFFFF";
const ratio = (a: string, b: string) => contrastRatio(a, b) ?? 1;
/** Couleur vive (accent) plutôt que neutre ou pastel très clair. */
const isVivid = (hex: string) => {
  const h = hsl(hex);
  return !!h && h.s > 0.45 && h.l < 0.8;
};

/**
 * Rôles d'une palette de sous-titres posés SUR LA VIDÉO (fond inconnu) : texte clair, contour
 * sombre (≥ 4,5:1 avec le texte), mot important distinct (≥ 3:1 avec le contour).
 */
export const solveCaptionRoles = (colors: string[]): { roles: CaptionRoles; derived: (keyof CaptionRoles)[]; notes: string[] } => {
  const derived: (keyof CaptionRoles)[] = [];
  const notes: string[] = [];
  const byLum = [...colors].sort((a, b) => (luminance(b) ?? 0) - (luminance(a) ?? 0));
  const lightest = byLum[0];
  const darkest = byLum.at(-1)!;
  // Texte : la couleur claire si c'est un neutre ; une couleur vive sert plutôt d'accent.
  let text = lightest;
  if (isVivid(lightest) || (luminance(lightest) ?? 0) < 0.45) {
    text = WHITE;
    derived.push("text");
  }
  // Contour : la couleur la plus sombre si elle contraste assez avec le texte, sinon une encre neutre.
  let stroke = darkest;
  if (ratio(text, stroke) < 4.5) {
    stroke = INK;
    derived.push("stroke");
    notes.push(`contour neutre ${INK} : ${darkest} ne contraste pas assez avec le texte (${ratio(text, darkest).toFixed(1)}:1)`);
  }
  // Mot important : une couleur fournie, distincte du texte et lisible sur le contour.
  const candidates = colors.filter((c) => c.toUpperCase() !== text.toUpperCase() && c.toUpperCase() !== stroke.toUpperCase() && ratio(c, stroke) >= 3 && ratio(c, text) >= 1.15);
  let keyword = candidates.sort((a, b) => Number(isVivid(b)) - Number(isVivid(a)) || ratio(b, stroke) - ratio(a, stroke))[0];
  if (!keyword && ratio(WHITE, text) >= 1.3 && ratio(WHITE, stroke) >= 3) keyword = WHITE;
  if (!keyword) {
    // Teinte éclaircie de la couleur sombre : reste dans l'univers de la palette.
    // La plus claire des teintes qui reste distincte du texte et bien lisible sur le contour.
    for (let k = 0.9; k >= 0.3 && !keyword; k -= 0.05) {
      const c = mixHex(darkest, WHITE, k);
      if (ratio(c, stroke) >= 4.5 && ratio(c, text) >= 1.5) keyword = c;
    }
    keyword ??= text;
  }
  if (!colors.some((c) => c.toUpperCase() === keyword.toUpperCase())) derived.push("keyword");
  if (ratio(keyword, text) < 1.3) notes.push("mot important peu distinct du texte par la couleur seule : la mise en gras ou en majuscules aide");
  return { roles: { text, keyword, highlight: keyword, stroke, box: stroke }, derived: [...derived, ...(derived.includes("keyword") ? (["highlight"] as const) : []), ...(derived.includes("stroke") ? (["box"] as const) : [])], notes };
};

const cap = (id: string, name: string, colors: NamedColor[], extraNotes: string[] = []): CaptionPalette => {
  const r = solveCaptionRoles(colors.map((c) => c.hex));
  return { id, name, colors, ...r, notes: [...r.notes, ...extraNotes] };
};

/** 8 palettes duo + 6 combinaisons de couleurs web (noms CSS). */
export const CAPTION_PALETTES: CaptionPalette[] = [
  cap("milk-plum", "Milk & Plum", [{ name: "Milk", hex: "#FFF3E6" }, { name: "Plum", hex: "#381932" }]),
  cap("golden-red", "Golden Yellow & Bright Red", [{ name: "Golden Yellow", hex: "#FDD20E" }, { name: "Bright Red", hex: "#C72D1B" }]),
  cap("ghost-persian", "Ghost & Persian", [{ name: "Ghost", hex: "#F7F7FF" }, { name: "Persian", hex: "#27187E" }]),
  cap("night-kiwi", "Night & Kiwi", [{ name: "Night", hex: "#222222" }, { name: "Kiwi", hex: "#89E900" }]),
  cap("warmgray-darkred", "Light Warm Gray & Rich Dark Red", [{ name: "Light Warm Gray", hex: "#FCF6F5" }, { name: "Rich Dark Red", hex: "#990011" }]),
  cap("lime-purple", "Lime Yellow & Dark Purple", [{ name: "Lime Yellow", hex: "#FFD662" }, { name: "Dark Purple", hex: "#422057" }]),
  cap("sand-cyprus", "Sand & Cyprus", [{ name: "Sand", hex: "#F0EDE5" }, { name: "Cyprus", hex: "#004643" }]),
  cap("beige-royal", "Muted Yellow Beige & Royal Blue", [{ name: "Muted Yellow Beige", hex: "#FFD662" }, { name: "Royal Blue", hex: "#00539C" }], ["même code jaune (#FFD662) que « Lime Yellow » : seule la couleur associée change"]),
  cap("orangered-peach", "Orange Red & Peach Puff", [{ name: "Orange Red", hex: "#FF4500" }, { name: "Peach Puff", hex: "#FFDAB9" }]),
  cap("blue-aqua", "Blue & Aqua", [{ name: "Blue", hex: "#0000FF" }, { name: "Aqua", hex: "#00FFFF" }]),
  cap("white-mistyrose", "White & Misty Rose", [{ name: "White", hex: "#FFFFFF" }, { name: "Misty Rose", hex: "#FFE4E1" }]),
  cap("powder-rebecca", "Powder Blue & Rebecca Purple", [{ name: "Powder Blue", hex: "#B0E0E6" }, { name: "Rebecca Purple", hex: "#663399" }]),
  cap("silver-maroon", "Silver & Maroon", [{ name: "Silver", hex: "#C0C0C0" }, { name: "Maroon", hex: "#800000" }]),
  cap("black-gainsboro", "Black & Gainsboro", [{ name: "Black", hex: "#000000" }, { name: "Gainsboro", hex: "#DCDCDC" }]),
];

// ---------- Palettes graphiques (scènes) ----------
export type GraphicPalette = { id: string; name: string; colors: NamedColor[]; palette: ScenePalette; notes: string[] };

/**
 * Rôles d'une palette graphique : le fond est la couleur qui offre le meilleur contraste avec
 * une autre (le texte) ; à égalité, celle qui laisse un accent lisible (≥ 3:1). Une couleur trop
 * proche du fond ne sert qu'aux formes décoratives, jamais au texte.
 */
export const solveGraphicRoles = (colors: string[]): { palette: ScenePalette; notes: string[] } => {
  let best: { bg: string; text: string; accent: string; score: number } | null = null;
  for (const bg of colors) {
    const others = colors.filter((c) => c !== bg);
    const text = [...others].sort((a, b) => ratio(b, bg) - ratio(a, bg))[0];
    const accent = others.find((c) => c !== text) ?? text;
    const score = ratio(text, bg) * 10 + (ratio(accent, bg) >= 3 ? 5 : 0);
    if (!best || score > best.score) best = { bg, text, accent, score };
  }
  const b = best!;
  const notes: string[] = [];
  let accent = b.accent;
  if (ratio(accent, b.bg) < 3) {
    notes.push(`${b.accent} trop proche du fond ${b.bg} (${ratio(b.accent, b.bg).toFixed(1)}:1) : réservée aux formes, l'accent reprend ${b.text}`);
    accent = b.text;
  }
  if (ratio(b.text, b.bg) < 4.5) notes.push(`contraste texte/fond insuffisant (${ratio(b.text, b.bg).toFixed(1)}:1) : à réserver aux grands titres`);
  return { palette: { background: b.bg, text: b.text, accent, secondary: b.accent }, notes };
};

const gp = (id: string, name: string, colors: NamedColor[], extraNotes: string[] = []): GraphicPalette => {
  const r = solveGraphicRoles(colors.map((c) => c.hex));
  return { id, name, colors, palette: r.palette, notes: [...extraNotes, ...r.notes] };
};

export const GRAPHIC_PALETTES: GraphicPalette[] = [
  gp("graphique-01", "Graphique 01 — Ocean, Ice, Orange", [{ name: "Dark Ocean Blue", hex: "#002B4C" }, { name: "Ice Effect", hex: "#C0EBFF" }, { name: "Summer Orange", hex: "#F59E71" }]),
  gp("graphique-02", "Graphique 02 — Orange Grove, White, Maroon", [{ name: "Orange Grove", hex: "#E88C2B" }, { name: "Calming White", hex: "#FEFBF3" }, { name: "Dark Maroon", hex: "#4E0401" }]),
  gp("graphique-03", "Graphique 03 — Fluorescent, Thin Air, Charcoal", [{ name: "Fluorescent Blue", hex: "#50E8F4" }, { name: "Thin Air", hex: "#C7F8FE" }, { name: "Blue Charcoal", hex: "#001619" }]),
  gp("graphique-04", "Graphique 04 — Romantic Orange, Peach, Chocolate", [{ name: "Romantic Orange", hex: "#FAAA48" }, { name: "Peach Glow", hex: "#FFDDAC" }, { name: "Chocolate Melange", hex: "#2F0F03" }]),
  gp("graphique-05", "Graphique 05 — Midnight, Turquoise, Pastel Orange", [{ name: "Midnight Edition", hex: "#071317" }, { name: "Traditional Turquoise", hex: "#02A0A0" }, { name: "Pastel Orange", hex: "#FFBD65" }]),
  gp("graphique-06", "Graphique 06 — « Flamboyant Red », Aquatic Frost, Liberty Blue", [{ name: "Flamboyant Red", hex: "#36D2FF" }, { name: "Aquatic Frost", hex: "#58D4F9" }, { name: "Liberty Blue", hex: "#0C1433" }], [
    "Incohérence signalée : le nom « Flamboyant Red » est associé au code #36D2FF, qui est un bleu cyan. Le code fourni est conservé tel quel ; il est presque identique à Aquatic Frost (#58D4F9).",
  ]),
  gp("graphique-07", "Graphique 07 — Black Cherry, Carousel Pink, Perfect Rose", [{ name: "Black Cherry", hex: "#2A0C1B" }, { name: "Carousel Pink", hex: "#FFE0EB" }, { name: "Perfect Rose", hex: "#BE2C55" }]),
  gp("graphique-08", "Graphique 08 — Forest, Yippie Yellow, Orange Popsicle", [{ name: "Pitch Black Forest", hex: "#012F25" }, { name: "Yippie Ya Yellow", hex: "#FAF2A0" }, { name: "Orange Popsicle", hex: "#FC7D14" }]),
];

/**
 * Palettes thématiques DR STUDIO : rôles posés à la main autour de l'identité bleu nuit / jaune, puis
 * vérifiés par les tests (texte ≥ 7:1, accent ≥ 4,5:1, secondaire décoratif ≥ 2:1 sur le fond ; aucune teinte rose).
 */
export type ThematicPalette = { id: string; name: string; theme: string; usage: string; palette: ScenePalette };
export const THEMATIC_PALETTES: ThematicPalette[] = [
  { id: "dr-identite", name: "DR STUDIO — Marine et jaune", theme: "Identité", usage: "Signature de marque, intros, appels à l'action", palette: { background: "#0A1F44", text: "#FFFFFF", accent: "#FFD23F", secondary: "#9AA3B2" } },
  { id: "dr-editorial", name: "Éditorial — Crème, marine, or", theme: "Éditorial", usage: "Citations, chapitres, articles", palette: { background: "#F6F3EC", text: "#0A1F44", accent: "#8A6100", secondary: "#C9A227" } },
  { id: "dr-corporate", name: "Corporate — Blanc, marine, cobalt", theme: "Corporate", usage: "Présentations d'entreprise, organigrammes", palette: { background: "#FFFFFF", text: "#0A1F44", accent: "#1D4ED8", secondary: "#C9A227" } },
  { id: "dr-luxe", name: "Luxe — Encre, ivoire, or", theme: "Luxe", usage: "Marques premium, lancements", palette: { background: "#0B0F17", text: "#F5EFE0", accent: "#D4AF37", secondary: "#6B7A99" } },
  { id: "dr-documentaire", name: "Documentaire — Ardoise, lin, ocre", theme: "Documentaire", usage: "Contexte, dates, lieux, témoignages", palette: { background: "#1E2328", text: "#EDE6D6", accent: "#E0B04B", secondary: "#7D8A80" } },
  { id: "dr-finance", name: "Finance — Marine, vert, jaune", theme: "Finance", usage: "Chiffres, hausses, comparaisons", palette: { background: "#0A1F44", text: "#FFFFFF", accent: "#4ADE80", secondary: "#FFD23F" } },
  { id: "dr-technologie", name: "Technologie — Nuit, cyan, jaune", theme: "Technologie", usage: "Logiciels, interfaces, processus", palette: { background: "#061229", text: "#E6F1FF", accent: "#38BDF8", secondary: "#FFD23F" } },
  { id: "dr-narration", name: "Narration — Nuit, sable, ambre", theme: "Narration", usage: "Histoires, transitions, moments forts", palette: { background: "#10172A", text: "#F8F4EA", accent: "#F59E0B", secondary: "#64748B" } },
];

// ---------- Dégradés (fonds de scène) ----------
export type GradientPreset = { id: string; name: string; stops: string[]; kind: "lineaire" | "radial"; angleDeg: number };
export const GRADIENTS: GradientPreset[] = [
  { id: "ocean-rose", name: "Ocean Rose", stops: ["#AA4B6B", "#3B8D99"], kind: "lineaire", angleDeg: 160 },
  { id: "cyber-bloom", name: "Cyber Bloom", stops: ["#FF0099", "#493240"], kind: "lineaire", angleDeg: 160 },
  { id: "neon-pulse", name: "Neon Pulse", stops: ["#8A2387", "#E94057", "#F27121"], kind: "lineaire", angleDeg: 160 },
  { id: "mint-eclipse", name: "Mint Eclipse", stops: ["#1F4037", "#493240"], kind: "radial", angleDeg: 0 },
  { id: "sunrise-sorbet", name: "Sunrise Sorbet", stops: ["#C6FFDD", "#FBD786", "#F7797D"], kind: "lineaire", angleDeg: 170 },
  { id: "aurora-dust", name: "Aurora Dust", stops: ["#B993D6", "#8CA6DB"], kind: "lineaire", angleDeg: 150 },
  { id: "lime-crush", name: "Lime Crush", stops: ["#F9F586", "#A1FFCE"], kind: "lineaire", angleDeg: 150 },
  { id: "solar-pop", name: "Solar Pop", stops: ["#FF6A00", "#FFD500"], kind: "lineaire", angleDeg: 165 },
  { id: "berry-frost", name: "Berry Frost", stops: ["#B24592", "#F15F79"], kind: "radial", angleDeg: 0 },
];

/** CSS du dégradé (identique dans le lecteur et dans le Chrome de rendu Remotion). */
export const gradientCss = (g: GradientPreset) =>
  g.kind === "radial" ? `radial-gradient(circle at 50% 42%, ${g.stops.join(", ")})` : `linear-gradient(${g.angleDeg}deg, ${g.stops.join(", ")})`;

/**
 * Couleur de texte lisible sur TOUT le dégradé : on prend, parmi les candidates, celle dont le
 * pire contraste (sur l'ensemble des arrêts) est le meilleur.
 */
export const textOnGradient = (g: GradientPreset, candidates: string[] = [WHITE, INK]) => {
  const scored = candidates.map((c) => ({ c, min: Math.min(...g.stops.map((s) => ratio(c, s))) })).sort((a, b) => b.min - a.min);
  return { color: scored[0].c, minContrast: scored[0].min };
};

// ---------- Grilles de composition ----------
export type GridId = "baseline" | "hierarchique" | "radial" | "axial" | "modulaire" | "colonnes";
export const GRIDS: Record<GridId, { label: string; usage: string }> = {
  baseline: { label: "Ligne de base", usage: "Plusieurs lignes de texte : rythme vertical régulier." },
  hierarchique: { label: "Hiérarchique", usage: "Titre, chiffre ou concept qui doit capter l'attention immédiatement." },
  radial: { label: "Radiale", usage: "Un concept central et quelques informations autour." },
  axial: { label: "Axiale", usage: "Titres et révélations construits autour d'un axe." },
  modulaire: { label: "Modulaire", usage: "Étapes, listes courtes, chiffres et comparaisons." },
  colonnes: { label: "En colonnes", usage: "Image et texte, ou plusieurs informations côte à côte." },
};
export const GRID_IDS = Object.keys(GRIDS) as GridId[];

/**
 * Grille choisie automatiquement d'après le contenu, le nombre d'éléments, la durée et le format.
 * Une scène très courte reste hiérarchique : elle doit se lire d'un coup d'œil.
 */
export const pickGrid = (o: { layout: string; items: number; hasTitle: boolean; hasMedia: boolean; durationSec: number; landscape: boolean; preset: string | null; enter: string }): GridId => {
  if (o.durationSec < 1.6) return "hierarchique";
  if (o.layout === "etapes") {
    if (o.preset === "chronologie") return "baseline";
    if (o.hasTitle && o.items >= 3 && o.items <= 6 && o.durationSec >= 2.5) return "radial";
    return "modulaire";
  }
  if (o.layout === "carte" && o.hasMedia) return o.landscape ? "colonnes" : "hierarchique";
  if (o.layout === "phrase") return "baseline";
  if (o.layout === "motCle" && o.enter === "revelation") return "axial";
  return "hierarchique";
};

/**
 * Marges de sécurité (fractions de la largeur / hauteur) : zones masquées par l'interface des
 * réseaux sociaux (barre du haut, boutons à droite, légende en bas en 9:16).
 */
export const SAFE_AREAS: Record<"vertical" | "horizontal" | "carre", { top: number; right: number; bottom: number; left: number }> = {
  vertical: { top: 0.11, right: 0.14, bottom: 0.2, left: 0.07 },
  horizontal: { top: 0.07, right: 0.06, bottom: 0.1, left: 0.06 },
  carre: { top: 0.08, right: 0.08, bottom: 0.12, left: 0.08 },
};
export const safeAreaFor = (width: number, height: number) => {
  const r = width / height;
  const kind = r < 0.8 ? "vertical" : r > 1.25 ? "horizontal" : "carre";
  const a = SAFE_AREAS[kind];
  return { kind, top: a.top * height, right: a.right * width, bottom: a.bottom * height, left: a.left * width };
};

// ---------- Polices ----------
export type FontRecord = {
  requested: string;
  status: "disponible" | "non-telechargee";
  family: string | null;
  identity: string;
  license: string;
  sources: string[];
  alternative: string | null;
  uses: string;
};

/**
 * Polices demandées (13/10/2026). Les six existent bien mais sont COMMERCIALES : aucune n'a été
 * téléchargée (les fichiers « gratuits » sont des démos pour usage personnel). Alternatives sous
 * licence SIL OFL déjà présentes dans public/assets/fonts.
 */
export const REQUESTED_FONTS: FontRecord[] = [
  { requested: "Comming", status: "non-telechargee", family: null, identity: "Comming, sans-serif ultra-condensée (Craftedtype Studio)", license: "Démo usage personnel ; licence commerciale payante (Creative Fabrica)", sources: ["https://www.dafontfree.io/comming-font/", "https://befonts.com/comming-font.html"], alternative: "Anton", uses: "Titres très courts" },
  { requested: "Godplan", status: "non-telechargee", family: null, identity: "Godplan, sans-serif condensée grasse (Craftedtype Studio)", license: "Abonnement Creative Fabrica ; sources contradictoires sur l'usage commercial", sources: ["https://www.creativefabrica.com/product/godplan", "https://befonts.com/godplan-font.html"], alternative: "Anton", uses: "Titres courts, chiffres" },
  { requested: "Branche", status: "non-telechargee", family: null, identity: "BRANCHE Display (TypoBureau Studio)", license: "Commerciale (Creative Market) ; les copies gratuites ne sont pas légitimes", sources: ["https://creativemarket.com/TypoBureauStudio/6118401-BRANCHE-Display-font"], alternative: "Archivo Expanded", uses: "Titres larges" },
  { requested: "Sigana", status: "non-telechargee", family: null, identity: "Sigana Condensed (nénjo / Andria Fitriani)", license: "Usage personnel gratuit ; commercial à partir de 14 $", sources: ["https://creativemarket.com/nenjo/5320743-Sigana-Condensed", "https://nenjo.gumroad.com/l/cIKJT"], alternative: "Archivo ExtraCondensed", uses: "Titres hauts et étroits" },
  { requested: "Tungsten", status: "non-telechargee", family: null, identity: "Tungsten (Hoefler&Co.)", license: "Commerciale payante", sources: ["https://www.typography.com/fonts/tungsten/overview"], alternative: "Anton", uses: "Titres courts uniquement, jamais les paragraphes" },
  { requested: "Kirgina", status: "non-telechargee", family: null, identity: "Kirgina, condensée 6 graisses (Dharmas Studio, 2024)", license: "Commerciale (Fontspring, à partir de 13,30 $) ; démo usage personnel", sources: ["https://www.fontspring.com/fonts/dharmas-studio/kirgina", "https://creativemarket.com/dharmas/92066148-Kirgina-6-Condensed-Font"], alternative: "Archivo Condensed", uses: "Titres en gras condensé" },
];

/** Polices réellement présentes (public/assets/fonts). Licence vérifiée par le fichier OFL.txt joint, sauf mention contraire. */
export const AVAILABLE_FONTS: { family: string; style: string; license: string; uses: string; captions: boolean }[] = [
  { family: "Anton", style: "Sans condensée, une graisse", license: "SIL OFL 1.1", uses: "Mots-clés, titres courts, typographie dynamique", captions: true },
  { family: "Archivo", style: "Sans, 9 graisses + italiques", license: "SIL OFL 1.1", uses: "Textes, chiffres, sous-titres", captions: true },
  { family: "Archivo Condensed", style: "Sans condensée, 9 graisses", license: "SIL OFL 1.1", uses: "Sous-titres compacts, listes", captions: true },
  { family: "Archivo ExtraCondensed", style: "Sans très condensée", license: "SIL OFL 1.1", uses: "Titres hauts et étroits", captions: false },
  { family: "Archivo Expanded", style: "Sans large", license: "SIL OFL 1.1", uses: "Titres larges", captions: false },
  { family: "Playfair Display", style: "Serif à fort contraste", license: "SIL OFL 1.1 (fichier identique à la version officielle Google Fonts, licence jointe : Playfair-OFL.txt)", uses: "Titres éditoriaux, citations", captions: false },
  { family: "Cinzel", style: "Capitales romaines", license: "SIL OFL 1.1", uses: "Titres premium courts", captions: false },
];

// ---------- Registre unifié ----------
export type DesignPreset = {
  id: string;
  name: string;
  category: "sous-titre" | "scene" | "les-deux";
  colors: { role: string; hex: string; derived: boolean }[];
  fonts: string[];
  contrast: string;
  grid: GridId | "auto";
  animation: string;
  formats: FormatId[];
  editable: string[];
  notes: string[];
};

const ALL_FORMATS: FormatId[] = ["vertical", "horizontal", "carre", "source"];

/** Tous les presets, sous une forme commune (catalogue, interface, documentation). */
export const designRegistry = (): DesignPreset[] => [
  ...CAPTION_PALETTES.map((p): DesignPreset => ({
    id: `sous-titre/${p.id}`,
    name: p.name,
    category: "sous-titre",
    colors: (Object.keys(p.roles) as (keyof CaptionRoles)[]).map((role) => ({ role, hex: p.roles[role], derived: p.derived.includes(role) })),
    fonts: AVAILABLE_FONTS.filter((f) => f.captions).map((f) => f.family),
    contrast: `texte/contour ${ratio(p.roles.text, p.roles.stroke).toFixed(1)}:1 (≥ 4,5) ; mot important/contour ${ratio(p.roles.keyword, p.roles.stroke).toFixed(1)}:1 (≥ 3)`,
    grid: "auto",
    animation: "Celle du style de sous-titres choisi",
    formats: ALL_FORMATS,
    editable: ["texte", "mot important", "mot en cours", "contour", "fond du bandeau", "police", "taille"],
    notes: p.notes,
  })),
  ...GRAPHIC_PALETTES.map((p): DesignPreset => ({
    id: `scene/${p.id}`,
    name: p.name,
    category: "scene",
    colors: (Object.keys(p.palette) as (keyof ScenePalette)[]).map((role) => ({ role, hex: p.palette[role], derived: false })),
    fonts: ["Playfair Display", "Cinzel", "Anton", "Archivo"],
    contrast: `texte/fond ${ratio(p.palette.text, p.palette.background).toFixed(1)}:1 ; accent/fond ${ratio(p.palette.accent, p.palette.background).toFixed(1)}:1`,
    grid: "auto",
    animation: "Entrée en fondu, montée ou révélation ; sortie en fondu",
    formats: ALL_FORMATS,
    editable: ["fond", "texte", "accent", "secondaire", "style", "grille", "dégradé"],
    notes: p.notes,
  })),
  ...GRADIENTS.map((g): DesignPreset => {
    const t = textOnGradient(g);
    return {
      id: `degrade/${g.id}`,
      name: g.name,
      category: "scene",
      colors: g.stops.map((hex, i) => ({ role: `arrêt ${i + 1}`, hex, derived: false })).concat([{ role: "texte", hex: t.color, derived: true }]),
      fonts: ["Anton", "Archivo"],
      contrast: `texte ${t.color} : pire contraste ${t.minContrast.toFixed(1)}:1 sur le dégradé`,
      grid: "hierarchique",
      animation: "Fond fixe (aucune animation permanente)",
      formats: ALL_FORMATS,
      editable: ["activer / fond uni"],
      notes: t.minContrast < 4.5 ? ["Contraste limité : réservé aux grands titres"] : [],
    };
  }),
];

// ---------- Application aux sous-titres ----------
/**
 * Applique une palette aux sous-titres : COPIE ses couleurs dans les réglages du projet. La palette
 * du registre n'est jamais modifiée ; « Réinitialiser » réapplique ses valeurs d'origine.
 */
export const applyCaptionPalette = (c: CaptionSettings, id: string): CaptionSettings => {
  const p = CAPTION_PALETTES.find((x) => x.id === id);
  if (!p) return c;
  return { ...c, textColor: p.roles.text, keywordColor: p.roles.keyword, highlightColor: p.roles.highlight, strokeColor: p.roles.stroke, boxColor: p.roles.box, glowColor: p.roles.keyword, strokePx: Math.max(c.strokePx, 3), paletteId: id };
};

/** Styles qui posent les mots sur un bandeau de couleur (voir Captions.tsx). */
const BOX_STYLES = new Set(["bandeau"]);

/**
 * Lisibilité des couleurs de sous-titres réellement réglées (palette ou choix manuel). Sur une vidéo,
 * le fond est inconnu : c'est le contour (ou le bandeau) qui porte le contraste.
 */
export const captionColorProblems = (c: Pick<CaptionSettings, "style" | "textColor" | "keywordColor" | "highlightColor" | "strokeColor" | "strokePx" | "boxColor" | "fontSizePx">): string[] => {
  const out: string[] = [];
  const onBox = BOX_STYLES.has(c.style);
  const base = onBox ? c.boxColor : c.strokeColor;
  const what = onBox ? "le bandeau" : "le contour";
  if (!onBox && c.strokePx < 1) out.push("sous-titres sans contour : leur lisibilité dépend de l'image (ajoutez un contour ou un bandeau)");
  else {
    const t = ratio(c.textColor, base);
    if (t < 4.5) out.push(`texte peu lisible sur ${what} (${t.toFixed(1)}:1, minimum 4,5:1)`);
    for (const [label, col] of [["mot important", c.keywordColor], ["mot en cours", c.highlightColor]] as const) {
      const k = ratio(col, base);
      if (k < 3) out.push(`${label} peu lisible sur ${what} (${k.toFixed(1)}:1, minimum 3:1)`);
    }
  }
  if (c.fontSizePx < 44) out.push(`taille ${c.fontSizePx} px : trop petite pour un téléphone (44 px minimum en 1080 de large)`);
  return out;
};
