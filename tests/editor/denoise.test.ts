import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { DENOISE_FILTERS, applyDenoise, denoiseKey, denoiseNeed } from "../../src/editor/denoise.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import type { MediaInfo } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

const info: MediaInfo = { durationSec: 10, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const plan = (mode: "off" | "moderee" | "forte") => {
  const s = defaultSettings();
  s.audio.denoise = mode;
  return { s, p: buildEditPlan({ settings: s, source: { kind: "project", path: "source.mp4" }, info, silences: [], transcript: null, sfxLibrary: [] }) };
};

describe("réduction de bruit", () => {
  it("désactivée par défaut, et pour un ancien projet", () => {
    assert.equal(defaultSettings().audio.denoise, "off");
    const raw = defaultSettings() as unknown as { audio: Record<string, unknown> };
    delete raw.audio.denoise;
    assert.equal(sanitizeSettings(raw).audio.denoise, "off");
  });
  it("filtres mesurés : modéré (-10 dB de bruit) et fort (-20 dB), voix préservée", () => {
    assert.match(DENOISE_FILTERS.moderee, /afftdn=nr=12/);
    assert.match(DENOISE_FILTERS.forte, /afftdn=nr=40/);
    assert.match(DENOISE_FILTERS.forte, /highpass=f=90/);
  });
  it("aucun besoin quand elle est désactivée ou sans piste audio", () => {
    const { s, p } = plan("off");
    assert.equal(denoiseNeed(s, p.source.media, true), null);
    s.audio.denoise = "forte";
    assert.equal(denoiseNeed(s, p.source.media, false), null);
  });
  it("la clé dépend du média d'entrée (original ou étalonné) et du mode", () => {
    const a = denoiseKey({ kind: "project", path: "source.mp4" }, "forte");
    assert.notEqual(a, denoiseKey({ kind: "project", path: "graded/x.mp4" }, "forte"));
    assert.notEqual(a, denoiseKey({ kind: "project", path: "source.mp4" }, "moderee"));
  });
  it("remplace la vidéo principale par la version traitée quand elle est prête (original intact)", () => {
    const { s, p } = plan("forte");
    const need = denoiseNeed(s, p.source.media, true)!;
    const out = applyDenoise(p, s, [{ key: need.key, file: "denoised/forte.mp4" }]);
    assert.deepEqual(out.plan.source.media, { kind: "project", path: "denoised/forte.mp4" });
    assert.equal(out.missing, null);
    assert.deepEqual(p.source.media, { kind: "project", path: "source.mp4" });
  });
  it("pas encore préparée : le plan garde l'original et signale le besoin", () => {
    const { s, p } = plan("moderee");
    const out = applyDenoise(p, s, []);
    assert.deepEqual(out.plan.source.media, { kind: "project", path: "source.mp4" });
    assert.equal(out.missing?.mode, "moderee");
  });
});
