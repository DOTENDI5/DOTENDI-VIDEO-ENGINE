import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { musicEndSec, musicVolumeAt } from "../../src/editor/audio.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { BUILTIN_SFX, buildSfxEvents } from "../../src/editor/sfx.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import type { MediaInfo } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";
import { CUT_TRANSITION_HALF_SEC, computeFraming, cutTransitionAt, pickCutTransitions } from "../../src/editor/zoom.ts";

const music = { ...defaultSettings().music, enabled: true, volume: 0.5, fadeInSec: 0, fadeOutSec: 1, ducking: false };

describe("musique : durée et baisse sur les moments forts", () => {
  it("s'arrête à la durée choisie, avec le fondu de sortie avant cette fin", () => {
    const m = { ...music, durationSec: 10 };
    assert.equal(musicEndSec(30, m), 10);
    assert.equal(musicVolumeAt(10.5, 30, m, []), 0);
    assert.ok(Math.abs(musicVolumeAt(9.5, 30, m, []) - 0.25) < 1e-9);
    assert.equal(musicVolumeAt(5, 30, m, []), 0.5);
  });
  it("durée 0 = jusqu'à la fin de la vidéo", () => {
    assert.equal(musicEndSec(30, { ...music, durationSec: 0 }), 30);
  });
  it("baisse la musique pendant un moment fort, seulement si l'option est active", () => {
    const dips = [{ start: 4, end: 4.5 }];
    assert.equal(musicVolumeAt(4.2, 30, { ...music, dipOnPunchlines: true, dipLevel: 0.4 }, [], dips), 0.2);
    assert.equal(musicVolumeAt(4.2, 30, { ...music, dipOnPunchlines: false }, [], dips), 0.5);
  });
});

describe("transitions aux coupes", () => {
  const tl = buildTimeline(
    [0, 1, 2, 3, 4, 5].map((i) => ({ start: i * 2, end: i * 2 + 1.5 })),
    30,
  );
  const s = { ...defaultSettings().zoom, cutTransition: "glissement" as const, cutTransitionMinGapSec: 3 };
  it("respecte l'écart minimal et ignore la première image", () => {
    const tr = pickCutTransitions(tl, s);
    assert.ok(tr.length >= 1 && tr.length < tl.segments.length - 1);
    assert.ok(tr.every((x, i) => i === 0 || x.time - tr[i - 1].time >= 3 - 1e-9));
    assert.ok(tr[0].time > 0);
  });
  it("aucune transition si l'option est sur « aucune » ou les zooms désactivés", () => {
    assert.equal(pickCutTransitions(tl, { ...s, cutTransition: "aucune" }).length, 0);
    assert.equal(pickCutTransitions(tl, { ...s, enabled: false }).length, 0);
  });
  it("le glissement ne découvre jamais de bande noire, même avec un ancrage décentré", () => {
    const tr = [{ time: 5, kind: "glissement" as const }];
    for (const faceX of [0.1, 0.5, 0.9]) {
      for (let t = 5 - CUT_TRANSITION_HALF_SEC; t <= 5 + CUT_TRANSITION_HALF_SEC; t += 0.01) {
        const c = cutTransitionAt(t, tr, 1.5);
        const f = computeFraming({ scale: c.scaleMul, maxScale: 2, panX: 0, panY: 0, shiftX: c.shiftX, face: { x: faceX, y: 0.4, h: 0.2, known: true }, target: { x: 0.5, y: 0.36 }, recenter: 0.6 });
        // Image couvrant le cadre : bord gauche ≤ 0 et bord droit ≥ 1 (idem en vertical).
        assert.ok(f.tx <= 1e-9 && f.scale + f.tx >= 1 - 1e-9 && f.ty <= 1e-9 && f.scale + f.ty >= 1 - 1e-9, `t=${t.toFixed(2)} visage ${faceX}`);
      }
    }
  });
  it("revient au neutre hors de la fenêtre de transition", () => {
    assert.deepEqual(cutTransitionAt(10, [{ time: 5, kind: "zoom" }], 1), { scaleMul: 1, shiftX: 0, blurPx: 0 });
  });
  it("chaque transition déclenche un son de transition un peu avant la coupe", () => {
    const { events } = buildSfxEvents([], [], [], BUILTIN_SFX, defaultSettings().sfx, 30, [5, 12]);
    assert.deepEqual(events.filter((e) => e.category === "transition").map((e) => Math.round(e.time * 100) / 100), [4.9, 11.9]);
  });
  it("un effet d'impact déclenche un son d'impact", () => {
    const { events } = buildSfxEvents([], [], [{ id: "i", kind: "impact", start: 3, duration: 0.4, intensity: 0.6, source: "manuel" }], BUILTIN_SFX, defaultSettings().sfx, 30);
    assert.ok(events.some((e) => e.category === "impact" && e.time === 3));
  });
});

describe("plan et réglages", () => {
  const info: MediaInfo = { durationSec: 12, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
  it("un ancien projet sans les nouveaux réglages reçoit les valeurs par défaut", () => {
    const old = JSON.parse(JSON.stringify(defaultSettings()));
    delete old.zoom.cutTransition;
    delete old.music.durationSec;
    delete old.audio.clipGuard;
    const s = sanitizeSettings(old);
    assert.equal(s.zoom.cutTransition, "aucune");
    assert.equal(s.music.durationSec, 0);
    assert.equal(s.audio.clipGuard, true);
  });
  it("le plan expose transitions et moments forts", () => {
    const settings = defaultSettings();
    settings.zoom.cutTransition = "zoom";
    settings.zoom.cutTransitionMinGapSec = 1;
    settings.effects.manual = [{ id: "i", kind: "impact", start: 2, duration: 0.4, intensity: 0.6, source: "manuel" }];
    const plan = buildEditPlan({ settings, source: { kind: "project", path: "s.mp4" }, info, silences: [{ start: 3, end: 4 }, { start: 7, end: 8 }], transcript: null, sfxLibrary: BUILTIN_SFX });
    assert.ok(plan.cutTransitions.length >= 1);
    assert.ok(plan.musicDips.some((d) => d.start <= 2 && d.end >= 2));
  });
});
