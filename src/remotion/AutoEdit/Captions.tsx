import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { fontIsAvailable, textLayers } from "../../editor/typography.ts";
import { waitForAssetFonts } from "./AssetFonts.tsx";
import { EditorialCaption } from "./EditorialCaption.tsx";
import { EmojiGlyph } from "./EmojiGlyph.tsx";
import { SAFE_ZONES, clampCaptionY, splitLines } from "../../editor/captions.ts";
import { clamp, ease } from "../../editor/math.ts";
import type { CaptionPage, CaptionSettings, CaptionWord, Theme } from "../../editor/types.ts";

const zoneFor = (w: number, h: number) => (h > w * 1.2 ? SAFE_ZONES.vertical : Math.abs(w - h) < 10 ? SAFE_ZONES.carre : SAFE_ZONES.horizontal);

/** Page affichée à l'instant t (recherche dichotomique : les pages sont triées). */
const pageAt = (pages: CaptionPage[], t: number) => {
  let lo = 0;
  let hi = pages.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (t < pages[mid].start) hi = mid - 1;
    else if (t >= pages[mid].end) lo = mid + 1;
    else return pages[mid];
  }
  return null;
};

/**
 * Attend que les polices soient prêtes avant de rendre l'image (delayRender), puis vérifie
 * qu'elles sont réellement disponibles. Une police absente est signalée dans le journal du
 * rendu (console) au lieu d'être silencieusement remplacée.
 */
const useFontCheck = (families: string[], weight: number) => {
  const key = families.join("|");
  const [handle] = useState(() => delayRender(`Vérification des polices ${key}`));
  useEffect(() => {
    const list = key.split("|").filter(Boolean);
    // Les polices des assets sont d'abord enregistrées (@font-face), sinon on les croirait absentes.
    waitForAssetFonts()
      .then(() => Promise.all(list.map((f) => document.fonts.load(`${weight} 48px "${f}"`, "Été « l’œil » 1 250 €").catch(() => []))))
      .then(() => {
        for (const f of list) if (!fontIsAvailable(f, weight)) console.warn(`Police indisponible au rendu : « ${f} » (police de secours utilisée).`);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [key, weight, handle]);
};

export const Captions: React.FC<{ pages: CaptionPage[]; s: CaptionSettings; theme: Theme }> = ({ pages, s, theme }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  useFontCheck([s.fontFamily, s.emphasisFontFamily].filter(Boolean), s.fontWeight);
  const page = pageAt(pages, t);
  if (!page) return null;

  // La taille de police est définie pour une largeur de 1080 px et suit la largeur de sortie.
  const scale = width / 1080;
  const fontSize = s.fontSizePx * scale;
  const zone = zoneFor(width, height);
  const lines = splitLines(page.words, s.maxCharsPerLine);
  const blockFraction = (lines.length * fontSize * 1.25) / height;
  const cy = clampCaptionY(s.positionY, zone, blockFraction) * height;
  const sidePad = Math.max(zone.left, zone.right) * width;

  if (s.style === "editorial") return <AbsoluteFill style={{ pointerEvents: "none" }}><EditorialCaption page={page} s={s} t={t} width={width} cy={cy} sidePad={sidePad} /></AbsoluteFill>;

  const pageIn = clamp((t - page.start) / 0.12);
  const pageOut = clamp((page.end - t) / 0.12);
  const animatedPage = s.style === "anime" || s.style === "motParMot" || s.style === "createur";
  const pageScale = animatedPage ? 0.85 + 0.15 * ease("spring", pageIn) : 1;
  const pageOpacity = s.style === "anime" ? Math.min(pageIn, pageOut) : 1;

  const wordColor = (w: CaptionWord) => {
    const spoken = t >= w.start;
    const current = t >= w.start && t < w.end;
    if ((s.style === "karaoke" || s.style === "bandeau" || s.style === "createur") && current) return s.highlightColor;
    if ((s.style === "motsCles" || s.style === "createur") && w.emphasis) return s.keywordColor;
    if (s.style === "karaoke" && !spoken) return `${s.textColor}`;
    return s.textColor;
  };

  const box = s.style === "bandeau";
  const stroke = s.strokePx * scale * (s.style === "createur" ? 1.4 : 1);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: sidePad,
          right: sidePad,
          top: cy,
          transform: `translateY(-50%) scale(${pageScale})`,
          opacity: pageOpacity,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: fontSize * 0.12,
        }}
      >
        {lines.map((line, li) => (
          <div
            key={li}
            style={{
              display: "flex",
              flexWrap: "nowrap",
              gap: fontSize * 0.28,
              padding: box ? `${fontSize * 0.08}px ${fontSize * 0.3}px` : 0,
              borderRadius: box ? fontSize * 0.18 : 0,
              background: box ? `${s.boxColor}E6` : "transparent",
              borderLeft: box ? `${Math.max(4, fontSize * 0.08)}px solid ${theme.colors.accent}` : undefined,
            }}
          >
            {line.map((w, wi) => {
              const current = t >= w.start && t < w.end;
              const visible = s.style !== "anime" || t >= w.start - 0.05;
              const pop = s.style === "createur" && current ? 1.12 : s.style === "karaoke" && current ? 1.06 : 1;
              const appear = s.style === "anime" ? ease("easeOut", clamp((t - w.start + 0.05) / 0.15)) : 1;
              // L'agrandissement ne doit pas manger l'espace entre les mots : marge compensatoire
              // (largeur estimée ≈ 0,62 × taille de police par caractère).
              const growth = ((pop - 1) * w.text.length * fontSize * 0.62) / 2;
              // Police distincte pour les mots-clés si demandée (ex. Glam Gloss).
              const family = w.emphasis && s.emphasisFontFamily ? s.emphasisFontFamily : s.fontFamily;
              const layers = textLayers({ ...s, strokePx: stroke / scale, shadowStrength: s.shadow ? s.shadowStrength : 0 }, wordColor(w), scale, box);
              const base: React.CSSProperties = {
                fontFamily: `"${family}", "Segoe UI", Arial, sans-serif`,
                fontWeight: s.fontWeight,
                fontSize,
                lineHeight: s.lineHeight ?? 1.15,
                letterSpacing: `${s.letterSpacingEm}em`,
                whiteSpace: "nowrap",
              };
              return (
                <span
                  key={wi}
                  style={{
                    position: "relative",
                    display: "inline-block",
                    opacity: visible ? appear : 0,
                    marginLeft: growth,
                    marginRight: growth,
                    transform: `translateY(${(1 - appear) * fontSize * 0.3}px) scale(${pop})`,
                  }}
                >
                  {/* Calque de contour / ombre / lueur sous le remplissage brillant (presets Gloss). */}
                  {layers.under ? (
                    <span aria-hidden style={{ ...base, ...layers.under, position: "absolute", left: 0, top: 0 } as React.CSSProperties}>
                      {w.text}
                    </span>
                  ) : null}
                  <span style={{ ...base, ...layers.fill, position: "relative" } as React.CSSProperties}>{w.text}</span>
                  {w.emoji ? <EmojiGlyph emoji={w.emoji} size={fontSize * 0.9} t={t} start={w.start} /> : null}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
