import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type Box, decodeYunet, fitInput, nms, pickMainFace, toSample } from "../../src/editor/face-detect-decode.ts";

const DYN = { fixedW: null, fixedH: null };
const YUNET = { fixedW: 640, fixedH: 640 };
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

/** Sorties YuNet nulles pour une entrée w×h, avec une cellule remplie au stride 8. */
const outputs = (w: number, h: number, cell: { row: number; col: number; cls: number; obj: number; bbox: number[] }) => {
  const out: Record<string, { data: Float32Array; dims: number[] }> = {};
  for (const s of [8, 16, 32]) {
    const n = (w / s) * (h / s);
    out[`cls_${s}`] = { data: new Float32Array(n), dims: [1, n, 1] };
    out[`obj_${s}`] = { data: new Float32Array(n), dims: [1, n, 1] };
    out[`bbox_${s}`] = { data: new Float32Array(n * 4), dims: [1, n, 4] };
    out[`kps_${s}`] = { data: new Float32Array(n * 10), dims: [1, n, 10] };
  }
  const idx = cell.row * (w / 8) + cell.col;
  out.cls_8.data[idx] = cell.cls;
  out.obj_8.data[idx] = cell.obj;
  out.bbox_8.data.set(cell.bbox, idx * 4);
  return out;
};

describe("détection du visage : taille d'analyse", () => {
  it("modèle dynamique, vidéo horizontale : 320 px de large, entrée complétée au multiple de 32", () => {
    assert.deepEqual(fitInput(1920, 1080, DYN), { frameW: 320, frameH: 180, inputW: 320, inputH: 192 });
  });
  it("modèle dynamique, vidéo verticale (rotation déjà appliquée)", () => {
    assert.deepEqual(fitInput(1080, 1920, DYN), { frameW: 320, frameH: 568, inputW: 320, inputH: 576 });
  });
  it("modèle fixe 640×640, vidéo horizontale : l'image tient dans le carré, proportions gardées", () => {
    assert.deepEqual(fitInput(1920, 1080, YUNET), { frameW: 640, frameH: 360, inputW: 640, inputH: 640 });
  });
  it("modèle fixe 640×640, vidéo de téléphone verticale", () => {
    assert.deepEqual(fitInput(1080, 1920, YUNET), { frameW: 360, frameH: 640, inputW: 640, inputH: 640 });
  });
});

describe("détection du visage : décodage YuNet", () => {
  const fit = { frameW: 64, frameH: 64, inputW: 64, inputH: 64 };
  it("décode une cellule : score = √(cls·obj), centre = (col + dx)·s, taille = exp(dw)·s", () => {
    const boxes = decodeYunet(outputs(64, 64, { row: 2, col: 3, cls: 0.81, obj: 0.81, bbox: [0, 0, Math.log(4), Math.log(4)] }), fit, 0.5);
    assert.equal(boxes.length, 1);
    near(boxes[0].x, 8, 1e-4);
    near(boxes[0].y, 0, 1e-4);
    near(boxes[0].w, 32, 1e-4);
    near(boxes[0].h, 32, 1e-4);
    near(boxes[0].score, 0.81, 1e-4);
  });
  it("ignore une détection sous le seuil", () => {
    assert.deepEqual(decodeYunet(outputs(64, 64, { row: 2, col: 3, cls: 0.4, obj: 0.4, bbox: [0, 0, 1, 1] }), fit, 0.5), []);
  });
});

describe("détection du visage : tri des boîtes", () => {
  const b = (x: number, y: number, w: number, h: number, score: number): Box => ({ x, y, w, h, score });
  it("NMS : deux boîtes qui se recouvrent fortement → seule la meilleure reste", () => {
    assert.deepEqual(nms([b(0, 0, 100, 100, 0.7), b(5, 5, 100, 100, 0.9)], 0.3), [b(5, 5, 100, 100, 0.9)]);
  });
  it("NMS : deux boîtes disjointes restent toutes les deux", () => {
    assert.equal(nms([b(0, 0, 50, 50, 0.7), b(200, 200, 50, 50, 0.9)], 0.3).length, 2);
  });
  it("visage principal = meilleur score × aire (un grand visage net bat un petit visage très sûr)", () => {
    assert.deepEqual(pickMainFace([b(0, 0, 20, 20, 0.9), b(100, 0, 60, 60, 0.7)]), b(100, 0, 60, 60, 0.7));
  });
  it("aucune boîte → aucun visage", () => {
    assert.equal(pickMainFace([]), null);
  });
});

describe("détection du visage : échantillon", () => {
  it("normalise par l'image AVANT complétion", () => {
    const s = toSample({ x: 80, y: 40, w: 64, h: 72, score: 0.9 }, 1.2, { frameW: 320, frameH: 180, inputW: 320, inputH: 192 });
    assert.ok(!("lost" in s));
    near(s.x, (80 + 32) / 320);
    near(s.y, (40 + 36) / 180);
    near(s.h, 72 / 180);
    near(s.confidence, 0.9);
    assert.equal(s.t, 1.2);
  });
  it("pas de visage → échantillon « perdu »", () => {
    assert.deepEqual(toSample(null, 1.2, { frameW: 320, frameH: 180, inputW: 320, inputH: 192 }), { t: 1.2, lost: true });
  });
});
