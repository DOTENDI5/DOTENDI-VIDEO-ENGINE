import { loadFont as loadCinzel } from "@remotion/google-fonts/Cinzel";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { staticFile } from "remotion";
import type { DrStudioProject } from "../../types/dr-studio";

loadCinzel("normal", {
  subsets: ["latin"],
  weights: ["600", "700"],
});
loadInter("normal", {
  subsets: ["latin"],
  weights: ["300", "400"],
});

const GOLD = "#f2c34d";
const CREAM = "#f4f0e4";
const MUTED = "#8891c2";
const NAVY = "#070b1f";
const CHART_NAVY = "#0d1230";
const GREEN = "#7fce9c";
const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

const fade = (frame: number, start: number, end: number) =>
  interpolate(frame, [start, end], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });

const Grid = ({ opacity = 0.04 }: { opacity?: number }) => (
  <div style={{ position: "absolute", inset: 0, opacity, backgroundImage: `linear-gradient(${GOLD} 1px, transparent 1px), linear-gradient(90deg, ${GOLD} 1px, transparent 1px)`, backgroundSize: "108px 108px" }} />
);

const SceneOne = ({ frame }: { frame: number }) => {
  const line = spring({ frame: frame - 15, fps: 30, config: { damping: 200 } });
  const subtitleOpacity = fade(frame, 50, 80);
  const letters = "DR STUDIO".split("");

  return (
    <AbsoluteFill style={{ backgroundColor: NAVY, opacity: interpolate(frame, [0, 15, 78, 90], [0, 1, 1, 0], clamp) }}>
      <Grid />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: `${interpolate(line, [0, 1], [0, 52], clamp)}px`, height: 2, backgroundColor: GOLD, marginBottom: 34, boxShadow: `0 0 18px ${GOLD}` }} />
        <div style={{ display: "flex", color: CREAM, fontFamily: "Cinzel, serif", fontSize: 74, fontWeight: 900, letterSpacing: "0.02em", filter: `drop-shadow(0 0 20px rgba(242,195,77,0.5))` }}>
          {letters.map((letter, index) => (
            <span key={`${letter}-${index}`} style={{ opacity: fade(frame, 30 + index * 2, 38 + index * 2), translate: `0 ${interpolate(frame, [30 + index * 2, 38 + index * 2], [16, 0], clamp)}px` }}>{letter === " " ? "\u00a0" : letter}</span>
          ))}
        </div>
        <div style={{ marginTop: 20, color: MUTED, fontFamily: "Inter, sans-serif", fontSize: 18, fontWeight: 300, letterSpacing: "0.15em", opacity: subtitleOpacity, translate: `0 ${interpolate(frame, [50, 80], [8, 0], clamp)}px` }}>DOTENDI™</div>
      </div>
    </AbsoluteFill>
  );
};

const Particles = ({ frame }: { frame: number }) => (
  <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
    {Array.from({ length: 42 }, (_, index) => {
      const slowNoise = Math.sin(frame * 0.012 + index * 2.17) * 18 + Math.sin(frame * 0.006 + index * 0.71) * 12;
      const x = (index * 29.7 + slowNoise + 110) % 110;
      const y = (index * 47.3 + Math.cos(frame * 0.01 + index) * 14 + 110) % 110;
      const size = index % 5 === 0 ? 5 : 2;
      return <span key={index} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: size, height: size, borderRadius: "50%", backgroundColor: GOLD, boxShadow: `0 0 14px ${GOLD}`, opacity: 0.2 + (index % 4) * 0.12 }} />;
    })}
  </div>
);

const SceneTwo = ({ frame }: { frame: number }) => {
  const count = Math.round(interpolate(frame, [90, 150], [0, 76800], { ...clamp, easing: Easing.out(Easing.quad) }));
  const flash = interpolate(frame, [90, 95, 100], [0, 0.6, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: NAVY, opacity: interpolate(frame, [90, 95, 168, 180], [0, 1, 1, 0], clamp), filter: `blur(${interpolate(frame, [168, 180], [0, 8], clamp)}px)` }}>
      <Particles frame={frame} />
      <div style={{ position: "absolute", inset: 0, backgroundColor: "white", opacity: flash }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: GOLD, fontFamily: "Cinzel, serif", fontSize: 120, fontWeight: 700, lineHeight: 1 }}>{count.toLocaleString("fr-FR")}</div>
        <div style={{ marginTop: 22, color: MUTED, fontFamily: "Inter, sans-serif", fontSize: 22, fontWeight: 400, letterSpacing: "0.2em" }}>VUES</div>
        <div style={{ marginTop: 32, color: GREEN, fontFamily: "Inter, sans-serif", fontSize: 18, opacity: fade(frame, 160, 175), translate: `0 ${interpolate(frame, [160, 175], [10, 0], clamp)}px` }}>+ 1930 % sur l'année</div>
      </div>
    </AbsoluteFill>
  );
};

const chartData = [
  { label: "FOLLOWERS", value: 2429, color: GOLD },
  { label: "VUES", value: 230900, color: "#ffd86d" },
  { label: "J’AIME", value: 6800, color: "#c29e48" },
  { label: "PARTAGES", value: 981, color: CREAM },
];

const SceneThree = ({ frame }: { frame: number }) => {
  const max = 230900;
  return (
    <AbsoluteFill style={{ backgroundColor: CHART_NAVY, opacity: interpolate(frame, [168, 180, 258, 270], [0, 1, 1, 0], clamp), filter: `blur(${interpolate(frame, [168, 180], [8, 0], clamp)}px)` }}>
      <Grid opacity={0.025} />
      <div style={{ position: "absolute", inset: 120, display: "flex", flexDirection: "column" }}>
        <div style={{ color: GOLD, fontFamily: "Cinzel, serif", fontSize: 20, fontWeight: 600, opacity: fade(frame, 180, 195) }}>RÉSULTATS KTS INFORMATIQUE</div>
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 22, paddingTop: 120, paddingBottom: 250 }}>
          {chartData.map((item, index) => {
            const progress = spring({ frame: frame - (195 + index * 8), fps: 30, config: { damping: 18, stiffness: 110 } });
            const height = interpolate(progress, [0, 1], [0, 100], clamp) * (item.value / max);
            return (
              <div key={item.label} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", opacity: fade(frame, 192 + index * 8, 202 + index * 8) }}>
                <div style={{ color: GOLD, fontFamily: "Cinzel, serif", fontSize: 14, marginBottom: 12 }}>{item.value.toLocaleString("fr-FR")}</div>
                <div style={{ width: "100%", height: `${height}%`, minHeight: 4, background: `linear-gradient(180deg, ${item.color}, ${item.color}99)`, boxShadow: `0 0 24px ${item.color}55` }} />
                <div style={{ marginTop: 14, color: MUTED, fontFamily: "Inter, sans-serif", fontSize: 12, letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{item.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const recap = [
  ["2 429", "FOLLOWERS"],
  ["230,9K", "VUES"],
  ["6,8K", "J’AIME"],
  ["981", "PARTAGES"],
  ["55,5%", "AUDIENCE BURKINA FASO"],
];

const SceneFour = ({ frame }: { frame: number }) => (
  <AbsoluteFill
    style={{
      backgroundColor: NAVY,
      opacity: interpolate(frame, [258, 270], [0, 1], clamp)
    }}
  >
    <Grid />
    <div style={{ position: "absolute", inset: 100, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ color: CREAM, fontFamily: "Cinzel, serif", fontSize: 42, fontWeight: 900, opacity: fade(frame, 270, 274) }}>DR <span style={{ color: GOLD }}>STUDIO</span></div>
      <div style={{ width: 220, height: 2, marginTop: 22, backgroundColor: GOLD, opacity: fade(frame, 274, 278) }} />
      <div style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "46px 24px", marginTop: 100 }}>
        {recap.map(([value, label], index) => (
          <div key={label} style={{ gridColumn: index === 4 ? "1 / -1" : undefined, textAlign: index === 4 ? "center" : "left", opacity: fade(frame, 278 + index * 4, 284 + index * 4), translate: `0 ${interpolate(frame, [278 + index * 4, 284 + index * 4], [12, 0], clamp)}px` }}>
            <div style={{ color: GOLD, fontFamily: "Cinzel, serif", fontSize: 30, fontWeight: 700 }}>{value}</div>
            <div style={{ marginTop: 8, color: MUTED, fontFamily: "Inter, sans-serif", fontSize: 11, letterSpacing: "0.12em" }}>{label}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 0, color: MUTED, fontFamily: "Inter, sans-serif", fontSize: 11, letterSpacing: "0.08em", opacity: fade(frame, 294, 298) }}>Production DR STUDIO | DOTENDI™</div>
    </div>
  </AbsoluteFill>
);

const SfxTracks = () => (
  <>
    <Audio src={staticFile("audio/whoosh.wav")} from={30} volume={0.7} />
    <Audio src={staticFile("audio/chime.wav")} from={59} volume={0.8} />
    {Array.from({ length: 21 }, (_, index) => (
      <Audio key={`tick-${index}`} src={staticFile("audio/tick.wav")} from={90 + index * 3} volume={0.8} />
    ))}
    <Audio src={staticFile("audio/impact.wav")} from={150} volume={0.9} />
    <Audio src={staticFile("audio/riser.wav")} from={185} volume={0.8} />
    {[195, 203, 211, 219].map((frame) => (
      <Audio key={`bar-whoosh-${frame}`} src={staticFile("audio/whoosh.wav")} from={frame} volume={0.65} />
    ))}
    <Audio src={staticFile("audio/chime.wav")} from={275} volume={0.8} />
  </>
);

const Transitions = ({ frame }: { frame: number }) => {
  const wipe = interpolate(frame, [78, 90], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const flash = interpolate(frame, [258, 262, 270], [0, 1, 0], clamp);
  return (
    <>
      <AbsoluteFill style={{ pointerEvents: "none", left: `${wipe * 100}%`, width: 3, right: "auto", backgroundColor: GOLD, boxShadow: `0 0 18px ${GOLD}`, opacity: frame >= 78 && frame <= 90 ? 1 : 0 }} />
      <AbsoluteFill style={{ pointerEvents: "none", backgroundColor: "white", opacity: flash }} />
    </>
  );
};

export const DrStudioFinal: React.FC<DrStudioProject> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  void fps;
  return (
    <AbsoluteFill style={{ backgroundColor: NAVY }}>
      <SceneOne frame={frame} />
      <SceneTwo frame={frame} />
      <SceneThree frame={frame} />
      <SceneFour frame={frame} />
      <Transitions frame={frame} />
      <SfxTracks />
    </AbsoluteFill>
  );
};
