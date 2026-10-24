import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { cutFadeGain, duckGain, fadeGain, musicVolumeAt } from "../../src/editor/audio.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { BUILTIN_PRESETS, applyPreset, defaultSettings } from "../../src/editor/presets.ts";
import { BUILTIN_SFX, buildSfxEvents } from "../../src/editor/sfx.ts";
import type { MediaInfo, Transcript } from "../../src/editor/types.ts";
import { ZOOM_PRESETS, cameraAt, computeFraming, makeZoom, zoomEnd } from "../../src/editor/zoom.ts";

const anchor = { x: 0.5, y: 0.4 };
const opts = { maxScale: 1.35, anchorX: 0.5, anchorY: 0.4 };

describe("zooms", () => {
  it("durée totale = entrée + maintien + retour", () => {
    const z = makeZoom("rapideIn", 2, 1, anchor, "manuel");
    const p = ZOOM_PRESETS.rapideIn;
    assert.ok(Math.abs(zoomEnd(z) - z.start - (p.duration + p.hold + p.returnDuration)) < 1e-9);
  });
  it("atteint l'échelle cible à la fin de l'entrée puis revient à 1", () => {
    const z = makeZoom("rapideIn", 2, 1, anchor, "manuel");
    assert.ok(Math.abs(cameraAt(2 + z.duration, [z], 1, opts).scale - z.toScale) < 1e-9);
    assert.equal(cameraAt(zoomEnd(z) + 0.01, [z], 1, opts).scale, 1);
  });
  it("est déterministe : même instant → même état, quel que soit l'ordre", () => {
    const zs = [makeZoom("punchline", 1, 1, anchor, "manuel"), makeZoom("panoramique", 4, 1, anchor, "manuel")];
    const a = cameraAt(4.7, zs, 1.1, opts);
    cameraAt(1.1, zs, 1, opts);
    assert.deepEqual(cameraAt(4.7, zs, 1.1, opts), a);
  });
  it("ne descend jamais sous 1 et respecte le maximum", () => {
    const z = { ...makeZoom("revelation", 0, 1.5, anchor, "manuel"), fromScale: 2 };
    for (let t = 0; t < 3; t += 0.05) {
      const c = cameraAt(t, [z], 1, opts);
      assert.ok(c.scale >= 1 && c.scale <= 1.35);
    }
  });
  it("borne le déplacement pour que l'image couvre le cadre, même avec un déplacement excessif", () => {
    const z = { ...makeZoom("panoramique", 0, 1, anchor, "manuel"), panX: 0.5 };
    const c = cameraAt(z.duration, [z], 1, opts);
    const f = computeFraming({ scale: c.scale, maxScale: 1.35, panX: c.panX, panY: c.panY, shiftX: 0, face: { x: 0.5, y: 0.4, h: 0.2, known: false }, target: { x: 0.5, y: 0.36 }, recenter: 0 });
    assert.ok(f.tx <= 1e-9 && f.scale + f.tx >= 1 - 1e-9);
  });
});

describe("événements SFX", () => {
  const s = defaultSettings().sfx;
  const zooms = [makeZoom("punchline", 1, 1, anchor, "manuel"), makeZoom("punchline", 1.2, 1, anchor, "manuel"), makeZoom("punchline", 5, 1, anchor, "manuel")];
  it("chaque son est relié à un zoom et précède légèrement le mouvement", () => {
    const { events } = buildSfxEvents([zooms[2]], [], [], BUILTIN_SFX, s, 30);
    const sw = events.find((e) => e.category === "swoosh")!;
    assert.ok(Math.abs(sw.time - (5 - 0.08)) < 1e-9);
    assert.ok(events.some((e) => e.category === "impact"));
  });
  it("respecte l'écart minimal dans une catégorie et le plancher global", () => {
    const { events } = buildSfxEvents(zooms, [], [], BUILTIN_SFX, s, 30);
    const all = events.map((e) => e.time).sort((a, b) => a - b);
    for (let i = 1; i < all.length; i++) assert.ok(all[i] - all[i - 1] >= 0.15 - 1e-9);
    for (const cat of new Set(events.map((e) => e.category))) {
      const ts = events.filter((e) => e.category === cat).map((e) => e.time).sort((a, b) => a - b);
      for (let i = 1; i < ts.length; i++) assert.ok(ts[i] - ts[i - 1] >= s.minGapSec - 1e-9, cat);
    }
  });
  it("ignore une catégorie désactivée et signale une catégorie sans fichier", () => {
    const off = buildSfxEvents([zooms[2]], [], [], BUILTIN_SFX, { ...s, categories: { ...s.categories, swoosh: false } }, 30);
    assert.ok(!off.events.some((e) => e.category === "swoosh"));
    const none = buildSfxEvents([], [], [], [], { ...s, manual: [{ time: 1, category: "ambiance", volume: 1 }] }, 30);
    assert.deepEqual(none.skipped, ["ambiance"]);
    assert.equal(none.events.length, 0);
  });
  it("deux sons identiques au même instant gardent des identifiants uniques", () => {
    const media = { kind: "project" as const, path: "sfx/pop.wav" };
    const twice = [1, 2].map(() => ({ time: 1, category: "pop" as const, volume: 1, media }));
    const { events } = buildSfxEvents([], [], [], BUILTIN_SFX, { ...s, manual: twice }, 30);
    assert.equal(events.length, 2);
    assert.equal(new Set(events.map((e) => e.id)).size, 2);
  });
  it("alterne les fichiers d'une catégorie", () => {
    const lib = [...BUILTIN_SFX, { id: "x2", category: "pop" as const, label: "pop 2", media: { kind: "project" as const, path: "sfx/pop2.wav" }, durationSec: 0.1 }];
    const pages = [0, 2, 4].map((t) => ({ start: t, end: t + 1, words: [] }));
    const { events } = buildSfxEvents([], pages, [], lib, { ...s, onZoom: false, onCaptionPop: true }, 30);
    assert.notEqual(events[0].assetId, events[1].assetId);
  });
});

describe("audio", () => {
  it("fondus d'entrée et de sortie", () => {
    assert.equal(fadeGain(0, 10, 1, 1), 0);
    assert.equal(fadeGain(0.5, 10, 1, 1), 0.5);
    assert.equal(fadeGain(5, 10, 1, 1), 1);
    assert.equal(fadeGain(9.75, 10, 1, 1), 0.25);
  });
  it("ducking : baissé pendant la voix, rampes avant/après, plein volume sinon", () => {
    const voice = [{ start: 2, end: 4 }];
    assert.equal(duckGain(3, voice, 0.3, 0.2, 0.5), 0.3);
    assert.equal(duckGain(10, voice, 0.3, 0.2, 0.5), 1);
    const before = duckGain(1.9, voice, 0.3, 0.2, 0.5);
    assert.ok(before < 1 && before > 0.3);
    const after = duckGain(4.25, voice, 0.3, 0.2, 0.5);
    assert.ok(Math.abs(after - 0.65) < 1e-9);
  });
  it("le ducking dépend de la voix réelle : sans voix, pas d'atténuation", () => {
    const m = { ...defaultSettings().music, enabled: true, volume: 0.5, fadeInSec: 0, fadeOutSec: 0 };
    assert.equal(musicVolumeAt(3, 10, m, []), 0.5);
  });
  it("micro-fondu aux coupes uniquement côté coupe", () => {
    assert.equal(cutFadeGain(0, 30, 1, true, false), 1);
    assert.equal(cutFadeGain(0, 30, 1, false, false), 0.5);
    assert.equal(cutFadeGain(29, 30, 1, false, true), 1);
  });
});

describe("plan de montage complet", () => {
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

  it("sans détection de silence : aucune coupe et un avertissement explicite", () => {
    const p = buildEditPlan({ ...base, settings: defaultSettings(), silences: null });
    assert.equal(p.durationInFrames, 300);
    assert.ok(p.warnings.some((w) => w.includes("pas encore lancée")));
  });
  it("avec silences : durée réduite, sous-titres et zoom sur le chiffre", () => {
    const p = buildEditPlan({ ...base, settings: defaultSettings(), silences: [{ start: 2, end: 5 }] });
    assert.ok(p.durationInFrames < 300);
    const all = p.captions.pages.flatMap((x) => x.words);
    assert.equal(all.length, 2);
    assert.ok(all[1].emphasis, "un chiffre est un mot-clé");
    assert.ok(p.zooms.some((z) => z.source === "auto-mot-cle"));
    assert.ok(p.voiceIntervals.length >= 1);
  });
  it("sans mot-clé, zoom au début de chaque phrase avec écart minimal", async () => {
    const { buildZoomEvents } = await import("../../src/editor/zoom.ts");
    const w = (text: string, start: number) => ({ text, start, end: start + 0.3, emphasis: false, estimated: false });
    const pages = [
      { start: 0, end: 1, words: [w("Bonjour", 0), w("tout", 0.4), w("le", 0.7)] },
      { start: 1, end: 2, words: [w("monde.", 1)] },
      { start: 2, end: 3, words: [w("Aujourd'hui", 2.2)] },
      { start: 6, end: 7, words: [w("Ensuite.", 6)] },
      { start: 7.2, end: 8, words: [w("Enfin", 7.2)] },
    ];
    const s = { ...defaultSettings().zoom, onKeywords: false, minGapSec: 2.5 };
    const zs = buildZoomEvents(pages, 10, s);
    // Débuts de phrase (ponctuation, pause ≥ 0,3 s, majuscule — src/editor/sentences.ts) : « Bonjour » (0 s),
    // « Aujourd'hui » (2,2 s, trop proche du 1er zoom), « Ensuite. » (6 s : 2,7 s de silence avant), « Enfin »
    // (7,2 s, trop proche du zoom de 6 s). Le zoom démarre SUR le premier mot de la phrase.
    assert.deepEqual(zs.map((z) => [z.source, Math.round(z.start * 100) / 100]), [["auto-phrase", 0], ["auto-phrase", 6]]);
    // L'écart minimal se compte depuis la FIN du zoom précédent (entrée + maintien + retour).
    assert.ok(zs.every((z, i) => i === 0 || z.start - zoomEnd(zs[i - 1]) >= 2.5));
  });
  it("est déterministe", () => {
    const a = buildEditPlan({ ...base, settings: defaultSettings(), silences: [{ start: 2, end: 5 }] });
    const b = buildEditPlan({ ...base, settings: defaultSettings(), silences: [{ start: 2, end: 5 }] });
    assert.deepEqual(a, b);
  });
  it("fonctionne sans transcription ni médias facultatifs", () => {
    const s = applyPreset(defaultSettings(), BUILTIN_PRESETS.find((x) => x.id === "sobre")!);
    const p = buildEditPlan({ ...base, transcript: null, sfxLibrary: [], settings: { ...s, music: { ...s.music, enabled: true } }, silences: [] });
    assert.equal(p.captions.pages.length, 0);
    assert.equal(p.music.enabled, false);
    assert.ok(p.warnings.some((w) => w.includes("aucun fichier choisi")));
  });
  it("chaque preset produit un plan valide", () => {
    for (const preset of BUILTIN_PRESETS) {
      const p = buildEditPlan({ ...base, settings: applyPreset(defaultSettings(), preset), silences: [{ start: 2, end: 5 }] });
      assert.ok(p.durationInFrames > 0, preset.id);
    }
  });
});
