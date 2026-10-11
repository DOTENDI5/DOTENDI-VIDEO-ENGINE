import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export const WaveformLine: React.FC = () => {
  const frame = useCurrentFrame();

  const bars = Array.from({ length: 22 }, (_, index) => {
    const wave = Math.sin((frame + index) / 3) * 0.5 + 0.5;
    return Math.max(14, wave * 100);
  });

  return (
    <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, width: "60%", height: 120 }}>
        {bars.map((height, index) => (
          <div
            key={index}
            style={{
              width: 8,
              height: `${interpolate(height, [0, 100], [8, 100])}%`,
              borderRadius: 12,
              background: "linear-gradient(180deg, #f5d98f 0%, #d4af37 100%)",
              opacity: 0.85,
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
