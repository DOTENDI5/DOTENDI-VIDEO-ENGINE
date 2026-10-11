import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, ease } from "../../editor/math.ts";
import type { EffectEvent, Theme } from "../../editor/types.ts";

const progressOf = (e: EffectEvent, t: number) => clamp((t - e.start) / Math.max(0.001, e.duration));

/** Calques graphiques au-dessus de la vidéo (le shake et le flou agissent sur la caméra). */
export const EffectsLayer: React.FC<{ effects: EffectEvent[]; theme: Theme; fades: { inSec: number; outSec: number } }> = ({ effects, theme, fades }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const k = width / 1080;
  const active = effects.filter((e) => t >= e.start && t < e.start + e.duration);

  const fadeBlack = Math.max(fades.inSec > 0 ? 1 - clamp(t / fades.inSec) : 0, fades.outSec > 0 ? 1 - clamp((total - t) / fades.outSec) : 0);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {active.map((e) => {
        const u = progressOf(e, t);
        const x = (e.x ?? 0.5) * width;
        const y = (e.y ?? 0.3) * height;
        switch (e.kind) {
          case "flash":
            return <AbsoluteFill key={e.id} style={{ background: "#fff", opacity: e.intensity * (1 - u) }} />;
          case "fondu":
            return <AbsoluteFill key={e.id} style={{ background: "#000", opacity: e.intensity * Math.sin(Math.PI * u) }} />;
          case "carteTitre": {
            const inK = ease("easeOut", clamp(u / 0.15));
            const outK = ease("easeIn", clamp((u - 0.85) / 0.15));
            return (
              <div key={e.id} style={{ position: "absolute", left: 0.08 * width, right: 0.08 * width, top: y, transform: `translateX(${(-1 + inK + outK) * width}px)`, background: `${theme.colors.background}EE`, borderLeft: `${10 * k}px solid ${theme.colors.accent}`, borderRadius: 18 * k, padding: `${26 * k}px ${34 * k}px`, color: theme.colors.text, fontFamily: `"${theme.fonts.title}", "Segoe UI", sans-serif`, fontWeight: 800, fontSize: 52 * k, lineHeight: 1.15, boxShadow: `0 ${12 * k}px ${40 * k}px rgba(0,0,0,.45)` }}>
                {e.text ?? ""}
              </div>
            );
          }
          case "cercle": {
            const r = 120 * k * (0.6 + e.intensity * 0.4);
            const c = 2 * Math.PI * r;
            return (
              <svg key={e.id} width={width} height={height} style={{ position: "absolute", inset: 0 }}>
                <circle cx={x} cy={y} r={r} fill="none" stroke={theme.colors.accent} strokeWidth={10 * k} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - ease("easeOut", clamp(u / 0.35)))} transform={`rotate(-90 ${x} ${y})`} />
              </svg>
            );
          }
          case "soulignement":
            return <div key={e.id} style={{ position: "absolute", left: x - 220 * k, top: y, height: 12 * k, width: 440 * k * ease("easeOut", clamp(u / 0.3)), background: theme.colors.accent, borderRadius: 6 * k }} />;
          case "fleche": {
            const slide = (1 - ease("spring", clamp(u / 0.4))) * 120 * k;
            return (
              <svg key={e.id} width={width} height={height} style={{ position: "absolute", inset: 0 }}>
                <g transform={`translate(${x - 40 * k - slide} ${y}) scale(${k})`} fill={theme.colors.accent}>
                  <rect x={-150} y={-12} width={120} height={24} rx={8} />
                  <polygon points="-40,-40 20,0 -40,40" />
                </g>
              </svg>
            );
          }
          case "compteur": {
            const v = Math.round((e.value ?? 100) * ease("easeOut", clamp(u / 0.7)));
            return (
              <div key={e.id} style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", color: theme.colors.accent, fontFamily: `"${theme.fonts.title}", sans-serif`, fontWeight: 900, fontSize: 140 * k, WebkitTextStroke: `${6 * k}px #000`, paintOrder: "stroke fill" }}>
                {v.toLocaleString("fr-FR")}
                {e.text ? <span style={{ fontSize: 60 * k, color: theme.colors.text }}> {e.text}</span> : null}
              </div>
            );
          }
          case "emoji": {
            const s = ease("spring", clamp(u / 0.3)) * (1 - ease("easeIn", clamp((u - 0.8) / 0.2)));
            return <div key={e.id} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${s})`, fontSize: 160 * k }}>{e.text ?? "🔥"}</div>;
          }
          case "barreProgression":
            return <div key={e.id} style={{ position: "absolute", left: 0, top: 0, height: 8 * k, width: `${(t / total) * 100}%`, background: theme.colors.accent }} />;
          case "impact":
            // Flash bref ; la secousse est appliquée à la caméra et le son par le moteur SFX.
            return <AbsoluteFill key={e.id} style={{ background: theme.colors.accent, opacity: 0.35 * e.intensity * Math.max(0, 1 - u * 4) }} />;
          case "encadre": {
            const w = 520 * k;
            const h = 300 * k;
            const draw = ease("easeOut", clamp(u / 0.3));
            return (
              <svg key={e.id} width={width} height={height} style={{ position: "absolute", inset: 0 }}>
                <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={24 * k} fill="none" stroke={theme.colors.accent} strokeWidth={9 * k} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
              </svg>
            );
          }
          case "texteAnime": {
            const s = ease("spring", clamp(u / 0.25));
            const out = 1 - ease("easeIn", clamp((u - 0.85) / 0.15));
            return (
              <div key={e.id} style={{ position: "absolute", left: 0.08 * width, right: 0.08 * width, top: y, textAlign: "center", transform: `translateY(-50%) scale(${s})`, opacity: out, fontFamily: `"${theme.fonts.title}", "Arial Black", sans-serif`, fontWeight: 900, fontSize: 110 * k, lineHeight: 1.05, color: theme.colors.text, WebkitTextStroke: `${7 * k}px #000`, paintOrder: "stroke fill", textShadow: `0 ${6 * k}px ${24 * k}px ${theme.colors.shadow}` }}>
                {e.text ?? ""}
              </div>
            );
          }
          case "graphique": {
            const values = e.values?.length ? e.values : [30, 55, 80];
            const max = Math.max(...values, 1);
            const barW = (0.7 * width) / values.length;
            const grow = ease("easeOut", clamp(u / 0.4));
            return (
              <div key={e.id} style={{ position: "absolute", left: 0.1 * width, width: 0.8 * width, top: y - 220 * k, height: 440 * k, background: `${theme.colors.background}E6`, borderRadius: 24 * k, padding: 30 * k, display: "flex", alignItems: "flex-end", justifyContent: "space-around" }}>
                {values.map((v, i) => (
                  <div key={i} style={{ width: barW * 0.6, height: `${(v / max) * 85 * grow}%`, background: i === values.length - 1 ? theme.colors.accent : theme.colors.accent2, borderRadius: 10 * k, position: "relative" }}>
                    <span style={{ position: "absolute", top: -50 * k, left: 0, right: 0, textAlign: "center", color: theme.colors.text, fontFamily: `"${theme.fonts.title}", sans-serif`, fontWeight: 800, fontSize: 36 * k, opacity: grow }}>{Math.round(v * grow)}</span>
                  </div>
                ))}
              </div>
            );
          }
          default:
            return null; // shake et flou : appliqués à la caméra
        }
      })}
      {fadeBlack > 0 ? <AbsoluteFill style={{ background: "#000", opacity: fadeBlack }} /> : null}
    </AbsoluteFill>
  );
};
