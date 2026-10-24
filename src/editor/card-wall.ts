// Géométrie et caméra du « mur de cartes » (scène signature murCartes, adaptation CSS 3D du prompt Prompt Motion 2).
// Fonctions pures : la composition ne fait que dessiner. Jusqu'au 23/10 le mur était limité à 4 cartes ; il en
// accepte maintenant de 1 à MAX_WALL_CARDS, et pour 4 cartes les trajectoires sont identiques à celles de VIDEO 16.

export const MAX_WALL_CARDS = 6;
export type Key = readonly [number, number];

/** Colonnes du mur et colonnes des cartes « héros » (rangée centrale), centrées. Nombre pair de cartes → 8 colonnes. */
export const wallLayout = (n: number) => {
  const count = Math.max(1, Math.min(MAX_WALL_CARDS, n));
  // Grille paire → colonnes en demi-entiers (−3,5 … 3,5) ; impaire → entiers (−4 … 4) : les héros restent centrés.
  const cols = count % 2 === 0 ? 8 : 9;
  const heroCols = Array.from({ length: count }, (_, i) => i - (count - 1) / 2);
  return { cols, heroCols, count };
};

/** Garde des images clés strictement croissantes (une clé qui recule ou se répète est retirée). */
const increasing = (k: Key[]): Key[] => k.filter((x, i) => i === 0 || x[0] > k[i - 1][0] + 1e-6);

/**
 * Images clés de la caméra pour des cartes qui s'allument aux instants `tt` (s, relatifs à la scène) dans une
 * scène de durée D : macro + mise au point → recul progressif carte après carte → grue au-dessus du mur → recul
 * final. `face(i)` = rotation qui fait face à la carte i. Distances en unités de k (multiplier par k).
 */
export const wallCameraKeys = (tt: number[], D: number, face: (i: number) => number) => {
  const n = tt.length;
  const last = tt[n - 1] ?? D * 0.75;
  const mids = tt.slice(1, -1); // cartes intermédiaires
  const dist: Key[] = [[0, -520], [tt[0] + 0.1, -130], ...mids.map((t, j): Key => [t + 0.2, mids.length === 1 ? 60 : 60 + (200 * j) / (mids.length - 1)]), [last + 0.1, 900], [D, 1050]];
  const ry: Key[] = [[0, face(0)], [tt[0] + 0.1, face(0)], ...mids.map((t, j): Key => [t + 0.2, face(j + 1)]), [last + 0.1, face(n - 1)], [D, face(n - 1)]];
  const penultimate = n >= 3 ? tt[n - 2] : null;
  const rx: Key[] = [[0, -2], ...(n >= 2 ? [[tt[1], 0] as Key] : []), ...(penultimate !== null ? [[penultimate + 0.2, 10] as Key] : []), [last, 12], [D, 14]];
  const lift: Key[] = [[0, 0], [penultimate ?? tt[0], 0], [last, 120], [D, 160]];
  return { dist: increasing(dist), ry: increasing(ry), rx: increasing(rx), lift: increasing(lift), last };
};
