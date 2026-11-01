// Preset pilote — « Recette en étapes » (référence 4). Titre → éléments et quantités un à un → résultat,
// signature facultative. Composé UNIQUEMENT de primitives existantes (titre, etapes, chiffre / motCle, phrase)
// dessinées par ScenesLayer : aucune nouvelle capacité de rendu, aucun code dans les données.
import { sceneStyle } from "../../editor/scenes.ts";
import type { PlannedScene, SceneLayout, ScenePresetId } from "../../editor/types.ts";
import { DR_STUDIO_PALETTE, MOTION_SCHEMA_VERSION, type MotionParams, formatSize } from "../schema.ts";

export const RECETTE_PRESET = {
  id: "recette-etapes",
  /** Preset maison DR STUDIO : aucun des prompts archivés ne décrit une recette (référence de mission remplacée). */
  referenceId: null,
  name: "Recette en étapes",
  durationSec: [5, 10] as [number, number],
  texts: {
    titre: { max: 40, required: true, label: "Titre" },
    liste: { max: 30, required: false, label: "Intitulé de la liste (facultatif)" },
    resultat: { max: 40, required: true, label: "Résultat final" },
    cta: { max: 40, required: false, label: "Appel à l'action (facultatif, grande ligne de la carte de fin)" },
  },
  items: { min: 2, max: 6, label: "Éléments (un par ligne, avec quantité)" },
};

export const recetteDefaults = (): MotionParams => ({
  version: MOTION_SCHEMA_VERSION,
  presetId: RECETTE_PRESET.id,
  format: "vertical",
  fps: 30,
  durationSec: 8,
  texts: { titre: "Pancakes moelleux", liste: "Ingrédients", resultat: "8 pancakes" },
  items: ["250 g de farine", "2 œufs", "30 cl de lait", "1 sachet de levure", "1 pincée de sel"],
  palette: { ...DR_STUDIO_PALETTE },
  titleFont: "Archivo",
  bodyFont: "Archivo",
  tempo: 1,
  brand: "DR STUDIO",
});

/** Musique du plan : fichier de la bibliothèque, volume et fondus (secondes). */
export type MotionPlanMusic = { path: string; volume: number; startSec: number; fadeInSec: number; fadeOutSec: number };
export type MotionPlan = { fps: number; width: number; height: number; durationInFrames: number; background: string; scenes: PlannedScene[]; fontFamilies: string[]; music: MotionPlanMusic | null };

/** Fondus de la musique : entrée courte, sortie sur la dernière seconde. */
export const MUSIC_FADE = { inSec: 0.3, outSec: 1 } as const;
/** Temps de lecture de la signature seule, et de la signature avec un appel à l'action (2 lignes). */
export const END_CARD_SEC = { brand: 1.4, withCta: 2.2 } as const;

/** Signature sous le CTA : 38 px × 1,6 ≈ 61 px (38 px jugés illisibles sur téléphone, rendu v4 du 31/10). */
export const END_CARD_BRAND_SCALE = 1.6;

/** Temps de lecture du dernier élément, mesuré sur le rendu du 18/10 (0,6 s : trop court). */
export const READ_HOLD_SEC = 1;

/** Agrandissement de la liste plein écran (×1 = taille des scènes posées sur la vidéo). */
export const LIST_SCALE = { vertical: 1.5, carre: 1.3 } as const;

/** Découpage temporel (secondes) : pur et déterministe, testé. */
export const recetteTimeline = (p: Pick<MotionParams, "durationSec" | "tempo" | "items" | "brand"> & { cta?: string }) => {
  const D = p.durationSec;
  const brandSec = p.cta ? Math.min(END_CARD_SEC.withCta, D * 0.25) : p.brand ? Math.min(END_CARD_SEC.brand, D * 0.15) : 0;
  const titleEnd = D * 0.2;
  const resultSec = Math.min(2, D * 0.22);
  const listEnd = D - brandSec - resultSec;
  const listDur = listEnd - titleEnd;
  // Écart entre deux éléments : le rythme raccourcit l'écart, sans dépasser la place disponible.
  const first = 0.35;
  // Le dernier élément reste lisible au moins READ_HOLD_SEC avant le fondu de sortie (0,3 s) de la liste.
  const gap = Math.min(0.8 / p.tempo, (listDur - first - READ_HOLD_SEC - 0.3) / Math.max(1, p.items.length - 1));
  const itemTimes = p.items.map((_, i) => Math.max(0, first + i * gap));
  const span = (a: number, b: number): Span => [a, b];
  return { title: span(0, titleEnd), list: span(titleEnd, listEnd), result: span(listEnd, D - brandSec), brand: brandSec ? span(D - brandSec, D) : null, itemTimes };
};
type Span = readonly [number, number];

/** Plan d'animation : scènes existantes placées dans le temps, aux couleurs et polices choisies. */
export const planRecette = (p: MotionParams): MotionPlan => {
  const { width, height } = formatSize(p.format);
  const cta = p.texts.cta ?? "";
  const t = recetteTimeline({ ...p, cta });
  const preset: ScenePresetId = "information";
  const base = sceneStyle({ preset, palette: p.palette, titleFont: p.titleFont, bodyFont: p.bodyFont }, { preset, palette: null });
  const style = p.align ? { ...base, align: p.align } : base;
  const landscape = width > height * 1.2;
  const scene = (id: string, layout: SceneLayout, [start, end]: readonly [number, number], o: Partial<PlannedScene>): PlannedScene => ({
    id, layout, title: "", subtitle: "", items: [], media: null, start, duration: end - start, fullScreen: true, captionsBand: null,
    style, enter: "fondu", exit: "rapide", background: { kind: "uni" }, grid: "hierarchique", itemTimes: null, ...o,
  });
  // Sortie rapide entre scènes (0,15 s au lieu de 0,3 s) : au rendu du 31/10, le fondu de sortie suivi de l'entrée de la
  // scène suivante laissait des images presque vides. Titre en « mot-clé » (120 px au lieu de 84 pour 15 à 24 caractères) :
  // titre jugé trop petit pour un téléphone sur la même planche.
  const scenes: PlannedScene[] = [
    scene("titre", "motCle", t.title, { title: p.texts.titre, enter: "revelation", grid: landscape ? "axial" : "hierarchique" }),
    // Plein écran : en vertical / carré, liste agrandie (lisibilité, défaut du rendu du 18/10) ; en paysage, cartes
    // sur trois colonnes (grille « modulaire » existante) au lieu d'une colonne à gauche et d'une moitié droite vide ;
    // cette grille affiche le TITRE au-dessus des cartes (le sous-titre irait dessous) : l'intitulé y devient le titre.
    scene("liste", "etapes", t.list, { ...(landscape ? { title: p.texts.liste ?? "" } : { subtitle: p.texts.liste ?? "" }), items: p.items, grid: landscape ? "modulaire" : "baseline", itemScale: landscape ? 1 : LIST_SCALE[p.format === "carre" ? "carre" : "vertical"], itemTimes: [...t.itemTimes], ...(p.align === "centre" && !landscape ? { listAlign: "centre" as const } : {}) }),
    scene("resultat", /\d/.test(p.texts.resultat) ? "chiffre" : "motCle", t.result, { title: p.texts.resultat, enter: "revelation" }),
  ];
  // Carte de fin. Avec un appel à l'action, il devient la grande ligne et la signature passe dessous : au rendu de
  // test du 31/10 (Yaar Bissap), l'appel à l'action en sous-titre était trop petit pour être lu sur téléphone.
  if (t.brand) scenes.push(scene("signature", "phrase", t.brand, cta ? { layout: "motCle", title: cta, subtitle: p.brand, subtitleScale: END_CARD_BRAND_SCALE, exit: "fondu" } : { title: p.brand, exit: "fondu" }));
  const music = p.music ? { path: p.music.path, volume: p.music.volume, startSec: p.music.startSec ?? 0, fadeInSec: MUSIC_FADE.inSec, fadeOutSec: MUSIC_FADE.outSec } : null;
  return { fps: p.fps, width, height, durationInFrames: Math.round(p.durationSec * p.fps), background: p.palette.background, scenes, fontFamilies: [p.titleFont, p.bodyFont], music };
};
