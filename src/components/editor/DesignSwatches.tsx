"use client";
import React from "react";
import { CAPTION_PALETTES, GRADIENTS, type CaptionPalette, applyCaptionPalette, captionColorProblems, gradientCss, textOnGradient } from "../../editor/design-system";
import type { CaptionSettings, ProjectSettings, ScenePalette } from "../../editor/types";
import { Badge, Button } from "./ui";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;

/**
 * Aperçu réel d'une palette de sous-titres : texte, mot important et contour tels que le rendu les
 * dessine, sur un fond « vidéo » neutre (moitié claire, moitié sombre : le contour doit tenir sur les deux).
 */
const CaptionSample: React.FC<{ p: CaptionPalette }> = ({ p }) => {
  const stroke = { WebkitTextStroke: `2px ${p.roles.stroke}`, paintOrder: "stroke fill" } as React.CSSProperties;
  return (
    <div className="flex h-12 items-center justify-center rounded" style={{ background: "linear-gradient(90deg, #d8d4cc 0 50%, #3a3f48 50% 100%)" }}>
      <span className="text-base font-black tracking-tight" style={{ ...stroke, color: p.roles.text }}>
        Texte <span style={{ color: p.roles.keyword }}>MOT</span>
      </span>
    </div>
  );
};

/** Palettes de sous-titres : choisir, voir l'aperçu, réinitialiser ; les couleurs restent modifiables. */
export const CaptionPaletteSection: React.FC<{ c: CaptionSettings; set: Upd }> = ({ c, set }) => {
  const current = CAPTION_PALETTES.find((p) => p.id === c.paletteId) ?? null;
  const problems = captionColorProblems(c);
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-zinc-200">Palette de couleurs</span>
        {current ? (
          <Button variant="ghost" title="Remet les couleurs d'origine de la palette" onClick={() => set((cur) => ({ ...cur, captions: applyCaptionPalette(cur.captions, current.id) }))}>
            Réinitialiser « {current.name} »
          </Button>
        ) : (
          <Badge tone="info">couleurs personnalisées</Badge>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {CAPTION_PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => set((cur) => ({ ...cur, captions: applyCaptionPalette(cur.captions, p.id) }))}
            className={`rounded-lg border p-1.5 text-left ${c.paletteId === p.id ? "border-brand" : "border-white/10 hover:border-white/30"}`}
            title={[...p.colors.map((x) => `${x.name} ${x.hex}`), ...p.notes].join("\n")}
          >
            <CaptionSample p={p} />
            <span className="mt-1 block truncate text-[11px] text-zinc-300">{p.name}</span>
            {p.derived.length ? <span className="block text-[10px] text-zinc-500">+ couleur ajoutée pour la lisibilité</span> : null}
          </button>
        ))}
      </div>
      {problems.length ? problems.map((x) => <p key={x} className="text-xs text-amber-200">⚠ {x}.</p>) : <Badge tone="ok">Lisibilité vérifiée (contraste sur le contour ou le bandeau)</Badge>}
    </div>
  );
};

/** Pastille d'une palette de scène (fond, texte, accent, secondaire). */
export const PaletteChips: React.FC<{ palette: ScenePalette }> = ({ palette }) => (
  <div className="flex h-6 overflow-hidden rounded border border-white/10">
    {[palette.background, palette.text, palette.accent, palette.secondary].map((col, i) => (
      <span key={i} className="flex-1" style={{ background: col }} title={col} />
    ))}
  </div>
);

/** Dégradés : aperçu réel (même CSS que le rendu) ; « Fond uni » les désactive. */
export const GradientPicker: React.FC<{ value: string | null; onChange: (id: string | null) => void; uniLabel?: string }> = ({ value, onChange, uniLabel = "Fond uni" }) => (
  <div className="grid grid-cols-5 gap-1.5">
    <button type="button" onClick={() => onChange(null)} className={`flex h-12 items-center justify-center rounded border text-[10px] text-zinc-300 ${value === null ? "border-brand" : "border-white/10"}`}>
      {uniLabel}
    </button>
    {GRADIENTS.map((g) => {
      const t = textOnGradient(g);
      return (
        <button key={g.id} type="button" onClick={() => onChange(g.id)} title={`${g.name} — ${g.stops.join(" → ")}${t.minContrast < 4.5 ? " (titres courts seulement)" : ""}`} className={`flex h-12 items-end rounded border p-1 ${value === g.id ? "border-brand ring-1 ring-brand" : "border-white/10"}`} style={{ background: gradientCss(g) }}>
          <span className="truncate text-[9px] font-semibold" style={{ color: t.color }}>
            {g.name}
          </span>
        </button>
      );
    })}
  </div>
);
