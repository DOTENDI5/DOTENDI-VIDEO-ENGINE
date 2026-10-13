import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type WorkflowInput, WORKFLOW_STEPS, stepOfTab, workflowStatus } from "../../src/editor/workflow.ts";

const base: WorkflowInput = {
  silenceEnabled: true,
  silenceDetected: false,
  captionsEnabled: true,
  hasTranscript: false,
  zoomsEnabled: false,
  sceneCount: 0,
  brollCount: 0,
  musicChosen: false,
  renders: [],
};

describe("parcours de montage (barre d'étapes)", () => {
  it("quatre étapes dans l'ordre du travail ; chaque onglet appartient à une seule étape", () => {
    assert.deepEqual(WORKFLOW_STEPS.map((s) => s.id), ["coupes", "sous-titres", "habillage", "export"]);
    const tabs = WORKFLOW_STEPS.flatMap((s) => s.tabs);
    assert.equal(new Set(tabs).size, tabs.length);
    assert.equal(stepOfTab("texte"), "sous-titres");
    assert.equal(stepOfTab("scenes"), "habillage");
  });
  it("projet neuf : coupes et sous-titres à faire, habillage facultatif, export à faire", () => {
    const st = workflowStatus(base);
    assert.equal(st.coupes.state, "a-faire");
    assert.equal(st["sous-titres"].state, "a-faire");
    assert.equal(st.habillage.state, "facultatif");
    assert.equal(st.export.state, "a-faire");
  });
  it("silences détectés et transcription faite : étapes terminées", () => {
    const st = workflowStatus({ ...base, silenceDetected: true, hasTranscript: true });
    assert.equal(st.coupes.state, "fait");
    assert.equal(st["sous-titres"].state, "fait");
  });
  it("réglage désactivé = rien à faire (pas « à faire »)", () => {
    const st = workflowStatus({ ...base, silenceEnabled: false, captionsEnabled: false });
    assert.equal(st.coupes.state, "fait");
    assert.match(st.coupes.detail, /désactivée/);
    assert.equal(st["sous-titres"].state, "fait");
  });
  it("habillage : résumé de ce qui est réellement actif", () => {
    const st = workflowStatus({ ...base, zoomsEnabled: true, sceneCount: 2, brollCount: 1, musicChosen: true });
    assert.equal(st.habillage.detail, "zooms · 2 scènes · 1 B-roll · musique");
    assert.equal(workflowStatus(base).habillage.detail, "rien d'ajouté");
  });
  it("export : un aperçu ne suffit pas, il faut un export final", () => {
    assert.equal(workflowStatus({ ...base, renders: [{ mode: "apercu" }] }).export.state, "a-faire");
    assert.equal(workflowStatus({ ...base, renders: [{ mode: "apercu" }] }).export.detail, "aperçu fait, export final à lancer");
    assert.equal(workflowStatus({ ...base, renders: [{ mode: "final" }] }).export.state, "fait");
  });
});
