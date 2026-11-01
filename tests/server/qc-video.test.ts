import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { parseBlackDetect, parseFreezeDetect, parseSilences, qcVideo } from "../../src/server/qc-video.ts";

describe("lecture des sorties FFmpeg", () => {
  it("blackdetect", () => {
    const r = parseBlackDetect("[blackdetect @ 0x1] black_start:0 black_end:1.2 black_duration:1.2\n[blackdetect @ 0x1] black_start:5.5 black_end:6 black_duration:0.5");
    assert.deepEqual(r, [{ start: 0, end: 1.2 }, { start: 5.5, end: 6 }]);
  });
  it("freezedetect, y compris un gel qui court jusqu'à la fin", () => {
    const r = parseFreezeDetect("lavfi.freezedetect.freeze_start: 3.2\nlavfi.freezedetect.freeze_end: 5.3\nlavfi.freezedetect.freeze_start: 8", 10);
    assert.deepEqual(r, [{ start: 3.2, end: 5.3 }, { start: 8, end: 10 }]);
  });
  it("silencedetect, y compris un silence qui court jusqu'à la fin", () => {
    const r = parseSilences("[silencedetect @ 0x1] silence_start: 2\n[silencedetect @ 0x1] silence_end: 4.5 | silence_duration: 2.5\n[silencedetect @ 0x1] silence_start: 9", 10);
    assert.deepEqual(r, [{ start: 2, end: 4.5 }, { start: 9, end: 10 }]);
  });
});

const hasFfmpeg = (() => {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

describe("contrôle qualité d'un MP4 synthétique (généré par FFmpeg, aucun rush)", { skip: !hasFfmpeg && "FFmpeg absent" }, () => {
  it("détecte l'image noire au début et le silence, accepte les dimensions et la cadence", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "qc-video-"));
    const file = path.join(dir, "essai.mp4");
    try {
      execFileSync(
        "ffmpeg",
        [
          "-hide_banner", "-loglevel", "error", "-y",
          "-f", "lavfi", "-i", "testsrc2=s=360x640:r=30:d=5",
          "-f", "lavfi", "-i", "sine=frequency=440:duration=5",
          "-vf", "format=yuv420p,eq=brightness=-1:enable='lt(t,1)'",
          "-af", "volume=0:enable='between(t,2,4.5)'",
          "-c:v", "libx264", "-c:a", "aac", "-shortest", file,
        ],
        { stdio: "ignore" },
      );
      const r = await qcVideo(file, { width: 360, height: 640, fps: 30, durationSec: 5 });
      assert.ok(r.issues.some((i) => i.level === "erreur" && i.where === "début"), JSON.stringify(r.issues));
      assert.ok(r.issues.some((i) => i.message.startsWith("silence")), JSON.stringify(r.issues));
      assert.equal(r.ok, false);
      assert.ok(!r.issues.some((i) => i.where === "fichier"), "dimensions, cadence et durée conformes");
      assert.equal(r.metrics.fps, 30);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
