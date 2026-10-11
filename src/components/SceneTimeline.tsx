import React from "react";

type TimelineItem = {
  id: string;
  label: string;
  start: number;
  color: string;
};

export const SceneTimeline: React.FC<{
  frame: number;
  duration: number;
  fps: number;
  items: TimelineItem[];
  onSeek: (frame: number) => void;
}> = ({ frame, duration, fps, items, onSeek }) => {
  const formatTime = (value: number) => {
    const seconds = Math.floor(value / fps);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#10100f] p-4 text-white">
      <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-[0.18em] text-[#b4ab99]">
        <span>Scene timeline</span>
        <span>{formatTime(frame)} / {formatTime(duration)}</span>
      </div>
      <input
        aria-label="Position dans la timeline"
        type="range"
        min={0}
        max={duration - 1}
        value={frame}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="mb-4 w-full accent-[#d7af5f]"
      />
      <div className="space-y-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSeek(item.start)}
            className="grid w-full grid-cols-[92px_1fr] items-center gap-3 text-left text-xs"
          >
            <span className="text-[#b4ab99]">{item.label}</span>
            <span className="relative h-6 overflow-hidden rounded-sm bg-white/[0.05]">
              <span
                className="absolute inset-y-0 left-0 rounded-sm"
                style={{ left: `${(item.start / duration) * 100}%`, width: `${Math.max(5, ((duration - item.start) / duration) * 100)}%`, backgroundColor: item.color, opacity: 0.72 }}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
