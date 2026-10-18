import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { applyManualCuts, coverage, cutPassage, emptyManualCuts, normalizeManualCuts, passageInterval, restorePassage, subtractIntervals } from "../../src/editor/manual-cuts.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { BUILTIN_PRESETS, applyPreset, defaultSettings, stripProjectOnlySettings } from "../../src/editor/presets.ts";
import { BUILTIN_SFX } from "../../src/editor/sfx.ts";
import { computeCutPlan } from "../../src/editor/silence.ts";
import type { MediaInfo, SilenceSettings, Transcript, Word } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";
import { emptyHistory, recordChange, redo, undo } from "../../src/editor/history.ts";

const S: SilenceSettings = { ...defaultSettings().silence, enabled: true, minSilenceSec: 0.5, paddingBeforeSec: 0, paddingAfterSec: 0, minKeepSec: 0, minCutSec: 0.05 };
const off: SilenceSettings = { ...S, enabled: false };

describe("coupes manuelles : opérations", () => {
  it("soustraction d'intervalles", () => {
    assert.deepEqual(subtractIntervals([{ start: 0, end: 10 }], [{ start: 2, end: 3 }, { start: 5, end: 12 }]), [{ start: 0, end: 2 }, { start: 3, end: 5 }]);
  });
  it("supprimer puis restaurer le même passage revient à l'état initial du montage", () => {
    let m = cutPassage(emptyManualCuts(), { start: 2, end: 4 });
    assert.deepEqual(m.removed, [{ start: 2, end: 4 }]);
    m = restorePassage(m, { start: 2, end: 4 });
    assert.deepEqual(m.removed, []);
    assert.deepEqual(computeCutPlan([], 10, off, m).removed, []);
  });
  it("la dernière action gagne : supprimer un passage restauré retire la restauration à cet endroit", () => {
    let m = restorePassage(emptyManualCuts(), { start: 1, end: 6 });
    m = cutPassage(m, { start: 2, end: 3 });
    assert.deepEqual(m.removed, [{ start: 2, end: 3 }]);
    assert.deepEqual(m.restored, [{ start: 1, end: 2 }, { start: 3, end: 6 }]);
  });
  it("chevauchements : des suppressions qui se recouvrent sont fusionnées", () => {
    let m = cutPassage(emptyManualCuts(), { start: 2, end: 4 });
    m = cutPassage(m, { start: 3, end: 5 });
    m = cutPassage(m, { start: 5, end: 6 });
    assert.deepEqual(m.removed, [{ start: 2, end: 6 }]);
  });
  it("normalisation : invalide, négatif, inversé, minuscule, démesuré → nettoyé", () => {
    const m = normalizeManualCuts({ removed: [{ start: -3, end: 1 }, { start: 5, end: 4 }, { start: 2, end: 2.001 }, { start: "a", end: 3 }, null, { start: 1e9, end: 2e9 }], restored: "x" });
    assert.deepEqual(m, { removed: [{ start: 0, end: 1 }], restored: [] });
    assert.equal(normalizeManualCuts({ removed: Array.from({ length: 900 }, (_, i) => ({ start: i, end: i + 0.5 })) }).removed.length, 500);
  });
  it("fichier modifié à la main avec recouvrement : la restauration l'emporte", () => {
    const m = normalizeManualCuts({ removed: [{ start: 0, end: 5 }], restored: [{ start: 2, end: 3 }] });
    assert.deepEqual(m.removed, [{ start: 0, end: 2 }, { start: 3, end: 5 }]);
  });
});

describe("coupes manuelles dans le plan de coupe", () => {
  const silences = [{ start: 3, end: 4 }];
  it("ancien projet (aucune coupe manuelle) : plan strictement identique à l'ancien comportement", () => {
    const tiny = { ...S, minCutSec: 0.02, minSilenceSec: 0.02 };
    const sil = [{ start: 3, end: 3.025 }];
    assert.deepEqual(computeCutPlan(sil, 10, tiny, emptyManualCuts()), computeCutPlan(sil, 10, tiny));
    assert.deepEqual(computeCutPlan(sil, 10, tiny).removed, [{ start: 3, end: 3.025 }], "coupe automatique de moins d'une image conservée");
  });
  it("suppression manuelle ajoutée aux coupes automatiques", () => {
    const p = computeCutPlan(silences, 10, S, cutPassage(emptyManualCuts(), { start: 6, end: 7 }));
    assert.deepEqual(p.removed, [{ start: 3, end: 4 }, { start: 6, end: 7 }]);
  });
  it("s'applique même si la suppression automatique est désactivée", () => {
    assert.deepEqual(computeCutPlan(silences, 10, off, cutPassage(emptyManualCuts(), { start: 6, end: 7 })).removed, [{ start: 6, end: 7 }]);
  });
  it("restaurer une coupe automatique la supprime du montage, même après changement des réglages", () => {
    const m = restorePassage(emptyManualCuts(), { start: 3, end: 4 });
    assert.deepEqual(computeCutPlan(silences, 10, S, m).removed, []);
    assert.deepEqual(computeCutPlan(silences, 10, { ...S, paddingAfterSec: 0.1 }, m).removed, []);
  });
  it("restauration partielle d'une coupe automatique", () => {
    assert.deepEqual(computeCutPlan([{ start: 2, end: 6 }], 10, S, restorePassage(emptyManualCuts(), { start: 3, end: 4 })).removed, [{ start: 2, end: 3 }, { start: 4, end: 6 }]);
  });
  it("pas de flash d'image : un morceau gardé de moins de 0,1 s entre deux coupes est coupé aussi", () => {
    const p = computeCutPlan(silences, 10, S, cutPassage(emptyManualCuts(), { start: 4.05, end: 5 }));
    assert.deepEqual(p.removed, [{ start: 3, end: 5 }]);
  });
  it("limites temporelles : coupe au début, à la fin, au-delà de la durée", () => {
    const m = normalizeManualCuts({ removed: [{ start: 0, end: 1 }, { start: 9, end: 30 }] });
    const p = computeCutPlan([], 10, off, m);
    assert.deepEqual(p.removed, [{ start: 0, end: 1 }, { start: 9, end: 10 }]);
    assert.deepEqual(p.kept, [{ start: 1, end: 9 }]);
  });
  it("tout supprimer à la main ne produit pas une vidéo vide", () => {
    const p = computeCutPlan([], 10, off, cutPassage(emptyManualCuts(), { start: 0, end: 10 }));
    assert.deepEqual(p.kept, [{ start: 0, end: 10 }]);
  });
});

describe("passage de mots → intervalle", () => {
  const w = (id: string, start: number, end: number): Word => ({ id, text: id, start, end, confidence: null, timing: "whisper" });
  const words = [w("a", 1, 1.5), w("b", 1.6, 2), w("c", 3, 3.4), w("d", 3.42, 4)];
  it("déborde dans le silence voisin sans toucher les mots gardés", () => {
    const iv = passageInterval(words, 2, 2, 10)!;
    assert.equal(iv.start, 2.85, "0,15 s max avant (écart de 1 s)");
    assert.equal(iv.end, 3.41, "milieu de l'écart de 0,02 s avec le mot suivant");
    assert.ok(iv.start >= words[1].end && iv.end <= words[3].start);
  });
  it("ordre de sélection indifférent, bornes de la vidéo respectées", () => {
    assert.deepEqual(passageInterval(words, 3, 0, 4.05), passageInterval(words, 0, 3, 4.05));
    const iv = passageInterval(words, 0, 3, 4.05)!;
    assert.equal(iv.start, 0.85);
    assert.equal(iv.end, 4.05);
  });
  it("couverture d'un passage par les coupes", () => {
    assert.equal(coverage({ start: 0, end: 2 }, [{ start: 1, end: 5 }]), 0.5);
  });
});

describe("intégration : projet, profils, annulation", () => {
  it("ancien projet sans champ manualCuts → listes vides après chargement", () => {
    const old = { ...defaultSettings() } as Record<string, unknown>;
    delete old.manualCuts;
    assert.deepEqual(sanitizeSettings(old).manualCuts, { removed: [], restored: [] });
  });
  it("un profil n'emporte ni n'écrase les coupes manuelles du projet", () => {
    const s = { ...defaultSettings(), manualCuts: cutPassage(emptyManualCuts(), { start: 1, end: 2 }) };
    assert.ok(!("manualCuts" in stripProjectOnlySettings(s)));
    const p = { ...BUILTIN_PRESETS[0], patch: { ...BUILTIN_PRESETS[0].patch, manualCuts: { removed: [{ start: 5, end: 6 }], restored: [] } } };
    assert.deepEqual(applyPreset(s, p).manualCuts, s.manualCuts);
  });
  it("plan complet : la coupe manuelle raccourcit le montage et retire les mots coupés des sous-titres", () => {
    const info: MediaInfo = { durationSec: 10, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 44100, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
    const transcript: Transcript = { version: 1, language: "fr", source: "whisper", model: null, words: [{ id: "1", text: "Bonjour", start: 0.5, end: 1, confidence: null, timing: "whisper" }, { id: "2", text: "inutile", start: 6.5, end: 7, confidence: null, timing: "whisper" }], segments: [], edited: false, warnings: [], createdAt: "" };
    const base = { source: { kind: "project" as const, path: "source.mp4" }, info, transcript, sfxLibrary: BUILTIN_SFX, silences: [] };
    const before = buildEditPlan({ ...base, settings: defaultSettings() });
    const settings = { ...defaultSettings(), manualCuts: cutPassage(emptyManualCuts(), { start: 6.4, end: 7.1 }) };
    const after = buildEditPlan({ ...base, settings });
    assert.equal(before.durationInFrames - after.durationInFrames, 21);
    assert.deepEqual(after.captions.pages.flatMap((p) => p.words.map((x) => x.text.toLowerCase())), ["bonjour"]);
  });
  it("annuler / rétablir une suppression : mêmes réglages qu'avant et après", () => {
    const a = defaultSettings();
    const b = { ...a, manualCuts: cutPassage(a.manualCuts, { start: 1, end: 2 }) };
    const h = recordChange(emptyHistory<typeof a>(), a, 0);
    const u = undo(h, b)!;
    assert.deepEqual(u.value.manualCuts, emptyManualCuts());
    assert.deepEqual(redo(u.history, u.value)!.value.manualCuts.removed, [{ start: 1, end: 2 }]);
  });
  it("applyManualCuts : sans action manuelle, renvoie les coupes automatiques telles quelles", () => {
    const auto = [{ start: 1, end: 1.01 }];
    assert.equal(applyManualCuts(auto, emptyManualCuts(), 10), auto);
  });
});

describe("non-régression du plan sans coupe", () => {
  it("suppression automatique désactivée et aucune coupe manuelle : durée exacte, non arrondie", () => {
    const p = computeCutPlan([{ start: 1, end: 2 }], 49.2034567, off, emptyManualCuts());
    assert.deepEqual(p, { kept: [{ start: 0, end: 49.2034567 }], removed: [], sourceDuration: 49.2034567 });
  });
});
