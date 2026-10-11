import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export const TransitionKit: React.FC<{
  direction?: "in" | "out";
  duration?: number;
}> = ({ direction = "in", duration = 24 }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: direction === "in" ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.8)",
        opacity: direction === "in" ? progress : 1 - progress,
      }}
    />
  );
};
