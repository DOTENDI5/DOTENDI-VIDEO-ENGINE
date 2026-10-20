// Prototype « Showreel en boucle » (référence 1 adaptée) : dessine l'état pur `showreelState(t)`. Aucune logique de
// chronologie ici. Le temps vient de la cadence de la composition : 30 i/s pour l'aperçu, 90 i/s pour le rendu en
// sous-images (flou de mouvement par tmix à l'export).
import React from "react";
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig } from "remotion";
import { pointsAttr, morphPoints } from "../../motion/fx/morph.ts";
import { encodeWav, synthesize, wavDataUrl } from "../../motion/fx/synth.ts";
import { motionFontFaces } from "../../motion/library.ts";
import { type Card, SR_BPM, SR_COLORS as C, SR_H, SR_SCENE_CHANGES, SR_SEC, SR_W, mixHex, showreelState } from "../../motion/presets/showreel-boucle.ts";
import { AssetFonts } from "../AutoEdit/AssetFonts.tsx";
import type { MediaBase } from "../AutoEdit/media.ts";

export type ShowreelBoucleProps = { media?: MediaBase };
const NO_SERVER: MediaBase = { project: "", builtin: "" };
const FONT = "Archivo, Arial, sans-serif";
const abs: React.CSSProperties = { position: "absolute" };

/** Bande-son calculée une seule fois par page (déterministe : identique dans l'aperçu et dans chaque onglet de rendu). */
let soundtrack: string | null = null;
const soundtrackUrl = () =>
  (soundtrack ??= wavDataUrl(
    encodeWav(
      synthesize({ bpm: SR_BPM, durationSec: SR_SEC, sampleRate: 44100, impacts: SR_SCENE_CHANGES, riser: [10, 12], bassRoots: [55, 43.65, 49, 41.2] }),
      44100,
    ),
  ));

const BAR_W = 96;
const BAR_GAP = 54;
const BAR_MAX = 330;
const SIDE_A = mixHex(C.nuit, C.noir, 0.45);
const SIDE_B = mixHex(C.nuit, C.blanc, 0.22);

/** Barre de données : face avant dans le plan de la carte, extrudée en colonne 3D (dessus + quatre côtés). */
const Bar: React.FC<{ x: number; h: number; depth: number }> = ({ x, h, depth }) => {
  const H = h * BAR_MAX;
  const side = (style: React.CSSProperties, color: string): React.CSSProperties => ({ ...abs, background: color, ...style });
  return (
    <div style={{ ...abs, left: x, bottom: 96, width: BAR_W, height: H, transformStyle: "preserve-3d" }}>
      <div style={side({ inset: 0 }, C.nuit)} />
      {depth > 0.5 ? (
        <>
          <div style={side({ left: 0, top: 0, width: BAR_W, height: depth, transformOrigin: "top", transform: "rotateX(90deg)" }, SIDE_A)} />
          <div style={side({ left: 0, top: H, width: BAR_W, height: depth, transformOrigin: "top", transform: "rotateX(90deg)" }, SIDE_A)} />
          <div style={side({ left: 0, top: 0, width: depth, height: H, transformOrigin: "left", transform: "rotateY(-90deg)" }, SIDE_B)} />
          <div style={side({ left: BAR_W, top: 0, width: depth, height: H, transformOrigin: "left", transform: "rotateY(-90deg)" }, SIDE_B)} />
          <div style={side({ inset: 0, transform: `translateZ(${depth}px)` }, C.nuit)} />
        </>
      ) : null}
    </div>
  );
};

const CardView: React.FC<{ c: Card }> = ({ c }) => {
  const content = c.w > 700;
  const bars = c.bars.length * BAR_W + (c.bars.length - 1) * BAR_GAP;
  return (
    <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: "50% 45%" }}>
      <div
        style={{
          ...abs, left: c.cx - c.w / 2, top: c.cy - c.h / 2, width: c.w, height: c.h, borderRadius: c.radius, background: c.color,
          transformStyle: "preserve-3d", transform: `rotateX(${c.rotX}deg) rotateZ(${c.rotZ}deg) scale(${c.scale})`,
          boxShadow: c.rotX < 1 ? "0 30px 80px rgba(5,7,13,0.25)" : undefined,
        }}
      >
        {content ? (
          <>
            <div style={{ ...abs, left: 70, top: 56, fontFamily: FONT, fontWeight: 700, fontSize: 44, color: C.nuit, transform: `scaleY(${c.label})`, transformOrigin: "bottom" }}>Vues</div>
            <div style={{ ...abs, right: 70, top: 50, padding: "6px 26px", borderRadius: 40, background: C.jaune, fontFamily: FONT, fontWeight: 800, fontSize: 40, color: C.nuit, transform: `scaleY(${c.label})`, transformOrigin: "bottom" }}>+{c.count} %</div>
            <div style={{ ...abs, left: (c.w - bars) / 2, right: 0, bottom: 0, top: 0, transformStyle: "preserve-3d" }}>
              {c.bars.map((b, i) => (
                <Bar key={i} x={i * (BAR_W + BAR_GAP)} h={b.h} depth={b.depth} />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const ShowreelBoucle: React.FC<ShowreelBoucleProps> = ({ media = NO_SERVER }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = showreelState(frame / fps);
  return (
    <AbsoluteFill style={{ background: s.bg, overflow: "hidden" }}>
      <AssetFonts faces={motionFontFaces(["Archivo"])} media={media} />
      <Audio src={soundtrackUrl()} />
      {s.card ? <CardView c={s.card} /> : null}
      {/* Lettres sous les formes : un balayage (le « O » qui s'ouvre) recouvre le mot au lieu de passer dessous. */}
      {s.glyphs.map((g) => (
        <div
          key={g.key}
          style={{
            ...abs, left: g.x - g.size * 0.6, top: g.baseline - g.size, width: g.size * 1.2, height: g.size, lineHeight: 1, textAlign: "center",
            fontFamily: FONT, fontWeight: 800, fontSize: g.size, color: s.glyphColor, transform: `scaleY(${g.scaleY})`, transformOrigin: "50% 100%",
          }}
        >
          {g.char}
        </div>
      ))}
      <svg width={SR_W} height={SR_H} viewBox={`0 0 ${SR_W} ${SR_H}`} style={{ ...abs, left: 0, top: 0 }} aria-hidden>
        {s.polys.map((p, i) => (
          <polygon key={i} points={pointsAttr(morphPoints(p.morph))} fill={p.color} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
