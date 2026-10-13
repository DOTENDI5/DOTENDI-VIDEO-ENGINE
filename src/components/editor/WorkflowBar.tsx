"use client";
import React from "react";
import { type WorkflowInput, WORKFLOW_STEPS, stepOfTab, workflowStatus } from "../../editor/workflow";

type Tab = { id: string; label: string };

/**
 * Parcours de montage : 4 étapes numérotées avec leur état réel (fait / à faire / facultatif),
 * puis les onglets de l'étape choisie sur une seule ligne défilante (plus de retour à la ligne).
 */
export const WorkflowBar: React.FC<{ tabs: readonly Tab[]; tab: string; onTab: (id: string) => void; input: WorkflowInput }> = ({ tabs, tab, onTab, input }) => {
  const status = workflowStatus(input);
  const current = stepOfTab(tab);
  const step = WORKFLOW_STEPS.find((s) => s.id === current)!;
  // Ordre de l'étape (du plus utile au plus avancé), pas l'ordre interne des onglets.
  const subTabs = step.tabs.map((id) => tabs.find((t) => t.id === id)).filter((t): t is Tab => !!t);
  return (
    <nav aria-label="Étapes du montage" className="mb-4 space-y-2">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {WORKFLOW_STEPS.map((s, i) => {
          const st = status[s.id];
          const active = s.id === current;
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                onClick={() => onTab(s.tabs[0])}
                className={`flex h-full w-full items-start gap-2 rounded-lg border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${active ? "border-brand bg-brand/10" : "border-line bg-surface hover:bg-surface-strong"}`}
              >
                <span
                  aria-hidden
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${st.state === "fait" ? "bg-emerald-500 text-night" : active ? "bg-brand text-night" : "border border-line-strong text-ink-muted"}`}
                >
                  {st.state === "fait" ? "✓" : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-semibold ${active ? "text-brand" : "text-ink"}`}>{s.label}</span>
                  <span className="block truncate text-[11px] text-ink-muted">
                    <span className="sr-only">{st.state === "fait" ? "Fait : " : st.state === "a-faire" ? "À faire : " : "Facultatif : "}</span>
                    {st.detail}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {subTabs.length > 1 ? (
        <div role="tablist" aria-label={step.label} className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {subTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => onTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${tab === t.id ? "bg-brand font-semibold text-night" : "text-ink-soft hover:bg-surface-strong"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}
    </nav>
  );
};
