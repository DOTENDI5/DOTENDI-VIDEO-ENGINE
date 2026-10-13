"use client";
import React from "react";
import type { EditPlan } from "../../editor/types";
import { fmtTime } from "./api";

/** Scènes graphiques placées dans le montage : un clic amène la lecture au début de la scène. */
export const SceneStrip: React.FC<{ plan: EditPlan; onSeek: (editSec: number) => void }> = ({ plan, onSeek }) => {
  const total = plan.durationInFrames / plan.fps;
  if (!(total > 0)) return null;
  return (
    <div className="space-y-1">
      <div className="relative h-3 w-full rounded bg-night-sunken" aria-label="Scènes graphiques le long du montage">
        {plan.scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            title={`${s.title || s.items.join(" · ")} — ${fmtTime(s.start)} à ${fmtTime(s.start + s.duration)}`}
            onClick={() => onSeek(s.start)}
            className={`absolute inset-y-0 rounded ${s.fullScreen ? "bg-brand" : "bg-sky-400/70"}`}
            style={{ left: `${(s.start / total) * 100}%`, width: `${Math.max(0.5, (s.duration / total) * 100)}%` }}
          />
        ))}
      </div>
      <p className="text-[11px] text-zinc-500">Jaune : scène plein écran (le visage est remplacé) · bleu : bandeau de nom. Cliquez pour y aller.</p>
    </div>
  );
};
