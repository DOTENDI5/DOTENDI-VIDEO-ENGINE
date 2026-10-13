// Polices des assets du projet (public/assets/fonts) : découverte, dédoublonnage, choix au rendu.
// Module pur : reçoit les entrées du catalogue de la bibliothèque, ne lit aucun fichier.

/** Police chargeable par @font-face (chemin relatif à public/, séparateurs « / »). */
export type AssetFont = { family: string; weight: number; style: "normal" | "italic"; path: string; measured: boolean };

/** Sous-ensemble d'une entrée de catalogue utile ici (voir src/library/types.ts). */
export type FontAssetLike = { type: string; origin: string; ok: boolean; path: string; family: string | null; subfamily: string | null; weight: number | null };

const WEIGHTS: [RegExp, number][] = [
  [/hairline|thin/i, 100],
  [/extra\s*-?light|ultra\s*-?light/i, 200],
  [/light/i, 300],
  [/medium/i, 500],
  [/semi\s*-?bold|demi\s*-?bold/i, 600],
  [/extra\s*-?bold|ultra\s*-?bold/i, 800],
  [/black|heavy/i, 900],
  [/bold/i, 700],
];

/** Graisse CSS d'après un nom de variante (« SemiBold », « Black »…) ; 400 par défaut. */
export const weightFromName = (name: string): number => WEIGHTS.find(([re]) => re.test(name))?.[1] ?? 400;

const baseName = (p: string) => (p.split("/").pop() ?? p).replace(/\.(ttf|otf|woff2?)$/i, "");

/** Famille d'après le nom de fichier : partie avant le premier « - », « _ » remplacés par des espaces. */
export const familyFromFileName = (file: string) => baseName(file).split("-")[0].replace(/_/g, " ").trim();

export const assetFontsFromCatalog = (entries: FontAssetLike[]): AssetFont[] => {
  const out = new Map<string, AssetFont>();
  for (const e of entries) {
    if (e.type !== "font" || e.origin !== "bibliotheque" || !e.ok) continue;
    const variant = baseName(e.path).split("-").slice(1).join("-");
    const measured = !!e.family;
    const font: AssetFont = {
      family: e.family ?? familyFromFileName(e.path),
      weight: e.weight ?? weightFromName(e.subfamily ?? variant),
      style: /italic|oblique/i.test(e.subfamily ?? variant) ? "italic" : "normal",
      path: e.path,
      measured,
    };
    // Une même face (famille, graisse, style) n'est enregistrée qu'une fois : la première trouvée.
    const key = `${font.family.toLowerCase()}|${font.weight}|${font.style}`;
    if (!out.has(key)) out.set(key, font);
  }
  return [...out.values()].sort((a, b) => a.family.localeCompare(b.family) || a.weight - b.weight || a.style.localeCompare(b.style));
};

/** Options du sélecteur : polices système existantes, puis familles des assets non déjà listées. */
export const fontChoicesWithAssets = (system: { id: string; label: string }[], fonts: AssetFont[]) => {
  const known = new Set(system.map((s) => s.id.toLowerCase()));
  const families = new Map<string, number[]>();
  for (const f of fonts) if (!known.has(f.family.toLowerCase())) families.set(f.family, [...(families.get(f.family) ?? []), f.weight]);
  return [...system, ...[...families].map(([family, w]) => ({ id: family, label: `${family} (assets : ${[...new Set(w)].sort((a, b) => a - b).join(", ")})` }))];
};

/** Faces à charger pour un rendu : seulement les familles réellement utilisées. */
export const usedAssetFonts = (fonts: AssetFont[], families: string[]) => {
  const wanted = new Set(families.filter(Boolean).map((f) => f.toLowerCase()));
  return fonts.filter((f) => wanted.has(f.family.toLowerCase()));
};
