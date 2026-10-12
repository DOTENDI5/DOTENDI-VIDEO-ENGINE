import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import type { MediaInfo, Transcript } from "../../src/editor/types.ts";
import { recommendBroll, recommendMusicVolume, recommendSfx } from "../../src/library/recommend.ts";
import type { AssetEntry, RoleHypothesis } from "../../src/library/types.ts";

const asset = (id: string, type: AssetEntry["type"], patch: Partial<AssetEntry> = {}): AssetEntry => ({
  id, type, name: `${id}.wav`, path: `assets/x/${id}`, origin: "bibliotheque", category: "", subcategory: null, format: "wav", sizeBytes: 1, durationSec: 0.3,
  width: null, height: null, fps: null, sampleRate: null, channels: null, hash: id, mtimeMs: 0, tags: [], keywords: [], mood: [], intensity: null, energy: null,
  emotion: [], useCases: [], verifiedSubjects: [], momentsOfInterest: [], license: { status: "inconnue", name: null, source: null, url: null, restrictions: null },
  roleHypotheses: [], audio: null, video: null, font: null, lottie: null, lut: null, verified: false, validation: { status: "incomplet", missing: [], errors: [] }, duplicateOf: [], notes: null, ...patch,
});
const role = (r: RoleHypothesis["role"], c: number): RoleHypothesis[] => [{ role: r, confidence: c, reasons: [`test ${r}`] }];

const info: MediaInfo = { durationSec: 24, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const words = "Votre entreprise mérite des clients. Le bureau est prêt. Nous analysons les données.".split(" ");
const transcript: Transcript = {
  version: 1, language: "fr", source: "manual", model: null, edited: false, warnings: [], createdAt: "", segments: [],
  words: words.map((text, i) => ({ id: `w${i}`, text, start: 1 + i * 1.6, end: 1 + i * 1.6 + 0.5, confidence: null, timing: "manual" as const })),
};
const planWith = (patch: (s: ReturnType<typeof defaultSettings>) => void) => {
  const s = defaultSettings();
  s.silence.enabled = false;
  s.sfx.enabled = false;
  patch(s);
  return buildEditPlan({ settings: s, source: { kind: "project", path: "s.mp4" }, info, silences: null, transcript, sfxLibrary: [] });
};

describe("recommandations SFX", () => {
  const lib = [asset("whoosh", "sfx", { roleHypotheses: role("whoosh", 0.8) }), asset("impact", "sfx", { roleHypotheses: role("impact", 0.8) }), asset("pop", "sfx", { roleHypotheses: role("pop", 0.7) })];
  const plan = planWith((s) => {
    s.zoom.onKeywords = false;
    s.zoom.onSentences = false;
    s.zoom.manual = [];
    s.captions.keywords = ["clients"];
    s.zoom.cutTransition = "aucune";
    s.effects.manual = [{ id: "c", kind: "compteur", start: 8, duration: 2, intensity: 0.6, value: 100, source: "manuel" }];
  });
  plan.zooms = [{ id: "z", kind: "punchline", start: 3, duration: 0.18, fromScale: 1, toScale: 1.18, anchorX: 0.5, anchorY: 0.4, panX: 0, panY: 0, easing: "spring", hold: 1, returnDuration: 0.5, returnEasing: "easeInOut", intensity: 1, source: "manuel" }];

  it("propose un whoosh avant le zoom et un impact à la fin de l'entrée, avec raison et confiance", () => {
    const { suggestions } = recommendSfx(plan, lib);
    const w = suggestions.find((s) => s.trigger.type === "zoom-in")!;
    const i = suggestions.find((s) => s.trigger.type === "impact")!;
    assert.equal(w.assetId, "whoosh");
    assert.ok(Math.abs(w.time - 2.92) < 1e-9);
    assert.ok(Math.abs(i.time - 3.18) < 1e-9);
    assert.equal(i.assetId, "impact");
    for (const s of [w, i]) {
      assert.ok(s.reason.length > 10 && s.confidence > 0 && s.confidence <= 1);
      assert.ok(s.usefulDurationSec !== null);
    }
    assert.deepEqual(w.conflicts, [], "swoosh + impact espacés de 0,26 s : duo voulu, pas un conflit");
  });
  it("accent sur le mot-clé et sur le compteur, pas sur chaque sous-titre", () => {
    const { suggestions } = recommendSfx(plan, lib);
    assert.equal(suggestions.filter((s) => s.trigger.type === "mot-cle").length, 1);
    assert.ok(suggestions.some((s) => s.trigger.type === "chiffre" && s.time === 8));
    assert.ok(suggestions.length < plan.captions.pages.length + 3);
  });
  it("rôle absent de la bibliothèque : signalé comme manquant, aucun fichier inventé", () => {
    const { suggestions, missing } = recommendSfx(plan, [lib[0]]);
    assert.ok(suggestions.every((s) => s.assetId === "whoosh"));
    assert.ok(missing.some((m) => m.role === "impact"));
  });
  it("conflit signalé avec un SFX déjà placé", () => {
    const p2 = { ...plan, sfx: [{ id: "x", time: 2.95, category: "whoosh" as const, assetId: "a", media: { kind: "builtin" as const, path: "a.wav" }, volume: 1, trigger: "manuel" as const }] };
    const s = recommendSfx(p2, lib).suggestions.find((x) => x.trigger.type === "zoom-in")!;
    assert.ok(s.conflicts.length > 0);
  });
  it("préserve les longues pauses : rien dans un silence de plus de 1,2 s (hors transitions)", () => {
    const p3 = { ...plan, voiceIntervals: [{ start: 0, end: 2 }, { start: 5, end: 24 }] };
    assert.ok(!recommendSfx(p3, lib).suggestions.some((s) => s.time > 2.05 && s.time < 4.95 && s.trigger.type !== "transition"));
  });
});

describe("recommandations B-roll", () => {
  const plan = planWith(() => {});
  it("un sujet vérifié donne une confiance élevée ; un nom de fichier seul reste plafonné et signalé", () => {
    const verified = asset("bureau", "broll", { durationSec: 5, verifiedSubjects: ["bureau"] });
    const nameOnly = asset("donnees", "broll", { durationSec: 5, tags: [{ value: "donnees", source: "nom-de-fichier" }] });
    const { suggestions } = recommendBroll(plan, [verified, nameOnly]);
    const v = suggestions.find((s) => s.assetId === "bureau")!;
    const n = suggestions.find((s) => s.assetId === "donnees")!;
    assert.ok(v.confidence > n.confidence);
    assert.ok(n.confidence <= 0.35 && n.reason.includes("vérifiez"));
  });
  it("aucun clip correspondant : la phrase est listée comme non couverte, rien n'est inventé", () => {
    const r = recommendBroll(plan, []);
    assert.equal(r.suggestions.length, 0);
    assert.ok(r.uncovered.length >= 1);
  });
});

describe("volume de musique recommandé", () => {
  it("calcule le gain à partir des LUFS mesurés et l'explique", () => {
    const r = recommendMusicVolume(-18, -12, true, 0.35);
    assert.equal(r.gainDb, -18);
    assert.equal(r.volume, 0.13);
    assert.ok(r.explanation.includes("−") || r.explanation.includes("-"));
    assert.ok(r.measured);
  });
  it("sans mesure : valeur prudente annoncée comme non mesurée", () => {
    const r = recommendMusicVolume(null, -12, true, 0.35);
    assert.equal(r.measured, false);
    assert.ok(r.volume <= 0.2);
  });
  it("n'amplifie jamais une musique trop faible", () => {
    const r = recommendMusicVolume(-14, -40, false, 1);
    assert.equal(r.volume, 1);
    assert.ok(r.explanation.includes("pas d'amplification"));
  });
});
