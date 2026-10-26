// Scène « depart » (Prompt Motion 20, famille A : transformation de formes) : une silhouette à laquelle s'accrochent,
// au mot prononcé, les attributs que le public lui associe (visage, voix, vidéos…). Au dernier élément (« quitte »),
// la silhouette s'en va, les liens se rompent et il ne reste qu'un contour vide : l'absence est montrée, pas dite.
// Fonction pure, testée.

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const u = c01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

export type DepartureState = {
  /** Accroche de chaque attribut (0 → 1 sur 0,35 s à partir de son mot). */
  attach: number[];
  /** Départ de la silhouette (0 → 1 sur 0,7 s à partir du dernier mot). */
  leave: number;
  /** Chute des attributs une fois les liens rompus (0 → 1, légèrement après le départ). */
  fall: number;
  /** Contour vide qui apparaît à la place de la silhouette. */
  absence: number;
  /** La silhouette grandit depuis rien en début de scène. */
  enter: number;
};

/** tt : instants des attributs puis, en dernier, du mot de départ (s depuis le début de la scène). */
export const departureAt = (t: number, tt: number[]): DepartureState => {
  const attrs = tt.slice(0, -1);
  const leaveAt = tt[tt.length - 1] ?? Infinity;
  return {
    attach: attrs.map((x) => smooth((t - x) / 0.35)),
    leave: smooth((t - leaveAt) / 0.7),
    fall: smooth((t - leaveAt - 0.15) / 0.6),
    absence: smooth((t - leaveAt - 0.35) / 0.5),
    enter: smooth(t / 0.45),
  };
};
