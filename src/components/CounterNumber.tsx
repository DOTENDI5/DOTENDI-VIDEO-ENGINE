import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export const CounterNumber: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
}> = ({ value, prefix = "", suffix = "" }) => {
  const frame = useCurrentFrame();
  const displayed = interpolate(frame, [0, 40], [0, value], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ fontSize: 56, fontWeight: 700, color: "#F5D98F" }}>
      {prefix}
      {Math.round(displayed)}
      {suffix}
    </div>
  );
};
