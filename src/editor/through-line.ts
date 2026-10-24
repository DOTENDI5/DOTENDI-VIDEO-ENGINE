// « Objet conducteur » (adaptation du prompt Prompt Motion 8, famille D) : un même objet doré se transforme en carte
// pour chaque élément prononcé, se referme, puis se transforme en la carte suivante ; chaque élément refermé reste
// visible sur un rail (lecture ≥ 1 s même dans une énumération rapide). Fonctions pures, testées.

/** Ouverture objet → carte, centrée sur le mot (s). */
export const OPEN_SEC = 0.3;
/** Fermeture carte → objet, juste avant l'élément suivant (s). */
export const CLOSE_SEC = 0.2;

const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** Courbe douce sans dépassement (smootherstep). */
const smooth = (x: number) => {
  const u = c01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

export type ThroughLineState = {
  /** Ouverture de chaque carte (0 = objet, 1 = carte pleine). */
  open: number[];
  /** Apparition de chaque élément sur le rail (0 → 1 quand sa carte s'est refermée). */
  chip: number[];
  /** Carte au premier plan (ou -1 : seul l'objet est visible). */
  active: number;
  /** L'objet existe dès le début de la scène : il grandit depuis rien (jamais d'apparition sèche). */
  objectIn: number;
  /** Poussée continue de la caméra (1 → 1,06 sur la scène) : l'image n'est jamais immobile. */
  push: number;
};

/** État à l'instant t (s depuis le début de la scène) pour des éléments prononcés aux instants tt, scène de durée D. */
export const throughLineAt = (t: number, tt: number[], D: number): ThroughLineState => {
  const n = tt.length;
  const open: number[] = [];
  const chip: number[] = [];
  for (let i = 0; i < n; i++) {
    const o = smooth((t - (tt[i] - OPEN_SEC / 2)) / OPEN_SEC);
    const next = tt[i + 1];
    // Fermeture : se termine là où la carte suivante commence à s'ouvrir (le dernier élément reste ouvert).
    const closeEnd = next === undefined ? Infinity : Math.max(tt[i] + OPEN_SEC / 2, next - OPEN_SEC / 2);
    const cl = next === undefined ? 0 : smooth((t - (closeEnd - CLOSE_SEC)) / CLOSE_SEC);
    open.push(o * (1 - cl));
    chip.push(next === undefined ? 0 : cl);
  }
  let active = -1;
  for (let i = 0; i < n; i++) if (open[i] > 0.001) active = i;
  return { open, chip, active, objectIn: smooth(t / 0.4), push: 1 + 0.06 * c01(t / Math.max(0.1, D)) };
};

/** Mots du slogan de la carte de fin révélés sur leurs instants (sinon répartis sur la première moitié). */
export const revealTimes = (count: number, itemTimes: number[] | null | undefined, D: number) =>
  Array.from({ length: count }, (_, i) => itemTimes?.[i] ?? (0.9 + (i * Math.max(0.2, D * 0.5 - 0.9)) / Math.max(1, count)));
