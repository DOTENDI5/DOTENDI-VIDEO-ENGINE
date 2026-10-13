import React from "react";
import { AbsoluteFill, Img, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { fallbackStack, readableOn, sceneEnvelope } from "../../editor/scenes.ts";
import type { PlannedScene, SceneStyle } from "../../editor/types.ts";
import { type MediaBase, mediaUrl } from "./media.ts";

type Ctx = { k: number; width: number; height: number; style: SceneStyle; scene: PlannedScene; t: number };

/** Apparition d'un élément : fondu, montée légère ou révélation par le bas. Immobile ensuite. */
const enterStyle = (scene: PlannedScene, reveal: number, k: number): React.CSSProperties => {
  if (scene.enter === "revelation") return { clipPath: `inset(0 0 ${(1 - reveal) * 100}% 0)`, transform: `translateY(${(1 - reveal) * 18 * k}px)` };
  if (scene.enter === "montee") return { opacity: reveal, transform: `translateY(${(1 - reveal) * 28 * k}px)` };
  return { opacity: reveal };
};

/** Ornements d'angle : fins, discrets, tracés une seule fois à l'entrée, jamais sur le texte. */
const Ornament: React.FC<Ctx & { draw: number }> = ({ k, width, height, style, draw }) => {
  const { accent, secondary } = style.palette;
  const m = 56 * k;
  const sw = 2.5 * k;
  switch (style.ornament) {
    case "lignes":
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <line x1={m} y1={m} x2={m + 150 * k * draw} y2={m} stroke={accent} strokeWidth={sw} />
          <line x1={m} y1={m} x2={m} y2={m + 90 * k * draw} stroke={accent} strokeWidth={sw} />
          <line x1={width - m} y1={height - m} x2={width - m - 150 * k * draw} y2={height - m} stroke={secondary} strokeWidth={sw} />
        </svg>
      );
    case "arcs": {
      const r1 = 170 * k;
      const r2 = 120 * k;
      const c1 = (Math.PI / 2) * r1;
      const c2 = (Math.PI / 2) * r2;
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }} fill="none">
          <path d={`M ${m} ${m + r1} A ${r1} ${r1} 0 0 1 ${m + r1} ${m}`} stroke={accent} strokeWidth={sw} strokeDasharray={c1} strokeDashoffset={c1 * (1 - draw)} />
          <path d={`M ${m + 28 * k} ${m + r1} A ${r1 - 28 * k} ${r1 - 28 * k} 0 0 1 ${m + r1} ${m + 28 * k}`} stroke={secondary} strokeWidth={sw * 0.6} opacity={0.6} strokeDasharray={c1} strokeDashoffset={c1 * (1 - draw)} />
          <path d={`M ${width - m} ${height - m - r2} A ${r2} ${r2} 0 0 1 ${width - m - r2} ${height - m}`} stroke={accent} strokeWidth={sw} strokeDasharray={c2} strokeDashoffset={c2 * (1 - draw)} />
        </svg>
      );
    }
    case "blocs":
      return (
        <>
          <div style={{ position: "absolute", top: m, right: m, width: 96 * k * draw, height: 16 * k, background: accent }} />
          <div style={{ position: "absolute", top: m + 26 * k, right: m, width: 48 * k * draw, height: 16 * k, background: secondary }} />
          <div style={{ position: "absolute", bottom: m, left: m, width: 70 * k, height: 70 * k, border: `${sw}px solid ${secondary}`, opacity: draw }} />
        </>
      );
    case "cadre": {
      const L = 90 * k * draw;
      const corner = (x: number, y: number, dx: number, dy: number, key: string) => (
        <g key={key} stroke={accent} strokeWidth={sw}>
          <line x1={x} y1={y} x2={x + dx * L} y2={y} />
          <line x1={x} y1={y} x2={x} y2={y + dy * L} />
        </g>
      );
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {corner(m, m, 1, 1, "a")}
          {corner(width - m, m, -1, 1, "b")}
          {corner(m, height - m, 1, -1, "c")}
          {corner(width - m, height - m, -1, -1, "d")}
        </svg>
      );
    }
    default:
      return null; // « frise » est dessinée par la mise en page des étapes ; « aucun » : rien
  }
};

const Title: React.FC<Ctx & { size: number; reveal: number; color?: string }> = ({ scene, style, k, size, reveal, color }) => (
  <div
    style={{
      fontFamily: fallbackStack(style.titleFont),
      fontWeight: style.titleWeight,
      fontSize: size,
      lineHeight: 1.08,
      letterSpacing: style.uppercaseTitle ? "0.01em" : "-0.01em",
      textTransform: style.uppercaseTitle ? "uppercase" : "none",
      color: color ?? style.palette.text,
      textAlign: style.align === "centre" ? "center" : "left",
      textWrap: "balance",
      ...enterStyle(scene, reveal, k),
    }}
  >
    {scene.title}
  </div>
);

const Subtitle: React.FC<Ctx & { reveal: number }> = ({ scene, style, k, reveal }) =>
  scene.subtitle ? (
    <div style={{ fontFamily: fallbackStack(style.bodyFont), fontWeight: style.bodyWeight, fontSize: 38 * k, lineHeight: 1.3, color: readableOn(style.palette.secondary, style.palette.background, style.palette.text), marginTop: 26 * k, textAlign: style.align === "centre" ? "center" : "left", opacity: reveal, transform: `translateY(${(1 - reveal) * 14 * k}px)` }}>
      {scene.subtitle}
    </div>
  ) : null;

/** Filet d'accent sous le titre : la seule touche de couleur vive de la composition. */
const Rule: React.FC<Ctx & { reveal: number }> = ({ style, k, reveal }) => (
  <div style={{ width: 84 * k * reveal, height: 5 * k, background: style.palette.accent, marginTop: 30 * k, marginLeft: style.align === "centre" ? "auto" : 0, marginRight: style.align === "centre" ? "auto" : 0 }} />
);

/** Taille du titre selon sa longueur : un mot domine, une phrase reste lisible. */
const titleSize = (scene: PlannedScene, k: number) => {
  const n = scene.title.length;
  if (scene.layout === "motCle" || scene.style.preset === "typoDynamique") return (n <= 12 ? 170 : n <= 24 ? 120 : 90) * k;
  if (scene.layout === "chiffre") return (n <= 6 ? 230 : 150) * k;
  return (n <= 14 ? 104 : n <= 32 ? 84 : 68) * k;
};

const FullScene: React.FC<Ctx & { media: MediaBase }> = (c) => {
  const { scene, style, k, width, height, t, media } = c;
  const env = (i: number) => sceneEnvelope(t, scene.duration, scene.enter, scene.exit, i).reveal;
  const pad = Math.max(72 * k, width * 0.09);
  const centre = style.align === "centre";
  let body: React.ReactNode;
  if (scene.layout === "etapes") {
    const items = scene.items.length ? scene.items : [scene.title];
    const line = env(0);
    body = (
      <div>
        {scene.subtitle ? <div style={{ fontFamily: fallbackStack(style.bodyFont), fontSize: 36 * k, color: readableOn(style.palette.secondary, style.palette.background, style.palette.text), marginBottom: 40 * k, opacity: env(0) }}>{scene.subtitle}</div> : null}
        <div style={{ position: "relative", paddingLeft: 56 * k }}>
          <div style={{ position: "absolute", left: 12 * k, top: 18 * k, width: 3 * k, height: `calc(${line * 100}% - ${36 * k}px)`, background: style.palette.secondary }} />
          {items.map((it, i) => {
            const r = env(i + 1);
            return (
              <div key={i} style={{ position: "relative", marginBottom: 46 * k, opacity: r, transform: `translateX(${(1 - r) * 20 * k}px)` }}>
                <div style={{ position: "absolute", left: -56 * k + 2 * k, top: 14 * k, width: 24 * k, height: 24 * k, borderRadius: "50%", background: i === items.length - 1 ? style.palette.accent : style.palette.background, border: `${3 * k}px solid ${style.palette.accent}` }} />
                <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: style.titleWeight, fontSize: (it.length <= 10 ? 72 : 52) * k, color: style.palette.text, lineHeight: 1.15 }}>{it}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  } else {
    const isNumber = scene.layout === "chiffre";
    body = (
      <div>
        {scene.layout === "carte" && scene.media ? (
          <div style={{ display: "flex", justifyContent: centre ? "center" : "flex-start", marginBottom: 56 * k, opacity: env(0) }}>
            <Img src={mediaUrl(media, scene.media)} style={{ maxWidth: width - 2 * pad, maxHeight: height * 0.32, objectFit: "contain" }} />
          </div>
        ) : null}
        <Title {...c} size={titleSize(scene, k)} reveal={env(scene.layout === "carte" && scene.media ? 1 : 0)} color={isNumber ? style.palette.accent : undefined} />
        {style.ornament !== "aucun" && !isNumber ? <Rule {...c} reveal={env(1)} /> : null}
        <Subtitle {...c} reveal={env(2)} />
      </div>
    );
  }
  return (
    <AbsoluteFill style={{ background: style.palette.background }}>
      <Ornament {...c} draw={env(0)} />
      {/* Zone de composition : à l'écart de la bande des sous-titres encore visibles (jamais de texte superposé). */}
      <AbsoluteFill
        style={{
          padding: pad,
          paddingBottom: scene.captionsBand && scene.captionsBand.top >= 0.5 ? height * (1 - scene.captionsBand.top) + 40 * k : pad,
          paddingTop: scene.captionsBand && scene.captionsBand.top < 0.5 ? height * scene.captionsBand.bottom + 40 * k : pad,
          justifyContent: "center",
          alignItems: centre ? "center" : "stretch",
        }}
      >
        <div style={{ width: "100%", maxWidth: centre ? width * 0.86 : undefined, marginTop: centre ? 0 : -height * 0.04 }}>{body}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Bandeau de nom : le visage reste visible ; placé du côté opposé aux sous-titres. */
const NameBand: React.FC<Ctx & { captionsY: number }> = (c) => {
  const { scene, style, k, width, height, t, captionsY } = c;
  const reveal = sceneEnvelope(t, scene.duration, scene.enter, scene.exit, 0).reveal;
  const top = captionsY > 0.5 ? height * 0.1 : height * 0.74;
  return (
    <div style={{ position: "absolute", left: width * 0.07, top, display: "flex", alignItems: "stretch", maxWidth: width * 0.86, clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}>
      <div style={{ width: 8 * k, background: style.palette.accent }} />
      <div style={{ background: style.palette.background, padding: `${18 * k}px ${30 * k}px` }}>
        <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: style.titleWeight, fontSize: 58 * k, color: style.palette.text, lineHeight: 1.1 }}>{scene.title}</div>
        {scene.subtitle ? <div style={{ fontFamily: fallbackStack(style.bodyFont), fontSize: 30 * k, color: readableOn(style.palette.secondary, style.palette.background, style.palette.text), marginTop: 6 * k }}>{scene.subtitle}</div> : null}
      </div>
    </div>
  );
};

const SceneView: React.FC<{ scene: PlannedScene; media: MediaBase; captionsY: number }> = ({ scene, media, captionsY }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const k = Math.min(width, height) / 1080;
  const { opacity } = sceneEnvelope(t, scene.duration, scene.enter, scene.exit);
  const c: Ctx = { k, width, height, style: scene.style, scene, t };
  return <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>{scene.fullScreen ? <FullScene {...c} media={media} /> : <NameBand {...c} captionsY={captionsY} />}</AbsoluteFill>;
};

/**
 * Scènes graphiques : calque opaque au-dessus de la vidéo, qui continue dessous (la voix n'est
 * jamais interrompue). Placement et durées viennent du plan : identiques à l'aperçu et à l'export.
 */
export const ScenesLayer: React.FC<{ scenes: PlannedScene[]; media: MediaBase; captionsY: number }> = ({ scenes, media, captionsY }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {scenes.map((s) => (
        <Sequence key={s.id} from={Math.round(s.start * fps)} durationInFrames={Math.max(1, Math.round(s.duration * fps))} layout="none">
          <SceneView scene={s} media={media} captionsY={captionsY} />
        </Sequence>
      ))}
    </>
  );
};
