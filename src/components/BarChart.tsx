import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const data = [42, 68, 54, 82, 73];

export const BarChart: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "#090909", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 28, width: "70%", height: "52%" }}>
        {data.map((value, index) => {
          const progress = spring({
            frame: frame - index * 8,
            fps,
            config: { damping: 20, stiffness: 120 },
          });

          const barHeight = interpolate(progress, [0, 1], [0, value], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div key={index} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
              <div style={{ color: "#F5D98F", marginBottom: 12, fontSize: 22, fontWeight: 700 }}>
                {Math.round(value * progress)}
              </div>
              <div
                style={{
                  width: "100%",
                  height: `${barHeight}%`,
                  borderRadius: "16px 16px 0 0",
                  background: "linear-gradient(180deg, #F7D77B 0%, #D4AF37 100%)",
                  boxShadow: "0 0 26px rgba(212, 175, 55, 0.5)",
                }}
              />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
