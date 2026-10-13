import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type Box, decodeYunet, fitInput, nms, pickMainFace, toSample } from "../../src/editor/face-detect-decode.ts";
import { stripSegments } from "../../src/editor/face-strip.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";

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

// ---------------- Mode du cadrage : automatique ou manuel ----------------
import { faceAt } from "../../src/editor/face.ts";
import type { FaceTrackInput } from "../../src/editor/face.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { BUILTIN_PRESETS, applyPreset, defaultSettings, stripProjectOnlySettings } from "../../src/editor/presets.ts";
import type { MediaInfo } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

const info: MediaInfo = { durationSec: 12, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const auto = (samples: FaceTrackInput["samples"]): FaceTrackInput => ({ source: "auto", detector: "test", samples });
const steady = (x: number) => auto(Array.from({ length: 61 }, (_, i) => ({ t: i / 5, x, y: 0.4, h: 0.25, confidence: 0.9 })));
const planWith = (mode: "auto" | "manuel", faceInput: FaceTrackInput | null) => {
  const s = defaultSettings();
  s.zoom.faceMode = mode;
  s.zoom.faceKeyframes = [{ t: 0, x: 0.2, y: 0.4, h: 0.25 }];
  return buildEditPlan({ settings: s, source: { kind: "project", path: "s.mp4" }, info, silences: [], transcript: null, sfxLibrary: [], faceInput });
};
const NOT_RUN = "Détection du visage non lancée : les zooms visent le point d'ancrage. Lancez « Détecter le visage » dans l'onglet Zooms & effets.";
const NONE_FOUND = "Aucun visage trouvé par la détection : les zooms visent le point d'ancrage.";

describe("mode du cadrage sur le visage", () => {
  it("un ancien projet sans faceMode s'ouvre en manuel", () => {
    const raw = defaultSettings() as unknown as { zoom: Record<string, unknown> };
    delete raw.zoom.faceMode;
    assert.equal(sanitizeSettings(raw).zoom.faceMode, "manuel");
  });
  it("une valeur inconnue redevient manuel", () => {
    const raw = defaultSettings() as unknown as { zoom: Record<string, unknown> };
    raw.zoom.faceMode = "n'importe quoi";
    assert.equal(sanitizeSettings(raw).zoom.faceMode, "manuel");
  });
  it("appliquer un profil ne change pas le mode du projet", () => {
    const base = defaultSettings();
    base.zoom.faceMode = "auto";
    const preset = { ...BUILTIN_PRESETS[0], patch: { ...BUILTIN_PRESETS[0].patch, zoom: { ...BUILTIN_PRESETS[0].patch.zoom, faceMode: "manuel" as const } } };
    assert.equal(applyPreset(base, preset).zoom.faceMode, "auto");
  });
  it("un profil enregistré ne capture pas le mode", () => {
    const s = defaultSettings();
    s.zoom.faceMode = "auto";
    assert.ok(!("faceMode" in (stripProjectOnlySettings(s).zoom ?? {})));
  });
  it("mode manuel : les repères manuels sont utilisés, la détection est ignorée", () => {
    assert.equal(planWith("manuel", steady(0.7)).face?.source, "manuel");
  });
  it("mode auto : la détection est utilisée, jamais les repères manuels", () => {
    const p = planWith("auto", steady(0.7));
    assert.equal(p.face?.source, "auto");
    near(faceAt(p.face, 1).x, 0.7, 1e-3);
  });
  it("mode auto sans analyse : pas de visage et avertissement explicite", () => {
    const p = planWith("auto", null);
    assert.equal(p.face, null);
    assert.ok(p.warnings.includes(NOT_RUN), p.warnings.join(" | "));
  });
  it("mode auto, aucun visage trouvé : avertissement dédié", () => {
    const p = planWith("auto", auto(Array.from({ length: 10 }, (_, i) => ({ t: i / 5, lost: true as const }))));
    assert.equal(p.face, null);
    assert.ok(p.warnings.includes(NONE_FOUND), p.warnings.join(" | "));
  });
  it("mode auto, intro sans visage : point d'ancrage au début, visage ensuite", () => {
    const samples: FaceTrackInput["samples"] = [
      ...Array.from({ length: 15 }, (_, i) => ({ t: i / 5, lost: true as const })),
      ...Array.from({ length: 46 }, (_, i) => ({ t: 3 + i / 5, x: 0.7, y: 0.4, h: 0.25, confidence: 0.9 })),
    ];
    const p = planWith("auto", auto(samples));
    assert.equal(faceAt(p.face, 0.5).known, false);
    near(faceAt(p.face, 5).x, 0.7, 1e-3);
  });
});

describe("profils : réglages propres au projet (revue de branche, constat 3)", () => {
  it("un profil enregistré ne capture pas les repères de visage", () => {
    const s = defaultSettings();
    s.zoom.faceKeyframes = [{ t: 1, x: 0.3, y: 0.4, h: 0.2 }];
    assert.ok(!("faceKeyframes" in (stripProjectOnlySettings(s).zoom ?? {})));
  });
  it("appliquer un profil garde les repères de visage du projet", () => {
    const base = defaultSettings();
    base.zoom.faceKeyframes = [{ t: 2, x: 0.6, y: 0.4, h: 0.2 }];
    const preset = { ...BUILTIN_PRESETS[0], patch: { ...BUILTIN_PRESETS[0].patch, zoom: { ...BUILTIN_PRESETS[0].patch.zoom, faceKeyframes: [{ t: 9, x: 0.1, y: 0.1, h: 0.1 }] } } };
    assert.deepEqual(applyPreset(base, preset).zoom.faceKeyframes, [{ t: 2, x: 0.6, y: 0.4, h: 0.2 }]);
  });
});

describe("bande de présence du visage (temps du montage)", () => {
  const at = (t: number) => ({ t, x: 0.5, y: 0.4, h: 0.2, confidence: 0.9 });
  const lost = (t: number) => ({ t, lost: true as const });
  const planOf = (kept: { start: number; end: number }[]) => {
    const timeline = buildTimeline(kept, 30);
    return { timeline, fps: 30, durationInFrames: timeline.totalFrames };
  };
  it("fusionne les échantillons voisins de même état", () => {
    const segs = stripSegments(planOf([{ start: 0, end: 2 }]), { source: "auto", detector: "x", samples: [at(0), at(0.2), at(0.4), lost(0.6), lost(0.8), at(1)] });
    assert.deepEqual(
      segs.map((g) => [g.found, Number(g.start.toFixed(3)), Number(g.end.toFixed(3))]),
      [[true, 0, 0.6], [false, 0.6, 1], [true, 1, 1.2]],
    );
  });
  it("ignore les passages coupés et place le reste dans le temps du montage", () => {
    // Source 0..1 gardée, 1..3 coupée, 3..4 gardée : l'échantillon à 3 s tombe à 1 s du montage.
    const segs = stripSegments(planOf([{ start: 0, end: 1 }, { start: 3, end: 4 }]), { source: "auto", detector: "x", samples: [at(0.8), at(2), lost(3)] });
    assert.deepEqual(segs.map((g) => [g.found, Number(g.start.toFixed(3))]), [[true, 0.8], [false, 1]]);
  });
  it("une détection peu sûre est affichée perdue, comme le suivi l'ignore", () => {
    const [g] = stripSegments(planOf([{ start: 0, end: 1 }]), { source: "auto", detector: "x", samples: [{ ...at(0), confidence: 0.3 }] });
    assert.equal(g.found, false);
  });
});
