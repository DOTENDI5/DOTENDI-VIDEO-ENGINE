import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export const AnimatedText: React.FC<{
  text: string;
  color?: string;
  fontFamily?: string;
  size?: number;
}> = ({ text, color = "#fff", fontFamily = "sans-serif", size = 52 }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        color,
        fontFamily,
        fontSize: size,
        fontWeight: 700,
      }}
    >
      {text}
    </div>
  );
};
