import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { BUILTIN_SFX } from "../../src/editor/sfx.ts";
import { buildTimelineView, rulerTicks, stepZoom, timeAtRatio } from "../../src/editor/timeline-view.ts";
import type { MediaInfo, Transcript } from "../../src/editor/types.ts";

const info: MediaInfo = { durationSec: 10, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 44100, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const transcript: Transcript = {
  version: 1,
  language: "fr",
  source: "whisper",
  model: null,
  words: [
    { id: "1", text: "Bonjour", start: 0.5, end: 1, confidence: null, timing: "whisper" },
    { id: "2", text: "100%", start: 6.5, end: 7, confidence: null, timing: "whisper" },
  ],
  segments: [],
  edited: false,
  warnings: [],
  createdAt: "",
};
const base = { source: { kind: "project" as const, path: "source.mp4" }, info, transcript, sfxLibrary: BUILTIN_SFX };

describe("vue timeline du plan", () => {
  const plan = buildEditPlan({ ...base, settings: defaultSettings(), silences: [{ start: 2, end: 5 }] });
  const view = buildTimelineView(plan);

  it("les segments vidéo couvrent tout le montage, sans trou ni chevauchement", () => {
    const video = view.tracks.find((t) => t.id === "video")!;
    assert.ok(video.items.length >= 2);
    assert.equal(video.items[0].start, 0);
    for (let i = 1; i < video.items.length; i++) assert.equal(video.items[i].start, video.items[i - 1].end);
    assert.ok(Math.abs(video.items[video.items.length - 1].end - view.total) < 1e-9);
  });

  it("une coupe par jointure, avec la durée de source retirée", () => {
    const video = view.tracks.find((t) => t.id === "video")!;
    assert.equal(view.cuts.length, video.items.length - 1);
    const removedAtCuts = view.cuts.reduce((s, c) => s + c.removedSec, 0);
    assert.ok(Math.abs(removedAtCuts - view.removedSec) < 0.05, `${removedAtCuts} ≈ ${view.removedSec}`);
    assert.ok(Math.abs(view.total + view.removedSec - view.sourceDuration) < 0.05);
  });

  it("les éléments restent dans la durée du montage et les pistes vides sont masquées", () => {
    for (const t of view.tracks) {
      if (t.id !== "video") assert.ok(t.items.length > 0, `piste ${t.id} vide affichée`);
      for (const it of t.items) assert.ok(it.start >= 0 && it.end <= view.total + 1e-9 && it.end >= it.start, `${t.id}/${it.id}`);
    }
    assert.ok(view.tracks.some((t) => t.id === "sousTitres"));
    assert.ok(!view.tracks.some((t) => t.id === "musique"), "pas de musique choisie → pas de piste musique");
  });

  it("sous-titres désactivés → pas de piste sous-titres", () => {
    const s = defaultSettings();
    s.captions.enabled = false;
    const v = buildTimelineView(buildEditPlan({ ...base, settings: s, silences: [{ start: 2, end: 5 }] }));
    assert.ok(!v.tracks.some((t) => t.id === "sousTitres"));
  });

  it("chaque coupe donne le passage retiré en temps source (pour le restaurer)", () => {
    for (const c of view.cuts) {
      assert.ok(c.src.end > c.src.start);
      assert.ok(Math.abs(c.src.end - c.src.start - c.removedSec) < 1e-9);
      assert.ok(plan.cuts.removed.some((r) => r.start <= c.src.start + 1e-6 && r.end >= c.src.end - 1e-6));
    }
  });

  it("sans détection de silence : un seul segment et aucune coupe", () => {
    const v = buildTimelineView(buildEditPlan({ ...base, settings: defaultSettings(), silences: null }));
    assert.equal(v.tracks[0].items.length, 1);
    assert.equal(v.cuts.length, 0);
  });
});

describe("règle et position", () => {
  it("choisit un pas lisible et des repères réguliers", () => {
    const { step, ticks } = rulerTicks(48, 10);
    assert.equal(step, 10);
    assert.deepEqual(ticks, [0, 10, 20, 30, 40]);
    assert.equal(rulerTicks(48, 400).step, 0.25);
  });
  it("aucun repère pour une durée nulle", () => {
    assert.deepEqual(rulerTicks(0, 10).ticks, []);
  });
  it("position → instant, borné au montage", () => {
    assert.equal(timeAtRatio(0.5, 40), 20);
    assert.equal(timeAtRatio(-1, 40), 0);
    assert.equal(timeAtRatio(2, 40), 40);
  });
});

describe("zoom de la timeline", () => {
  it("passe au niveau voisin et reste borné", () => {
    assert.equal(stepZoom(1, 1), 2);
    assert.equal(stepZoom(2, 1), 4);
    assert.equal(stepZoom(16, 1), 16);
    assert.equal(stepZoom(1, -1), 1);
    assert.equal(stepZoom(4, -1), 2);
  });
});

describe("vue timeline : coupes de début et de fin (audit du 20/10)", () => {
  // Silence final jusqu'à la fin de la source : le panneau annonçait 1 coupe de plus que la timeline.
  const plan = buildEditPlan({ ...base, settings: defaultSettings(), silences: [{ start: 2, end: 5 }, { start: 8.5, end: 10 }] });
  const view = buildTimelineView(plan);
  it("autant de coupes dans la timeline que de passages retirés, la coupe finale placée à la fin du montage", () => {
    assert.equal(view.cuts.length, plan.cuts.removed.length);
    const tail = view.cuts[view.cuts.length - 1];
    assert.ok(Math.abs(tail.at - view.total) < 1e-9);
    assert.ok(Math.abs(tail.src.end - plan.cuts.sourceDuration) < 1e-9);
  });
});
