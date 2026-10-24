// Émoji de sous-titre (bibliothèque contrôlée, src/editor/emoji.ts), dessiné avec la police couleur du système.
// Repli : si le glyphe ne sort pas en couleur sur cette machine (police absente → carré ou glyphe noir et blanc),
// l'émoji est omis plutôt que d'afficher un caractère cassé. Le test est fait une fois par émoji (cache).
import React from "react";
import { clamp, ease } from "../../editor/math.ts";

export const EMOJI_FONT_STACK = '"Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif';
const cache = new Map<string, boolean>();

/** Pixels d'un caractère dessiné avec la pile de polices émoji (40 × 40), ou null hors navigateur. */
const draw = (ch: string): Uint8ClampedArray | null => {
  const c = document.createElement("canvas");
  c.width = 40;
  c.height = 40;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.textBaseline = "top";
  g.font = `32px ${EMOJI_FONT_STACK}`;
  g.fillStyle = "#000";
  g.fillText(ch, 2, 2);
  return g.getImageData(0, 0, 40, 40).data;
};

/**
 * Vrai si l'émoji a un glyphe : dessin non vide ET différent du dessin d'un caractère sans glyphe (carré « tofu »).
 * (Un premier test exigeait de la couleur : il rejetait à tort 💬, blanc et gris dans Segoe UI Emoji — 23/10.)
 */
export const canRenderEmoji = (emoji: string): boolean => {
  if (cache.has(emoji)) return cache.get(emoji)!;
  let ok = false;
  try {
    if (typeof document !== "undefined") {
      const d = draw(emoji);
      const tofu = draw("\u{10FFFD}"); // point de code privé : jamais d'émoji
      if (d && tofu) {
        let ink = 0;
        let diff = 0;
        for (let i = 3; i < d.length; i += 4) {
          if (d[i] > 64) ink++;
          if (Math.abs(d[i] - tofu[i]) > 64) diff++;
        }
        ok = ink >= 40 && diff >= 40;
      }
    }
  } catch {
    ok = false;
  }
  cache.set(emoji, ok);
  if (!ok && typeof console !== "undefined") console.warn(`Émoji « ${emoji} » non affichable en couleur sur cette machine : omis.`);
  return ok;
};

/** Émoji qui « éclot » quand son mot est prononcé (ressort court), à droite du mot. */
export const EmojiGlyph: React.FC<{ emoji: string; size: number; t: number; start: number }> = ({ emoji, size, t, start }) => {
  if (!canRenderEmoji(emoji)) return null;
  const k = ease("spring", clamp((t - start) / 0.3));
  return (
    <span aria-hidden style={{ display: "inline-block", marginLeft: size * 0.18, fontFamily: EMOJI_FONT_STACK, fontSize: size, lineHeight: 1, transform: `scale(${k}) translateY(${(1 - k) * size * 0.2}px)`, opacity: t >= start - 0.02 ? 1 : 0, verticalAlign: "middle" }}>
      {emoji}
    </span>
  );
};
