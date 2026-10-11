import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export const ParticlesBG: React.FC = () => {
  const frame = useCurrentFrame();
  const particles = Array.from({ length: 34 }, (_, index) => {
    const x = ((index * 97) % 100) + (Math.sin(frame / 20 + index) + 1) * 10;
    const y = ((index * 57) % 100) + (Math.cos(frame / 25 + index) + 1) * 12;
    const size = 3 + ((index % 4) * 2);

    return { x, y, size };
  });

  return (
    <AbsoluteFill style={{ background: "#050505" }}>
      {particles.map((particle, index) => (
        <div
          key={index}
          style={{
            position: "absolute",
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
            borderRadius: "50%",
            background: "rgba(212, 175, 55, 0.9)",
            boxShadow: "0 0 12px rgba(212, 175, 55, 0.8)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};
