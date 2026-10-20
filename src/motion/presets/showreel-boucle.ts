// Prototype « Showreel en boucle » (inspiré de la référence 1, adapté) — 15 s, 1920×1080, 120 BPM (un temps = 0,5 s).
// L'image est un état PUR fonction du temps (secondes), indépendant de la cadence : la même chronologie sert à 30 i/s
// et au rendu en sous-images (flou de mouvement par tmix). La dernière image est identique à la première (testé).
// Chaque plan naît du précédent : la forme devient un trait, le trait porte le mot, le « O » ouvre l'écran bleu,
// le cercle devient la carte, la carte passe en 3D puis redevient une forme, les formes balaient l'écran, le titre
// se replie dans le cercle du début.
import { type Glyph, type ShapeKind, type ShapeMorph, letterCenter, morphText, wordWidth } from "../fx/morph.ts";

export const SR_W = 1920;
export const SR_H = 1080;
export const SR_FPS = 30;
export const SR_SEC = 15;
export const SR_FRAMES = SR_FPS * SR_SEC;
export const SR_BPM = 120;
export const SR_BEAT = 60 / SR_BPM;
/** Sous-images par image pour le flou de mouvement (rendu à 90 i/s puis tmix → 30 i/s). */
export const SR_SUBFRAMES = 3;

/** Trois couleurs + noir et blanc (contrainte de la référence). */
export const SR_COLORS = { nuit: "#0A1F44", jaune: "#FFD23F", bleu: "#2F6BFF", blanc: "#FFFFFF", noir: "#05070D" } as const;
const C = SR_COLORS;

export const SR_TEXTS = { mot1: "IDÉE", mot2: "IMAGE", mot3: "MOUVEMENT", titre: "DR STUDIO" };

/** Changements de scène (s) : impacts de la bande-son, coupes « par la forme ». */
export const SR_SCENE_CHANGES = [2, 6, 8, 12, 12.5, 13, 13.5, 14];

// ---------------------------------------------------------------- courbes

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const expoOut = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const easeIn = (x: number) => x ** 3;
/** Progression eased de a à b (0 avant, 1 après). */
const e = (t: number, a: number, b: number, ease: (x: number) => number = expoOut) => ease(clamp01((t - a) / (b - a)));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Impulsion de grosse caisse : nulle au temps, monte en 60 ms, retombe ; décalée de 40 ms (images de boucle fixes). */
export const kick = (t: number, beat: number) => {
  const x = t - beat - 0.04;
  if (x <= 0) return 0;
  const k = x / 0.06;
  return k * Math.exp(1 - k);
};

// ---------------------------------------------------------------- état

export type Poly = { morph: ShapeMorph; color: string };
export type Card = {
  cx: number; cy: number; w: number; h: number; radius: number; color: string;
  rotX: number; rotZ: number; scale: number;
  /** Hauteur (0–1) et extrusion 3D (px) de chaque barre. */
  bars: { h: number; depth: number }[];
  count: number; label: number;
};
export type ShowreelState = { bg: string; polys: Poly[]; glyphs: Glyph[]; glyphColor: string; card: Card | null };

const HERO = 130;
const BAR_DATA = [0.35, 0.6, 0.45, 0.8, 0.65, 0.95];
const shape = (from: ShapeKind, to: ShapeKind, p: number, cx: number, cy: number, rx: number, ry: number, rot: number): ShapeMorph => ({ from, to, p, cx, cy, rx, ry, rot });

/** Ouverture et fin de boucle : cercle jaune sur fond nuit, rien d'autre. */
const LOOP_STATE = (pulse: number): ShowreelState => ({
  bg: C.nuit,
  polys: [{ morph: shape("cercle", "cercle", 0, SR_W / 2, SR_H / 2, HERO * (1 + 0.07 * pulse), HERO * (1 + 0.07 * pulse), 0), color: C.jaune }],
  glyphs: [],
  glyphColor: C.blanc,
  card: null,
});

const UNDER_Y = 700;
const BASE_Y = 660;
const wordSize = (w: string) => Math.min(230, (1500 / wordWidth(w, 100)) * 100);

/** Mot affiché entre 2 et 6 s : apparition, puis morphings aux temps 6 et 8. */
const wordsAt = (t: number) => {
  const { mot1, mot2, mot3 } = SR_TEXTS;
  if (t < 3) return { glyphs: morphText("", mot1, e(t, 2.0, 2.35), SR_W / 2, BASE_Y, wordSize(mot1), wordSize(mot1)), width: wordWidth(mot1, wordSize(mot1)) * e(t, 2.0, 2.35) };
  if (t < 4) {
    const p = e(t, 3.0, 3.35);
    return { glyphs: morphText(mot1, mot2, p, SR_W / 2, BASE_Y, wordSize(mot1), wordSize(mot2)), width: lerp(wordWidth(mot1, wordSize(mot1)), wordWidth(mot2, wordSize(mot2)), p) };
  }
  const p = e(t, 4.0, 4.35);
  return { glyphs: morphText(mot2, mot3, p, SR_W / 2, BASE_Y, wordSize(mot2), wordSize(mot3)), width: lerp(wordWidth(mot2, wordSize(mot2)), wordWidth(mot3, wordSize(mot3)), p) };
};

const CARD_W = 1120;
const CARD_H = 660;

export const showreelState = (t: number): ShowreelState => {
  const cx = SR_W / 2;
  const cy = SR_H / 2;

  // A. 0–2 s : accroche. Cercle → carré → triangle → trait, un changement par temps, en tournant.
  if (t < 2) {
    if (t < 0.5) return LOOP_STATE(kick(t, 0));
    const p1 = e(t, 0.5, 0.8);
    const p2 = e(t, 1.0, 1.3);
    const p3 = e(t, 1.5, 1.85);
    const rot = (Math.PI / 2) * (p1 + p2);
    const pulse = kick(t, 0.5) + kick(t, 1) + kick(t, 1.5);
    const from: ShapeKind = t < 1 ? "cercle" : t < 1.5 ? "carre" : "triangle";
    const to: ShapeKind = t < 1 ? "carre" : t < 1.5 ? "triangle" : "carre";
    const p = t < 1 ? p1 : t < 1.5 ? p2 : p3;
    const s = HERO * (1 + 0.07 * pulse);
    return {
      bg: C.nuit,
      polys: [{ morph: shape(from, to, p, cx, lerp(cy, UNDER_Y, p3), lerp(s, 360, p3), lerp(s, 12, p3), rot * (1 - p3)), color: C.jaune }],
      glyphs: [], glyphColor: C.blanc, card: null,
    };
  }

  // B–C. 2–6 s : le trait porte le mot ; IDÉE → IMAGE → MOUVEMENT ; le « O » s'ouvre en écran bleu.
  if (t < 6) {
    const w = wordsAt(t);
    // Jamais figé : poussée lente de la caméra sur le mot (+3 %/s) et pulsation du trait sur chaque temps.
    const z = 1 + 0.03 * (t - 2);
    const beatPulse = [2.5, 3, 3.5, 4, 4.5, 5, 5.5].reduce((acc, b) => acc + kick(t, b), 0);
    const glyphs = w.glyphs.map((g) => ({ ...g, x: cx + (g.x - cx) * z, size: g.size * z }));
    const under = Math.max(360, w.width / 2 + 30) * z;
    const polys: Poly[] = [{ morph: shape("carre", "carre", 0, cx, UNDER_Y, under, 12 * (1 + 0.8 * beatPulse), 0), color: C.jaune }];
    if (t >= 5.5) {
      // Position du « O » de MOUVEMENT (deuxième cellule) : le cercle bleu en naît et couvre l'écran à 6 s.
      const size = wordSize(SR_TEXTS.mot3);
      const ox = cx + (letterCenter(SR_TEXTS.mot3, 1, cx, size) - cx) * z;
      const r = lerp(size * 0.36, 2300, e(t, 5.5, 6.0, easeIn));
      polys.push({ morph: shape("cercle", "cercle", 0, lerp(ox, cx, e(t, 5.5, 6.0, easeInOut)), BASE_Y - size * 0.36, r, r, 0), color: C.bleu });
    }
    return { bg: C.nuit, polys, glyphs, glyphColor: C.blanc, card: null };
  }

  // D–F. 6–12 s : le cercle devient la carte d'interface (données), qui passe en 3D puis redevient une forme.
  if (t < 12) {
    const grow = e(t, 6.0, 6.4);
    const flat = e(t, 11.25, 11.75, easeInOut);
    const toSquare = e(t, 11.6, 12.0, easeInOut);
    const w = lerp(lerp(0, CARD_W, grow), 2 * HERO * 1.0, toSquare);
    const h = lerp(lerp(0, CARD_H, grow), 2 * HERO * 1.0, toSquare);
    // Arrondi : cercle (moitié du côté) → carte (44 px) → carré arrondi de la forme suivante.
    const radius = lerp(lerp(Math.min(w, h) / 2, 44, grow), HERO * 0.42, toSquare);
    const tilt = e(t, 8.0, 8.7) * (1 - flat);
    const orbit = (-35 * e(t, 8.0, 8.7) - 14 * clamp01((t - 8.7) / 2.55)) * (1 - flat);
    const bump = (b: number) => kick(t, b);
    const bars = BAR_DATA.map((v, i) => {
      const hgt = v * e(t, 6.25 + 0.25 * i, 6.6 + 0.25 * i) * (1 - e(t, 11.25, 11.6, easeInOut));
      const depth = hgt * 300 * e(t, 8.2 + 0.08 * i, 8.9 + 0.08 * i) * (1 + 0.3 * (bump(10) + bump(10.5) + bump(11))) * (1 - flat);
      return { h: hgt, depth };
    });
    return {
      bg: C.bleu, polys: [], glyphs: [], glyphColor: C.nuit,
      card: {
        cx, cy, w, h, radius, color: toSquare > 0 ? mixHex(C.blanc, C.jaune, toSquare) : C.blanc,
        rotX: 58 * tilt, rotZ: orbit, scale: lerp(1, 0.9, tilt),
        bars, count: Math.round(38 * e(t, 6.25, 7.75, (x) => x)), label: e(t, 6.2, 6.5) * (1 - e(t, 11.25, 11.5, easeInOut)),
      },
    };
  }

  // G. 12–14 s : moment le plus fort, un balayage par la forme à chaque temps (couleur suivante qui envahit l'écran).
  if (t < 14) {
    const kinds: ShapeKind[] = ["cercle", "triangle", "losange", "cercle"];
    const colors = [C.jaune, C.nuit, C.blanc, C.nuit];
    const bgs = [C.bleu, C.jaune, C.nuit, C.blanc];
    const g = Math.min(3, Math.floor((t - 12) / 0.5));
    const local = t - (12 + 0.5 * g);
    const p = e(local, 0, 0.42, easeIn);
    const start = g === 0 ? HERO : 0;
    const r = lerp(start, 2400, p);
    const from: ShapeKind = g === 0 ? "carre" : kinds[g];
    const polys: Poly[] = [{ morph: shape(from, kinds[g], e(local, 0, 0.3), cx, cy, r, r, (Math.PI / 2) * p + g * 0.4), color: colors[g] }];
    return { bg: bgs[g], polys, glyphs: [], glyphColor: C.blanc, card: null };
  }

  // H. 14–15 s : titre final, qui se replie dans le cercle du début ; état final = première image.
  const title = SR_TEXTS.titre;
  const size = 170;
  const p = t < 14.45 ? e(t, 14.0, 14.3) : 1 - e(t, 14.45, 14.75, easeInOut);
  const glyphs = p > 0 ? morphText("", title, p, cx, cy + size * 0.36, size, size) : [];
  const circle = e(t, 14.55, 14.93, easeInOut);
  if (t >= 14.93) return LOOP_STATE(0);
  return {
    bg: C.nuit,
    polys: circle > 0 ? [{ morph: shape("cercle", "cercle", 0, cx, cy, HERO * circle, HERO * circle, 0), color: C.jaune }] : [],
    glyphs, glyphColor: C.blanc, card: null,
  };
};

/** Mélange de deux couleurs #RRGGBB (la carte prend la couleur de la forme qu'elle devient). */
export const mixHex = (a: string, b: string, p: number) => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(lerp(ch(a, i), ch(b, i), p)).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
};
