// Parcours de montage : étapes de la barre de progression de l'éditeur et leur état réel.
// Module pur : l'état vient du projet (silences détectés, transcription, rendus), jamais d'une supposition.

export type WorkflowStepId = "coupes" | "sous-titres" | "habillage" | "export";
export type WorkflowState = "fait" | "a-faire" | "facultatif";

/** Étapes dans l'ordre du travail ; `tabs` = onglets de l'éditeur rattachés à l'étape (le premier s'ouvre). */
export const WORKFLOW_STEPS: { id: WorkflowStepId; label: string; tabs: string[] }[] = [
  { id: "coupes", label: "Profil et coupes", tabs: ["montage"] },
  { id: "sous-titres", label: "Sous-titres", tabs: ["texte"] },
  { id: "habillage", label: "Habillage", tabs: ["mouvement", "scenes", "broll", "polices", "audio", "etalonnage", "theme", "assistant"] },
  { id: "export", label: "Export", tabs: ["export"] },
];

export const stepOfTab = (tab: string): WorkflowStepId => WORKFLOW_STEPS.find((s) => s.tabs.includes(tab))?.id ?? "coupes";

export type WorkflowInput = {
  silenceEnabled: boolean;
  silenceDetected: boolean;
  captionsEnabled: boolean;
  hasTranscript: boolean;
  zoomsEnabled: boolean;
  sceneCount: number;
  brollCount: number;
  musicChosen: boolean;
  renders: { mode: "apercu" | "final" }[];
};

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export const workflowStatus = (w: WorkflowInput): Record<WorkflowStepId, { state: WorkflowState; detail: string }> => {
  const extras = [
    w.zoomsEnabled ? "zooms" : null,
    w.sceneCount ? plural(w.sceneCount, "scène", "scènes") : null,
    w.brollCount ? `${w.brollCount} B-roll` : null,
    w.musicChosen ? "musique" : null,
  ].filter((x): x is string => x !== null);
  const finals = w.renders.filter((r) => r.mode === "final").length;
  const previews = w.renders.length - finals;
  return {
    coupes: !w.silenceEnabled
      ? { state: "fait", detail: "suppression des silences désactivée" }
      : w.silenceDetected
        ? { state: "fait", detail: "silences détectés" }
        : { state: "a-faire", detail: "détecter les silences" },
    "sous-titres": !w.captionsEnabled
      ? { state: "fait", detail: "sous-titres désactivés" }
      : w.hasTranscript
        ? { state: "fait", detail: "transcription prête" }
        : { state: "a-faire", detail: "transcrire la vidéo" },
    habillage: { state: "facultatif", detail: extras.length ? extras.join(" · ") : "rien d'ajouté" },
    export: finals
      ? { state: "fait", detail: plural(finals, "export final", "exports finaux") }
      : { state: "a-faire", detail: previews ? "aperçu fait, export final à lancer" : "aperçu puis export final" },
  };
};
