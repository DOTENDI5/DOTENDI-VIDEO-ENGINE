import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const bars = [
  { label: "A", value: 35 },
  { label: "B", value: 62 },
  { label: "C", value: 48 },
  { label: "D", value: 85 },
  { label: "E", value: 71 },
];

export const BarChart: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const maxValue = 100;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0B1020",
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      <div
        style={{
          width: "80%",
          height: "65%",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 35,
        }}
      >
        {bars.map((bar, index) => {
          const progress = spring({
            frame: frame - index * 8,
            fps,
            config: {
              damping: 15,
              stiffness: 100,
            },
          });

          const height = interpolate(
            progress,
            [0, 1],
            [0, (bar.value / maxValue) * 100],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          );

          const opacity = interpolate(
            progress,
            [0, 1],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          );

          return (
            <div
              key={bar.label}
              style={{
                height: "100%",
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  marginBottom: 15,
                  fontSize: 32,
                  fontWeight: 700,
                  color: "white",
                  opacity,
                }}
              >
                {Math.round(bar.value * progress)}
              </div>

              <div
                style={{
                  width: "100%",
                  height: `${height}%`,
                  backgroundColor: "#F5C542",
                  borderRadius: "14px 14px 0 0",
                }}
              />

              <div
                style={{
                  marginTop: 18,
                  fontSize: 28,
                  fontWeight: 600,
                  color: "white",
                }}
              >
                {bar.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};