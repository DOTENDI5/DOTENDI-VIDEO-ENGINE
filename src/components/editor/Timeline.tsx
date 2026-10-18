"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { TIMELINE_ZOOMS, type TimelineItem, type TimelineTrackId, buildTimelineView, rulerTicks, stepZoom, timeAtRatio } from "../../editor/timeline-view";
import type { EditPlan } from "../../editor/types";
import { fmtTime } from "./api";

/** Couleurs par piste : bleu nuit / jaune DR STUDIO, sans rose. */
const TONE: Record<TimelineTrackId, string> = {
  video: "bg-blue-700/80 hover:bg-blue-600",
  sousTitres: "bg-slate-500/50 hover:bg-slate-400/60",
  zooms: "bg-brand/35 hover:bg-brand/50",
  broll: "bg-sky-500/60 hover:bg-sky-400/70",
  scenes: "bg-brand/70 hover:bg-brand",
  voix: "bg-sky-300/30",
  musique: "bg-indigo-400/40 hover:bg-indigo-400/55",
  sons: "bg-brand",
};

const LABEL_W = 84;
const ROW_H = 22;

/**
 * Timeline du montage, en lecture : règle, segments conservés, coupes, pistes du plan et tête de lecture.
 * Un clic place la lecture ; un clic sur un élément le sélectionne et affiche son détail. Elle ne modifie
 * pas le montage (les réglages se font dans les panneaux) : rien n'est simulé.
 */
export const Timeline: React.FC<{ plan: EditPlan; currentSec: number; onSeek: (editSec: number) => void; onRestoreCut?: (src: { start: number; end: number }) => void }> = ({ plan, currentSec, onSeek, onRestoreCut }) => {
  const view = useMemo(() => buildTimelineView(plan), [plan]);
  const [zoom, setZoom] = useState<number>(1);
  const [selected, setSelected] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tête de lecture toujours visible quand la timeline est agrandie.
  useEffect(() => {
    const el = scroller.current;
    if (!el || zoom === 1 || !(view.total > 0)) return;
    const x = (currentSec / view.total) * el.scrollWidth;
    if (x < el.scrollLeft || x > el.scrollLeft + el.clientWidth - 16) el.scrollLeft = Math.max(0, x - el.clientWidth * 0.1);
  }, [currentSec, zoom, view.total]);

  if (!(view.total > 0)) return null;
  const pct = (t: number) => `${(t / view.total) * 100}%`;
  const { ticks } = rulerTicks(view.total, (width * zoom) / view.total);
  const all = view.tracks.flatMap((t) => t.items.map((it) => ({ track: t.id, it })));
  const sel = all.find((x) => x.it.id === selected) ?? null;
  const selCut = view.cuts.find((c) => `cut-${c.at}` === selected) ?? null;
  const zi = TIMELINE_ZOOMS.indexOf(zoom as (typeof TIMELINE_ZOOMS)[number]);

  const seekAt = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onSeek(timeAtRatio((e.clientX - r.left) / r.width, view.total));
  };
  const pick = (it: TimelineItem) => {
    setSelected(it.id);
    onSeek(it.start);
  };

  return (
    <section className="space-y-1.5 rounded-panel border border-line bg-night-sunken p-2" aria-label="Timeline du montage">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <p>
          <span className="font-semibold text-ink">Timeline</span> · montage {fmtTime(view.total)} · source {fmtTime(view.sourceDuration)} · retiré {fmtTime(view.removedSec)} · {view.cuts.length} coupe{view.cuts.length > 1 ? "s" : ""}
        </p>
        <div className="flex items-center gap-1" role="group" aria-label="Zoom de la timeline">
          <button type="button" className="rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-40" disabled={zi <= 0} onClick={() => setZoom((z) => stepZoom(z, -1))} aria-label="Dézoomer la timeline">
            −
          </button>
          <span className="w-8 text-center tabular-nums">×{zoom}</span>
          <button type="button" className="rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-40" disabled={zi >= TIMELINE_ZOOMS.length - 1} onClick={() => setZoom((z) => stepZoom(z, 1))} aria-label="Zoomer la timeline">
            +
          </button>
          <button type="button" className="rounded px-2 py-0.5 hover:bg-white/10 disabled:opacity-40" disabled={zoom === 1} onClick={() => setZoom(1)}>
            Ajuster
          </button>
        </div>
      </div>

      <div className="flex">
        {/* Noms des pistes (fixes pendant le défilement). */}
        <div className="shrink-0 text-[11px] text-ink-muted" style={{ width: LABEL_W }}>
          <div style={{ height: 18 }} />
          {view.tracks.map((t) => (
            <div key={t.id} className="flex items-center truncate pr-2" style={{ height: ROW_H }}>
              {t.label}
            </div>
          ))}
        </div>

        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto">
          <div className="relative" style={{ width: `${zoom * 100}%` }}>
            {/* Règle : un clic place la lecture. */}
            <div className="relative h-[18px] cursor-pointer border-b border-line" onClick={seekAt}>
              {ticks.map((t) => (
                <span key={t} className="absolute top-0 h-full border-l border-line-strong pl-1 text-[10px] leading-[18px] text-ink-muted" style={{ left: pct(t) }}>
                  {fmtTime(t)}
                </span>
              ))}
            </div>

            {view.tracks.map((t) => (
              <div key={t.id} className="relative cursor-pointer border-b border-line/60" style={{ height: ROW_H }} onClick={seekAt}>
                {t.items.map((it) =>
                  t.id === "voix" ? (
                    <div key={it.id} className={`pointer-events-none absolute inset-y-1 rounded-sm ${TONE.voix}`} style={{ left: pct(it.start), width: pct(it.end - it.start) }} />
                  ) : (
                    <button
                      key={it.id}
                      type="button"
                      title={`${it.detail} — ${fmtTime(it.start)}${it.point ? "" : ` → ${fmtTime(it.end)}`}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        pick(it);
                      }}
                      className={`absolute inset-y-0.5 overflow-hidden whitespace-nowrap rounded-sm px-1 text-left text-[10px] leading-[18px] text-white ${TONE[t.id]} ${selected === it.id ? "ring-2 ring-brand ring-inset" : ""}`}
                      style={it.point ? { left: `calc(${pct(it.start)} - 2px)`, width: 4, padding: 0 } : { left: pct(it.start), width: `max(3px, ${pct(it.end - it.start)})` }}
                    >
                      {it.point ? "" : it.label}
                    </button>
                  ),
                )}
              </div>
            ))}

            {/* Coupes : trait jaune sur toute la hauteur, cliquable (zone de 8 px) pour la sélectionner. */}
            {view.cuts.map((c) => (
              <button
                key={c.at}
                type="button"
                aria-label={`Coupe à ${fmtTime(c.at)} : ${c.removedSec.toFixed(2)} s retirées`}
                title={`Coupe : ${c.removedSec.toFixed(2)} s retirées (source ${fmtTime(c.src.start)} → ${fmtTime(c.src.end)})`}
                onClick={() => {
                  setSelected(`cut-${c.at}`);
                  onSeek(c.at);
                }}
                className="group absolute bottom-0 top-[18px] w-2 -translate-x-1/2"
                style={{ left: pct(c.at) }}
              >
                <span className={`mx-auto block h-full w-0.5 ${selected === `cut-${c.at}` ? "bg-white" : "bg-brand/80 group-hover:bg-brand"}`} />
              </button>
            ))}
            {/* Tête de lecture. */}
            <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_rgba(0,0,0,.8)]" style={{ left: pct(Math.min(currentSec, view.total)) }} />
          </div>
        </div>
      </div>

      {selCut ? (
        <p className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted" aria-live="polite">
          Coupe à {fmtTime(selCut.at)} : {selCut.removedSec.toFixed(2).replace(".", ",")} s retirées (source {fmtTime(selCut.src.start)} → {fmtTime(selCut.src.end)}).
          {onRestoreCut ? (
            <button type="button" className="rounded border border-brand/60 px-2 py-0.5 text-brand hover:bg-brand/10" onClick={() => onRestoreCut(selCut.src)}>
              Restaurer cette coupe
            </button>
          ) : null}
        </p>
      ) : (
      <p className="min-h-4 text-[11px] text-ink-muted" aria-live="polite">
        {sel
          ? `${sel.it.detail} · montage ${fmtTime(sel.it.start)}${sel.it.point ? "" : ` → ${fmtTime(sel.it.end)} (${(sel.it.end - sel.it.start).toFixed(1).replace(".", ",")} s)`}`
          : "Cliquez sur la règle ou une piste pour y placer la lecture, sur un élément pour le sélectionner. Traits jaunes : coupes (cliquez pour la restaurer)."}
      </p>
      )}
    </section>
  );
};
