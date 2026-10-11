import { loadFont } from "@remotion/google-fonts/Cinzel";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

loadFont("normal", {
  subsets: ["latin"],
  weights: ["600", "700"],
});
loadInter("normal", {
  subsets: ["latin"],
  weights: ["400"],
});

export const DrStudioIntro: React.FC = () => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const y = interpolate(frame, [0, 30], [80, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at center, #1b140d 0%, #0b0b0d 35%, #050505 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          transform: `translateY(${y}px)`,
          opacity,
          textAlign: "center",
          color: "#f5d98f",
          fontFamily: "Cinzel, serif",
          letterSpacing: "0.18em",
          textTransform: "uppercase",
        }}
      >
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.1 }}>
          DR STUDIO
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 26,
            letterSpacing: "0.3em",
            color: "#e7e7e7",
            fontFamily: "Inter, sans-serif",
          }}
        >
          MOTION DESIGN
        </div>
      </div>
    </AbsoluteFill>
  );
};
