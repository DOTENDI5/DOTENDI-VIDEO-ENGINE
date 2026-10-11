import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

const words = ["DR", "STUDIO", "motion", "design", "premium", "storytelling"];

export const SubtitlePlayer: React.FC = () => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 180 }}>
      <div style={{ opacity: fade, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, maxWidth: "75%" }}>
        {words.map((word, index) => (
          <span
            key={word + index}
            style={{
              color: index % 2 === 0 ? "#F5F5F5" : "#F7D77B",
              fontFamily: "Inter, sans-serif",
              fontSize: 34,
              fontWeight: 600,
            }}
          >
            {word}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
