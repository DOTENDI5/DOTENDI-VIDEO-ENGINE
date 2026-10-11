import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  Series,
  Easing,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadCinzel } from "@remotion/google-fonts/Cinzel";
import { captions } from "./captions";

const { fontFamily: cinzel } = loadCinzel("normal", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

const times = (seconds: number, fps: number) => Math.round(seconds * fps);

const sourceSegments = [
  [0, 2.05],
  [2.23, 4.2],
  [4.43, 7.72],
  [7.95, 10.72],
  [11.02, 12.17],
  [12.43, 13.98],
  [14.22, 15.5],
  [16.05, 17.33],
  [17.65, 18.47],
  [18.8, 22.93],
  [23.33, 25.8],
  [26.03, 30.32],
] as const;

const DynamicCaption: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = frame / fps;
  const caption = captions.find((item) => time >= item.start && time < item.end);

  if (!caption) {
    return null;
  }

  const localFrame = frame - times(caption.start, fps);
  const entrance = spring({ frame: localFrame, fps, config: { damping: 18, stiffness: 180 } });

  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        bottom: 210,
        display: "flex",
        justifyContent: "center",
        textAlign: "center",
        opacity: entrance,
        translate: `0 ${interpolate(entrance, [0, 1], [28, 0])}px`,
      }}
    >
      <div
        style={{
          maxWidth: 900,
          padding: "10px 20px",
          color: "white",
          fontFamily: '"Times New Roman", Times, serif',
          fontSize: 58,
          lineHeight: 1.02,
          fontWeight: 700,
          textShadow: "0 4px 20px rgba(0,0,0,.85)",
        }}
      >
        {caption.text}
      </div>
    </div>
  );
};

const TopHook: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame, fps, config: { damping: 16, stiffness: 170 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 150,
        left: 80,
        right: 80,
        textAlign: "center",
        opacity: entrance,
        translate: `0 ${interpolate(entrance, [0, 1], [-35, 0])}px`,
        scale: interpolate(entrance, [0, 1], [0.94, 1]),
        fontFamily: cinzel,
        fontWeight: 700,
        fontSize: 70,
        letterSpacing: 1.5,
        color: "#F3D58B",
        textShadow: "0 4px 22px rgba(0,0,0,.8)",
      }}
    >
      {text}
    </div>
  );
};

const ExplainerCard: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame, fps, config: { damping: 18, stiffness: 150 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 360,
        left: 95,
        width: 540,
        padding: "24px 28px",
        border: "1px solid rgba(243,213,139,.65)",
        background: "rgba(5,8,12,.72)",
        opacity: entrance,
        translate: `${interpolate(entrance, [0, 1], [-70, 0])}px 0`,
      }}
    >
      <div style={{ fontFamily: cinzel, fontWeight: 700, fontSize: 38, color: "#F3D58B" }}>{title}</div>
      <div style={{ marginTop: 8, fontFamily: '"Times New Roman", Times, serif', fontSize: 32, color: "white" }}>{subtitle}</div>
    </div>
  );
};

const FrameLines: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 42, top: 42, width: 110, height: 110, borderLeft: "3px solid rgba(243,213,139,.75)", borderTop: "3px solid rgba(243,213,139,.75)" }} />
    <div style={{ position: "absolute", right: 42, bottom: 42, width: 110, height: 110, borderRight: "3px solid rgba(243,213,139,.75)", borderBottom: "3px solid rgba(243,213,139,.75)" }} />
  </AbsoluteFill>
);

export const RealEstateEdit: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = times(27.6, fps);
  const slowZoom = interpolate(frame, [0, totalFrames], [1, 1.045], { extrapolateRight: "clamp" });
  const pulse = interpolate(frame % times(6, fps), [0, times(3, fps), times(6, fps)], [1, 1.018, 1], { easing: Easing.inOut(Easing.ease) });

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070A", overflow: "hidden" }}>
      <AbsoluteFill style={{ scale: slowZoom * pulse }}>
        <Series>
          {sourceSegments.map(([start, end], index) => (
            <Series.Sequence key={index} durationInFrames={times(end - start, fps)}>
              <OffthreadVideo
                src={staticFile("video-source.mp4")}
                startFrom={times(start, fps)}
                endAt={times(end, fps)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </Series.Sequence>
          ))}
        </Series>
      </AbsoluteFill>

      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, transparent 42%, rgba(0,0,0,.42) 100%)" }} />
      <Sequence from={0} durationInFrames={times(2, fps)}><TopHook text="[ACCROCHE FORTE]" /></Sequence>
      <Sequence from={times(6.4, fps)} durationInFrames={times(2.2, fps)}><ExplainerCard title="POINT CLÉ" subtitle="[Idée complexe résumée ici]" /></Sequence>
      <Sequence from={times(13.7, fps)} durationInFrames={times(2.3, fps)}><ExplainerCard title="À RETENIR" subtitle="[Deuxième explication visuelle]" /></Sequence>
      <Sequence from={times(20.4, fps)} durationInFrames={times(2.2, fps)}><ExplainerCard title="DÉCISION" subtitle="[Dernier point important]" /></Sequence>
      <DynamicCaption />
      <FrameLines />
      <div style={{ position: "absolute", bottom: 95, left: 0, right: 0, textAlign: "center", fontFamily: cinzel, fontSize: 24, letterSpacing: 5, color: "rgba(243,213,139,.9)" }}>
        DOTENDI - IMMOBILIER
      </div>
    </AbsoluteFill>
  );
};