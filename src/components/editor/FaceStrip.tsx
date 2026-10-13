"use client";
import React, { useMemo } from "react";
import type { FaceTrackInput } from "../../editor/face";
import { stripSegments } from "../../editor/face-strip";
import type { EditPlan } from "../../editor/types";

/** Bande de 6 px sous le lecteur : où la détection a trouvé le visage, dans la vidéo montée. */
export const FaceStrip: React.FC<{ plan: EditPlan; input: FaceTrackInput }> = ({ plan, input }) => {
  const total = plan.durationInFrames / plan.fps;
  const segments = useMemo(() => stripSegments(plan, input), [plan, input]);
  if (!(total > 0)) return null;
  return (
    <div className="space-y-1">
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-night-sunken" role="img" aria-label="Présence du visage détecté le long du montage">
        {segments.map((g, i) => (
          <div
            key={i}
            className={`absolute inset-y-0 ${g.found ? "bg-emerald-500" : "bg-zinc-600"}`}
            style={{ left: `${(g.start / total) * 100}%`, width: `${(Math.max(0, g.end - g.start) / total) * 100}%` }}
          />
        ))}
      </div>
      <p className="text-[11px] text-zinc-500">Vert : visage détecté · gris : visage perdu (le zoom garde la dernière position puis revient au point d&apos;ancrage).</p>
    </div>
  );
};
