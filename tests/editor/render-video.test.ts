import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { browserDecodableSource } from "../../src/editor/render-video.ts";
import type { MediaInfo } from "../../src/editor/types.ts";

const color = { pixFmt: "yuv420p", space: "bt709", transfer: "bt709", primaries: "bt709", range: "tv", bitDepth: 8, hdr: false };
const info = (o: Partial<MediaInfo> = {}): MediaInfo => ({
  durationSec: 30, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac",
  sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mov,mp4,m4a,3gp,3g2,mj2", rotation: 0, color, ...o,
});

describe("décodage de la source par Chrome pendant le rendu", () => {
  it("accepte une source H.264 SDR sans rotation", () => {
    assert.equal(browserDecodableSource(info()), true);
  });
  it("garde OffthreadVideo pour une source HDR (la conversion de tons n'est faite que par le compositeur)", () => {
    assert.equal(browserDecodableSource(info({ color: { ...color, transfer: "arib-std-b67", primaries: "bt2020", hdr: true } })), false);
  });
  it("garde OffthreadVideo quand l'espace couleur est inconnu (anciens projets)", () => {
    assert.equal(browserDecodableSource(info({ color: undefined })), false);
  });
  it("garde OffthreadVideo pour les autres codecs (HEVC, ProRes…)", () => {
    assert.equal(browserDecodableSource(info({ videoCodec: "hevc" })), false);
    assert.equal(browserDecodableSource(info({ videoCodec: "prores" })), false);
  });
  it("garde OffthreadVideo pour une vidéo tournée (métadonnée de rotation)", () => {
    assert.equal(browserDecodableSource(info({ rotation: 90 })), false);
  });
  it("garde OffthreadVideo pour une source 10 bits", () => {
    assert.equal(browserDecodableSource(info({ color: { ...color, pixFmt: "yuv420p10le", bitDepth: 10 } })), false);
  });
});
