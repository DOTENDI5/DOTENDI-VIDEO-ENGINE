// Sous-titres « éditorial » (style des références de montage DR STUDIO) : petits mots en romain, mot clé très
// grand dans la police d'accent (Cinzel), mot suivant en italique qui chevauche le mot clé. Chaque mot n'apparaît
// qu'au moment où il est prononcé ; le mot clé arrive avec une frappe (échelle + flou qui se résorbent).
// 23/10 : le mot en cours de prononciation est éclairé, le mot clé s'illumine pendant qu'il est dit (lueur de
// `glowColor`, plus forte si `glow` > 0), la page sort en 0,14 s au lieu de disparaître d'un coup, les petits mots
// sont plus grands et chaque ligne est ajustée à la largeur utile (zone sûre 9:16), émoji éventuel après le mot clé.
import React from "react";
import { clamp, ease } from "../../editor/math.ts";
import { editorialParts } from "../../editor/captions.ts";
import type { CaptionPage, CaptionSettings, CaptionWord } from "../../editor/types.ts";
import { EmojiGlyph } from "./EmojiGlyph.tsx";

/** Largeur moyenne d'une capitale Cinzel (em) : ajuste la taille du mot clé à la largeur disponible. */
const CINZEL_CAP_EM = 0.78;
/** Largeur moyenne d'un caractère romain gras (Cormorant Garamond ≈ 0,46 em ; marge prise à 0,52). */
const ROMAN_CHAR_EM = 0.52;
/** Durée de sortie de la page (s). */
const PAGE_OUT_SEC = 0.14;

const hexA = (hex: string, a: number) => {
  const m = /^#([0-9a-f]{6})/i.exec(hex);
  if (!m) return `rgba(232,197,71,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const EditorialCaption: React.FC<{ page: CaptionPage; s: CaptionSettings; t: number; width: number; cy: number; sidePad: number }> = ({ page, s, t, width, cy, sidePad }) => {
  const scale = width / 1080;
  const base = s.fontSizePx * scale;
  const { before, key, after } = editorialParts(page.words);
  const avail = width - 2 * sidePad;
  const shadow = `0 ${3 * scale}px ${14 * scale}px rgba(0,0,0,0.55), 0 ${1 * scale}px ${3 * scale}px rgba(0,0,0,0.6)`;
  // Apparition d'un mot : 0 avant son début, 1 après 0,16 s. Sortie de page : 1 → 0 sur les 0,14 dernières s.
  const appear = (w: CaptionWord) => ease("easeOut", clamp((t - w.start + 0.02) / 0.16));
  const out = ease("easeIn", clamp((page.end - t) / PAGE_OUT_SEC));
  const speaking = (w: CaptionWord) => t >= w.start && t < w.end;
  /** Taille d'une ligne : cible, réduite si la ligne dépasse la largeur utile. */
  const fit = (ws: CaptionWord[], target: number) => Math.min(target, (avail * 0.96) / Math.max(1, ws.reduce((n, w) => n + w.text.length + 1, -1) * ROMAN_CHAR_EM));
  const roman = (size: number, color = s.textColor): React.CSSProperties => ({
    fontFamily: `"${s.fontFamily}", Georgia, serif`,
    fontWeight: 700,
    fontSize: size,
    lineHeight: 1,
    color,
    textShadow: shadow,
    whiteSpace: "nowrap",
  });
  const words = (ws: CaptionWord[], style: React.CSSProperties, rise: number) => (
    <span style={{ display: "inline-flex", gap: base * 0.22 }}>
      {ws.map((w, i) => {
        const a = appear(w);
        // Mot en cours de prononciation : pleine lumière (couleur d'accent) ; déjà dit : blanc légèrement adouci.
        const now = speaking(w);
        return (
          <span key={i} style={{ ...style, display: "inline-block", opacity: a * (now || t < w.start ? 1 : 0.88), color: now ? s.highlightColor : style.color, transform: `translateY(${(1 - a) * rise}px)` }}>
            {w.text}
          </span>
        );
      })}
    </span>
  );
  const wrap = (children: React.ReactNode, column: boolean) => (
    <div
      style={{
        position: "absolute",
        left: sidePad,
        right: sidePad,
        top: cy,
        // Sortie : la page monte légèrement, s'efface et se floute (pas de disparition sèche).
        transform: `translateY(calc(-50% - ${(1 - out) * base * 0.25}px))`,
        opacity: out,
        filter: out < 1 ? `blur(${(1 - out) * 4 * scale}px)` : undefined,
        display: "flex",
        ...(column ? { flexDirection: "column", alignItems: "center" } : { justifyContent: "center" }),
      }}
    >
      {children}
    </div>
  );

  if (!key) {
    // Page sans mot clé : une ligne sobre (0,9 × la taille, ajustée à la largeur).
    return wrap(words(page.words, roman(fit(page.words, base * 0.9)), base * 0.25), false);
  }
  const keyText = key.text.replace(/[.,;:!?]+$/, "");
  const keySize = Math.min(base * 1.55, (avail * 0.96) / Math.max(1, [...keyText].length * CINZEL_CAP_EM));
  const k = appear(key);
  const punch = ease("easeOut", clamp((t - key.start) / 0.22));
  // Le mot clé s'illumine pendant qu'il est prononcé, puis garde la lueur de base réglée (`glow`).
  const lit = Math.max(s.glow, speaking(key) ? 0.6 : 0);
  const glow = lit > 0 ? `, 0 0 ${(10 + 30 * lit) * scale}px ${hexA(s.glowColor || s.keywordColor, 0.25 + 0.5 * lit)}` : "";
  return wrap(
    <>
      {before.length ? <div style={{ marginBottom: keySize * 0.06 }}>{words(before, roman(fit(before, base * 0.7)), base * 0.2)}</div> : null}
      <div style={{ display: "flex", alignItems: "center" }}>
        <div
          style={{
            fontFamily: `"${s.emphasisFontFamily || s.fontFamily}", Georgia, serif`,
            fontWeight: 700,
            fontSize: keySize,
            lineHeight: 0.95,
            color: s.keywordColor,
            textShadow: shadow + glow,
            whiteSpace: "nowrap",
            opacity: k,
            transform: `scale(${1.22 - 0.22 * punch})`,
            filter: punch < 1 ? `blur(${(1 - punch) * 6 * scale}px)` : undefined,
          }}
        >
          {keyText}
        </div>
        {key.emoji ? <EmojiGlyph emoji={key.emoji} size={keySize * 0.62} t={t} start={key.start} /> : null}
      </div>
      {after.length ? (
        <div style={{ marginTop: -keySize * 0.3, marginLeft: keySize * 0.6 }}>
          {words(after, { ...roman(Math.min(Math.max(base * 0.8, keySize * 0.5), fit(after, base * 1.2))), fontStyle: "italic", fontWeight: 600 }, base * 0.3)}
        </div>
      ) : null}
    </>,
    true,
  );
};
