import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export type DrStudioEditorProps = {
  title?: string;
  subtitle?: string;
  badge?: string;
  cta?: string;
  backgroundColor?: string;
  accentColor?: string;
  textSize?: number;
  alignment?: "left" | "center" | "right";
};

export const DrStudioEditor: React.FC<DrStudioEditorProps> = ({
  title = "DR STUDIO",
  subtitle = "Creative motion studio",
  badge = "NEW DROP",
  cta = "WATCH NOW",
  backgroundColor = "#000000",
  accentColor = "#FFFFFF",
  textSize = 72,
  alignment = "center",
}) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const translateY = interpolate(frame, [0, 30], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scale = interpolate(frame, [0, 30], [0.94, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at center, ${backgroundColor} 0%, #050505 60%, #000000 100%)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent:
            alignment === "left"
              ? "flex-start"
              : alignment === "right"
                ? "flex-end"
                : "center",
          padding: alignment === "center" ? 0 : 120,
        }}
      >
        <div
          style={{
            transform: `translateY(${translateY}px) scale(${scale})`,
            opacity: fadeIn,
            textAlign: alignment,
            color: accentColor,
            fontWeight: 700,
            letterSpacing: 3,
            textTransform: "uppercase",
            fontFamily: "Arial, sans-serif",
            textShadow: `0 0 28px ${accentColor}66`,
            lineHeight: 1.1,
            maxWidth: 800,
          }}
        >
          <div
            style={{
              display: "inline-block",
              marginBottom: 24,
              padding: "10px 18px",
              border: `1px solid ${accentColor}88`,
              borderRadius: 999,
              letterSpacing: 5,
              fontSize: 18,
              fontWeight: 700,
              opacity: 0.9,
            }}
          >
            {badge}
          </div>

          <div
            style={{
              fontSize: textSize,
            }}
          >
            {title}
          </div>

          <div
            style={{
              marginTop: 18,
              fontSize: Math.max(24, textSize * 0.28),
              letterSpacing: 6,
              opacity: 0.8,
              fontWeight: 500,
              textTransform: "none",
            }}
          >
            {subtitle}
          </div>

          <div
            style={{
              marginTop: 28,
              display: "inline-block",
              borderRadius: 999,
              background: accentColor,
              color: backgroundColor,
              padding: "18px 32px",
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 2,
            }}
          >
            {cta}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
