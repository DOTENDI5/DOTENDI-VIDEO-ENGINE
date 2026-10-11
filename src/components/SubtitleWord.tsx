import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export const SubtitleWord: React.FC<{
  word: string;
  highlight?: boolean;
}> = ({ word, highlight = false }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <span
      style={{
        display: "inline-block",
        color: highlight ? "#F7D77B" : "#F5F5F5",
        opacity,
        marginRight: 18,
        fontSize: 32,
        fontWeight: highlight ? 700 : 500,
        fontFamily: "Inter, sans-serif",
      }}
    >
      {word}
    </span>
  );
};
