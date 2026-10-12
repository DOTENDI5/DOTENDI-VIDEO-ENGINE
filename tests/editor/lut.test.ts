import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { applyLutToPixels, blendLut, cubeToText, guessLutCategory, lookup, parseCube, writeCube } from "../../src/editor/lut.ts";
import { lutFilterGraph } from "../../src/server/grading.ts";

// LUT de test « chaude » : déterministe, créée ici.
const warm = (r: number, g: number, b: number): [number, number, number] => [r * 0.9 + 0.1 * Math.sqrt(r), g * 0.97 + 0.02, b * 0.82];

describe("lecture des fichiers .cube", () => {
  it("lit une LUT 3D valide", () => {
    const l = parseCube(writeCube("Test", 5, warm));
    assert.equal(l.size, 5);
    assert.equal(l.title, "Test");
    assert.equal(l.data.length, 125 * 3);
  });
  it("refuse les fichiers invalides avec un message clair", () => {
    assert.throws(() => parseCube("TITLE x\n0 0 0\n"), /LUT_3D_SIZE absent/);
    assert.throws(() => parseCube("LUT_1D_SIZE 4\n0 0 0\n"), /1D/);
    assert.throws(() => parseCube("LUT_3D_SIZE 2\n0 0 0\n1 1 1\n"), /Nombre de valeurs/);
    assert.throws(() => parseCube("LUT_3D_SIZE 2\n" + "0 x 0\n".repeat(8)), /invalides/);
    assert.throws(() => parseCube("LUT_3D_SIZE 1000\n"), /hors limites/);
  });
  it("identité : la couleur ressort inchangée", () => {
    const id = parseCube(writeCube("id", 17, (r, g, b) => [r, g, b]));
    const [r, g, b] = lookup(id, 0.31, 0.62, 0.93);
    assert.ok(Math.abs(r - 0.31) < 1e-5 && Math.abs(g - 0.62) < 1e-5 && Math.abs(b - 0.93) < 1e-5);
  });
  it("hypothèse de catégorie d'après le nom (à confirmer)", () => {
    assert.equal(guessLutCategory("SLog3_to_Rec709.cube")?.category, "conversion technique");
    assert.equal(guessLutCategory("ACES_to_P3.cube")?.category, "transformation de gamut");
    assert.equal(guessLutCategory("teal orange.cube"), null);
  });
});

describe("intensité : 0 % = original, 100 % = look complet", () => {
  const lut = parseCube(writeCube("w", 17, warm));
  const px = () => Uint8ClampedArray.from([200, 120, 60, 255, 10, 200, 240, 255]);
  it("0 % restitue exactement l'original", () => {
    assert.deepEqual([...applyLutToPixels(px(), 4, lut, 0)], [...px()]);
  });
  it("50 % est à mi-chemin entre l'original et le look complet", () => {
    const full = applyLutToPixels(px(), 4, lut, 1);
    const half = applyLutToPixels(px(), 4, lut, 0.5);
    const orig = px();
    for (let i = 0; i < orig.length; i++) if (i % 4 !== 3) assert.ok(Math.abs(half[i] - (orig[i] + full[i]) / 2) <= 1, `canal ${i}`);
  });
});

describe("LUT pré-mélangée (utilisée au rendu)", () => {
  it("appliquer la LUT mélangée = mélanger original et LUT (à l'arrondi près)", () => {
    const lut = parseCube(writeCube("w", 17, warm));
    for (const k of [0.25, 0.5, 0.8]) {
      const blended = blendLut(lut, k);
      for (const c of [[0.1, 0.5, 0.9], [0.83, 0.42, 0.27], [0.5, 0.5, 0.5]] as [number, number, number][]) {
        const full = lookup(lut, ...c);
        const viaBlend = lookup(blended, ...c);
        for (let i = 0; i < 3; i++) assert.ok(Math.abs(viaBlend[i] - (c[i] * (1 - k) + full[i] * k)) < 1e-5, `k=${k}`);
      }
    }
  });
  it("la LUT mélangée se relit à l'identique (format .cube valide)", () => {
    const b = blendLut(parseCube(writeCube("w", 9, warm)), 0.5);
    const again = parseCube(cubeToText(b));
    assert.equal(again.size, 9);
    assert.ok(Math.abs(again.data[100] - b.data[100]) < 1e-5);
  });
});

describe("le rendu FFmpeg donne le même résultat que l'aperçu", () => {
  const ffmpeg = spawnSync("ffmpeg", ["-hide_banner", "-version"]).status === 0;
  it("écart ≤ 1 niveau en moyenne et ≤ 3 au pire, à 0 %, 50 % et 100 %", { skip: !ffmpeg }, () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "lut test é "));
    writeFileSync(path.join(dir, "look.cube"), writeCube("w", 17, warm));
    const W = 96;
    const H = 54;
    const src = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", `testsrc2=size=${W}x${H}:rate=1`, "-frames:v", "1", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
    assert.equal(src.status, 0, String(src.stderr));
    const input = new Uint8Array(src.stdout);
    for (const k of [0, 0.5, 1]) {
      const graph = lutFilterGraph("look.cube", k, "rgb");
      const out = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-i", "-", "-vf", graph, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], { input, cwd: dir, maxBuffer: 1 << 24 });
      assert.equal(out.status, 0, String(out.stderr));
      const viaFfmpeg = new Uint8Array(out.stdout);
      const viaJs = applyLutToPixels(Uint8Array.from(input), 3, parseCube(writeCube("w", 17, warm)), k);
      let sum = 0;
      let max = 0;
      for (let i = 0; i < viaJs.length; i++) {
        const d = Math.abs(viaJs[i] - viaFfmpeg[i]);
        sum += d;
        max = Math.max(max, d);
      }
      const mean = sum / viaJs.length;
      assert.ok(mean <= 1 && max <= 3, `intensité ${k} : écart moyen ${mean.toFixed(3)}, max ${max}`);
    }
  });
});
