import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export const GlowTitle: React.FC<{
  text: string;
  glowColor?: string;
}> = ({ text, glowColor = "#d4af37" }) => {
  const frame = useCurrentFrame();
  const glow = interpolate(frame, [0, 60], [0.3, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        color: "#F7F3E8",
        fontSize: 96,
        fontWeight: 700,
        letterSpacing: 4,
        textTransform: "uppercase",
        textShadow: `0 0 ${24 + glow * 30}px ${glowColor}`,
        fontFamily: "Cinzel, serif",
      }}
    >
      {text}
    </div>
  );
};
