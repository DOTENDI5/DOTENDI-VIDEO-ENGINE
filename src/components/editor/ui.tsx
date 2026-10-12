"use client";
import React from "react";

// Petits contrôles de formulaire cohérents pour l'éditeur (thème sombre).

export const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
    <h3 className="text-sm font-semibold uppercase tracking-wider text-brand">{title}</h3>
    {hint ? <p className="mt-1 text-xs text-zinc-400">{hint}</p> : null}
    <div className="mt-3 grid gap-3">{children}</div>
  </section>
);

export const Row: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="grid grid-cols-[minmax(130px,40%)_1fr] items-center gap-3 text-sm text-zinc-200">
    <span>
      {label}
      {hint ? <span className="block text-[11px] leading-tight text-zinc-500">{hint}</span> : null}
    </span>
    <span className="min-w-0">{children}</span>
  </label>
);

export const Toggle: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }> = ({ label, checked, onChange, hint, disabled }) => (
  <label className={`flex items-start gap-3 text-sm ${disabled ? "opacity-50" : "cursor-pointer"} text-zinc-200`}>
    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span>
      {label}
      {hint ? <span className="block text-[11px] leading-tight text-zinc-500">{hint}</span> : null}
    </span>
  </label>
);

export const Slider: React.FC<{ value: number; min: number; max: number; step: number; onChange: (v: number) => void; unit?: string; digits?: number }> = ({ value, min, max, step, onChange, unit = "", digits = 2 }) => (
  <span className="flex items-center gap-2">
    <input type="range" className="w-full accent-brand" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    <span className="w-20 shrink-0 text-right tabular-nums text-xs text-zinc-300">
      {Number(value).toFixed(digits)}
      {unit}
    </span>
  </span>
);

export const Select = <T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void }) => (
  <select className="w-full rounded-md border border-white/15 bg-night-raised px-2 py-1.5 text-sm text-white" value={value} onChange={(e) => onChange(e.target.value as T)}>
    {options.map((o) => (
      <option key={o.id} value={o.id} disabled={o.disabled}>
        {o.label}
      </option>
    ))}
  </select>
);

export const TextInput: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder }) => (
  <input className="w-full rounded-md border border-white/15 bg-night-raised px-2 py-1.5 text-sm text-white placeholder:text-zinc-600" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
);

export const ColorInput: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <span className="flex items-center gap-2">
    <input type="color" className="h-8 w-12 cursor-pointer rounded border border-white/15 bg-transparent" value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} />
    <span className="font-mono text-xs text-zinc-400">{value}</span>
  </span>
);

/**
 * Sémantique des couleurs (charte DOTENDI) :
 * primary = vert (lancer l'action principale, valider) · secondary = bleu (action secondaire,
 * navigation) · danger = rouge (annuler, supprimer) · ghost = neutre. Le jaune (brand) est
 * réservé à la marque et à l'élément sélectionné, pas aux boutons d'action.
 * `loading` : indicateur animé uniquement pendant une action réellement en cours.
 */
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost"; loading?: boolean }> = ({
  variant = "secondary",
  className = "",
  loading = false,
  disabled,
  children,
  ...props
}) => {
  const styles = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-500 active:bg-emerald-700",
    secondary: "border border-sky-400/30 bg-sky-500/10 text-sky-100 hover:bg-sky-500/20 active:bg-sky-500/30",
    danger: "border border-red-500/40 bg-red-500/10 text-red-200 hover:bg-red-500/20 active:bg-red-500/30",
    ghost: "text-zinc-300 hover:bg-white/5 active:bg-white/10",
  }[variant];
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-40 ${styles} ${className}`}
    >
      {loading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : null}
      {children}
    </button>
  );
};

export const Badge: React.FC<{ tone: "ok" | "warn" | "err" | "info"; children: React.ReactNode }> = ({ tone, children }) => {
  const c = { ok: "bg-emerald-500/15 text-emerald-300", warn: "bg-amber-500/15 text-amber-300", err: "bg-red-500/15 text-red-300", info: "bg-sky-500/15 text-sky-300" }[tone];
  return <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-medium ${c}`}>{children}</span>;
};

export const ProgressBar: React.FC<{ value: number }> = ({ value }) => (
  <div className="h-2 w-full overflow-hidden rounded bg-white/10">
    <div className="h-full bg-brand transition-[width] duration-500" style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} />
  </div>
);

export const Unavailable: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="rounded-md border border-dashed border-white/15 px-3 py-2 text-xs text-zinc-500">Non disponible dans cette version : {children}</p>
);
