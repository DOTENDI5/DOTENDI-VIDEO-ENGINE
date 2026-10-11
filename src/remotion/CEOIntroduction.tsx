import React from "react";
import { loadFont } from "@remotion/google-fonts/Knewave";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const { fontFamily: knewave } = loadFont("normal", { subsets: ["latin"] });

const GREEN = "#76B900";
const INK = "#101712";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

const seeded = (index: number) => (Math.sin(index * 91.17) + 1) / 2;

const NoiseField: React.FC = () => (
  <AbsoluteFill
    style={{
      opacity: 0.16,
      backgroundImage: `radial-gradient(circle at 22% 20%, rgba(118,185,0,.18), transparent 34%), radial-gradient(circle at 78% 72%, rgba(16,23,18,.12), transparent 35%), repeating-radial-gradient(circle at 50% 50%, transparent 0 3px, rgba(16,23,18,.06) 4px 5px)`,
      mixBlendMode: "multiply",
    }}
  />
);

const DataStreams: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden", opacity: 0.28 }}>
      {Array.from({ length: 34 }, (_, index) => {
        const left = 2 + seeded(index) * 96;
        const length = 70 + seeded(index + 3) * 180;
        const speed = 0.8 + seeded(index + 8) * 1.4;
        const y = ((frame * speed * 8 + seeded(index + 11) * 1500) % 1450) - 220;
        return (
          <div key={index} style={{ position: "absolute", left: `${left}%`, top: y, width: 1 + (index % 3), height: length, background: `linear-gradient(180deg, transparent, ${GREEN}, transparent)`, boxShadow: `0 0 12px ${GREEN}` }}>
            {index % 2 === 0 && <span style={{ position: "absolute", top: 12, left: 7, color: GREEN, fontFamily: MONO, fontSize: 13, writingMode: "vertical-rl", whiteSpace: "nowrap" }}>01 10 11 00 01</span>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const TechRings: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", right: 180, top: 110, width: 700, height: 700, opacity: 0.6, rotate: `${frame * 0.35}deg` }}>
      {[0, 1, 2].map((index) => (
        <div key={index} style={{ position: "absolute", inset: index * 56, border: `${index === 1 ? 3 : 2}px dashed ${GREEN}`, borderRadius: "50%", opacity: 0.65 - index * 0.12, rotate: `${index % 2 ? -frame * 0.8 : frame * 0.55}deg` }} />
      ))}
      <div style={{ position: "absolute", inset: 294, borderRadius: "50%", background: GREEN, boxShadow: `0 0 50px ${GREEN}`, opacity: 0.35 }} />
    </div>
  );
};

const Particles: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 20 }, (_, index) => {
        const x = seeded(index + 20) * 100;
        const y = seeded(index + 30) * 100;
        const size = 8 + (index % 4) * 5;
        const drift = Math.sin(frame * 0.035 + index) * 18;
        return <div key={index} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: size, height: size, border: `2px solid ${GREEN}`, opacity: 0.25 + (index % 3) * 0.12, rotate: `${frame * (index % 2 ? 0.8 : -0.5)}deg`, translate: `${drift}px ${Math.cos(frame * 0.03 + index) * 12}px`, clipPath: index % 2 ? "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" : "polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0 50%)" }} />;
      })}
    </AbsoluteFill>
  );
};

const CornerBrackets: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24], [0, 1], clamp);
  const size = 76 + Math.sin(frame * 0.05) * 5;
  return (
    <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 52, top: 52, width: size, height: size, borderLeft: `3px solid ${GREEN}`, borderTop: `3px solid ${GREEN}` }} />
      <div style={{ position: "absolute", right: 52, bottom: 52, width: size, height: size, borderRight: `3px solid ${GREEN}`, borderBottom: `3px solid ${GREEN}` }} />
      <div style={{ position: "absolute", right: 52, top: 52, width: size * 0.55, height: 3, background: GREEN }} />
    </AbsoluteFill>
  );
};

const HudPanel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame: frame - 52, fps, config: { damping: 20, stiffness: 120 } });
  const textEntrance = spring({ frame: frame - 65, fps, config: { damping: 18, stiffness: 150 } });
  return (
    <div style={{ position: "absolute", left: 90, top: 540, width: 660, minHeight: 250, padding: "32px 42px", color: "white", background: "rgba(13, 35, 8, .82)", border: `1px solid rgba(118,185,0,.6)`, clipPath: "polygon(0 0, 94% 0, 100% 18%, 100% 100%, 6% 100%, 0 82%)", opacity: entrance, translate: `${interpolate(entrance, [0, 1], [-600, 0])}px 0`, boxShadow: `18px 18px 0 rgba(118,185,0,.08), 0 0 45px rgba(118,185,0,.18)` }}>
      <div style={{ color: GREEN, fontFamily: MONO, fontSize: 18, letterSpacing: 4, opacity: textEntrance }}>IDENTITY // 001</div>
      <div style={{ marginTop: 16, fontFamily: MONO, fontSize: 38, fontWeight: 700, letterSpacing: 1, opacity: textEntrance }}>CEO &amp; CO-FOUNDER</div>
      <div style={{ width: 180, height: 4, margin: "20px 0", background: GREEN, opacity: textEntrance }} />
      <div style={{ color: "#d9ead0", fontFamily: MONO, fontSize: 20, lineHeight: 1.55, opacity: textEntrance }}>NVIDIA / COMPUTE / VISION<br />BUILDING THE FUTURE OF ACCELERATED COMPUTING</div>
    </div>
  );
};

const PortraitArt: React.FC = () => (
  <svg viewBox="0 0 800 1000" style={{ position: "absolute", inset: 35, width: "calc(100% - 70px)", height: "calc(100% - 70px)", clipPath: "polygon(28% 0, 80% 5%, 100% 24%, 90% 100%, 20% 92%, 0 35%)" }}>
    <defs>
      <linearGradient id="portrait-jacket" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#172c0d" /><stop offset="1" stopColor="#050805" /></linearGradient>
      <linearGradient id="portrait-skin" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#c79b7b" /><stop offset="1" stopColor="#795442" /></linearGradient>
    </defs>
    <rect width="800" height="1000" fill="rgba(118,185,0,.08)" />
    <path fill="url(#portrait-jacket)" d="M85 1000c12-220 55-342 193-410h246c142 68 183 190 191 410H85Z" />
    <path fill="#080c08" d="M278 555h245l-38 190-84 77-87-77-36-190Z" />
    <path fill="url(#portrait-skin)" d="M280 270c7-145 76-211 145-211 91 0 149 83 142 214-7 146-67 238-143 238-76 0-151-95-144-241Z" />
    <path fill="#111711" d="M276 279c-35-128 23-260 152-260 111 0 173 89 144 244-26-51-63-83-118-106-54 47-111 70-178 122Z" />
    <path fill="#38251e" d="M328 322c21 10 38 10 56 0v22c-19 13-38 13-56 0v-22Zm99 0c19 10 36 10 55 0v22c-18 13-37 13-55 0v-22Z" />
    <path fill="#101710" d="M352 422c40 28 80 28 120 0-8 62-114 62-120 0Z" />
    <path fill="none" stroke={GREEN} strokeWidth="7" d="M350 655 400 730 450 655M400 730v270M130 924l158-145M670 924 512 779" />
    <path fill={GREEN} opacity=".75" d="M680 140h75v8h-75zM680 165h44v8h-44zM57 400h85v8H57z" />
  </svg>
);

const JensenCutout: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame: frame - 40, fps, config: { damping: 14, stiffness: 105, mass: 0.8 } });
  const float = Math.sin((frame - 40) * 0.06) * 14;
  const glitch = frame > 40 && frame % 97 < 5;
  return (
    <div style={{ position: "absolute", right: 75, top: 105, width: 780, height: 850, opacity: entrance, scale: interpolate(entrance, [0, 1], [0.3, 1]), translate: `0 ${float}px`, skew: glitch ? "-4deg" : "0deg", filter: glitch ? "hue-rotate(90deg) saturate(2) contrast(1.5)" : "none" }}>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(140deg, transparent 28%, ${GREEN} 28.5%, transparent 29%), linear-gradient(320deg, transparent 43%, rgba(118,185,0,.36) 43.5%, transparent 44%)`, clipPath: "polygon(28% 0, 83% 4%, 100% 22%, 90% 100%, 20% 92%, 0 35%)", opacity: 0.8 }} />
      <PortraitArt />
      <div style={{ position: "absolute", inset: 35, background: `linear-gradient(90deg, transparent 45%, ${GREEN} 45.4%, transparent 46%), linear-gradient(0deg, transparent 72%, rgba(118,185,0,.45) 72.4%, transparent 73%)`, clipPath: "polygon(28% 0, 80% 5%, 100% 24%, 90% 100%, 20% 92%, 0 35%)", mixBlendMode: "screen" }} />
    </div>
  );
};

export const CEOIntroduction: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleIn = spring({ frame, fps, config: { damping: 12, stiffness: 120, mass: 0.7 } });
  const scanner = interpolate(frame % 150, [0, 150], [-80, 2000]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff", color: INK, overflow: "hidden" }}>
      <NoiseField />
      <DataStreams />
      <TechRings />
      <Particles />
      <div style={{ position: "absolute", top: 80, left: 0, right: 0, textAlign: "center", fontFamily: knewave, fontSize: 142, lineHeight: 1, letterSpacing: 2, color: GREEN, scale: interpolate(titleIn, [0, 1], [3, 1], clamp), opacity: titleIn, textShadow: "10px 12px 0 rgba(118,185,0,.1)" }}>JENSEN HUANG</div>
      <div style={{ position: "absolute", top: 274, left: 0, right: 0, textAlign: "center", fontFamily: MONO, fontSize: 20, letterSpacing: 9, color: INK, opacity: interpolate(frame, [18, 40], [0, 0.72], clamp) }}>VISIONARY // ENGINEER // OPERATOR</div>
      <JensenCutout />
      <HudPanel />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: scanner, width: 4, background: GREEN, boxShadow: `0 0 26px 8px rgba(118,185,0,.45)`, opacity: 0.75 }} />
      <CornerBrackets />
      <div style={{ position: "absolute", left: 90, bottom: 70, fontFamily: MONO, fontSize: 15, letterSpacing: 3, color: "rgba(16,23,18,.65)" }}>NVIDIA / FUTURE COMPUTING / 2024</div>
    </AbsoluteFill>
  );
};