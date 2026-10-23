// Sous-titres « éditorial » (style des références de montage DR STUDIO) : petits mots en romain, mot clé très
// grand dans la police d'accent (Cinzel), mot suivant en italique qui chevauche le mot clé. Chaque mot n'apparaît
// qu'au moment où il est prononcé ; le mot clé arrive avec une frappe (échelle + flou qui se résorbent).
import React from "react";
import { clamp, ease } from "../../editor/math.ts";
import { editorialParts } from "../../editor/captions.ts";
import type { CaptionPage, CaptionSettings, CaptionWord } from "../../editor/types.ts";

/** Largeur moyenne d'une capitale Cinzel (em) : ajuste la taille du mot clé à la largeur disponible. */
const CINZEL_CAP_EM = 0.78;

export const EditorialCaption: React.FC<{ page: CaptionPage; s: CaptionSettings; t: number; width: number; cy: number; sidePad: number }> = ({ page, s, t, width, cy, sidePad }) => {
  const scale = width / 1080;
  const base = s.fontSizePx * scale;
  const { before, key, after } = editorialParts(page.words);
  const avail = width - 2 * sidePad;
  const shadow = `0 ${3 * scale}px ${14 * scale}px rgba(0,0,0,0.55), 0 ${1 * scale}px ${3 * scale}px rgba(0,0,0,0.6)`;
  // Apparition d'un mot : 0 avant son début, 1 après 0,16 s.
  const appear = (w: CaptionWord) => ease("easeOut", clamp((t - w.start + 0.02) / 0.16));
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
        return (
          <span key={i} style={{ ...style, display: "inline-block", opacity: a, transform: `translateY(${(1 - a) * rise}px)` }}>
            {w.text}
          </span>
        );
      })}
    </span>
  );

  if (!key) {
    // Page sans mot clé : une ligne sobre, plus petite.
    return (
      <div style={{ position: "absolute", left: sidePad, right: sidePad, top: cy, transform: "translateY(-50%)", display: "flex", justifyContent: "center" }}>
        {words(page.words, roman(base * 0.82), base * 0.25)}
      </div>
    );
  }
  const keyText = key.text.replace(/[.,;:!?]+$/, "");
  const keySize = Math.min(base * 1.55, (avail * 0.96) / Math.max(1, [...keyText].length * CINZEL_CAP_EM));
  const k = appear(key);
  const punch = ease("easeOut", clamp((t - key.start) / 0.22));
  return (
    <div style={{ position: "absolute", left: sidePad, right: sidePad, top: cy, transform: "translateY(-50%)", display: "flex", flexDirection: "column", alignItems: "center" }}>
      {before.length ? <div style={{ marginBottom: keySize * 0.06 }}>{words(before, roman(base * 0.62), base * 0.2)}</div> : null}
      <div
        style={{
          fontFamily: `"${s.emphasisFontFamily || s.fontFamily}", Georgia, serif`,
          fontWeight: 700,
          fontSize: keySize,
          lineHeight: 0.95,
          color: s.keywordColor,
          textShadow: shadow,
          whiteSpace: "nowrap",
          opacity: k,
          transform: `scale(${1.22 - 0.22 * punch})`,
          filter: punch < 1 ? `blur(${(1 - punch) * 6 * scale}px)` : undefined,
        }}
      >
        {keyText}
      </div>
      {after.length ? (
        <div style={{ marginTop: -keySize * 0.3, marginLeft: keySize * 0.6 }}>
          {words(after, { ...roman(Math.max(base * 0.8, keySize * 0.5)), fontStyle: "italic", fontWeight: 600 }, base * 0.3)}
        </div>
      ) : null}
    </div>
  );
};
