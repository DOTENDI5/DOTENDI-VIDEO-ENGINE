import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { frameTransformAt } from "../../src/editor/camera.ts";
import { buildFaceTrack, faceAt } from "../../src/editor/face.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import type { EditPlan, MediaInfo, ZoomEvent } from "../../src/editor/types.ts";
import { makeZoom, relativeScaleAt, resolveZoomContinuity } from "../../src/editor/zoom.ts";

const W = 1080;
const H = 1920;
const info: MediaInfo = { durationSec: 12, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const anchor = { x: 0.5, y: 0.38 };

const plan = (patch: (s: ReturnType<typeof defaultSettings>) => void, silences: { start: number; end: number }[] = []) => {
  const s = defaultSettings();
  s.silence.enabled = silences.length > 0;
  s.zoom.onKeywords = false;
  s.zoom.onSentences = false;
  s.zoom.alternateOnCuts = false;
  s.effects.fadeInSec = 0;
  s.effects.fadeOutSec = 0;
  patch(s);
  return buildEditPlan({ settings: s, source: { kind: "project", path: "s.mp4" }, info, silences, transcript: null, sfxLibrary: [] });
};

/** Parcourt toutes les images : plus grand saut d'échelle et de position du visage entre deux images (hors coupes). */
// Seuil d'à-coup : 0,008 d'échelle par image². Ancien code mesuré : départ easeOut ≈ 0,028,
// ressort de la punchline ≈ 0,115. Un mouvement doux (smootherstep) reste ≈ 0,005.
const scan = (p: EditPlan) => {
  const cuts = new Set(p.timeline.segments.map((s) => s.editStartFrame));
  let maxDs = 0;
  // À-coup = changement brutal de VITESSE d'une image à l'autre (un vrai saut ou un départ sec).
  let maxJerk = 0;
  let prevDs = 0;
  let maxFaceMovePx = 0;
  let prev: ReturnType<typeof frameTransformAt> | null = null;
  const all: ReturnType<typeof frameTransformAt>[] = [];
  for (let f = 0; f < p.durationInFrames; f++) {
    const c = frameTransformAt(p, f, W, H);
    all.push(c);
    // Couverture du cadre à chaque image.
    assert.ok(c.tx <= 1e-9 && c.scale + c.tx >= 1 - 1e-9 && c.ty <= 1e-9 && c.scale + c.ty >= 1 - 1e-9, `bande noire à l'image ${f}`);
    if (prev && !cuts.has(f)) {
      const ds = c.scale - prev.scale;
      maxDs = Math.max(maxDs, Math.abs(ds));
      maxJerk = Math.max(maxJerk, Math.abs(ds - prevDs));
      prevDs = ds;
      const sx = (c.scale * c.face.x + c.tx) * W;
      const sy = (c.scale * c.face.y + c.ty) * H;
      const px = (prev.scale * prev.face.x + prev.tx) * W;
      const py = (prev.scale * prev.face.y + prev.ty) * H;
      maxFaceMovePx = Math.max(maxFaceMovePx, Math.hypot(sx - px, sy - py));
    }
    prev = c;
  }
  return { maxDs, maxJerk, maxFaceMovePx, all };
};

const manualZooms = (zs: ZoomEvent[]) => (s: ReturnType<typeof defaultSettings>) => {
  s.zoom.manual = zs;
};

describe("caméra : continuité des zooms (mesurée image par image)", () => {
  it("zoom-in rapide puis retour : vitesse modérée, aucun à-coup, retour exact à 1", () => {
    const p = plan(manualZooms([makeZoom("rapideIn", 1, 0.7, anchor, "manuel")]));
    const r = scan(p);
    assert.ok(r.maxDs <= 0.02, `vitesse ${r.maxDs}`);
    assert.ok(r.maxJerk <= 0.008, `à-coup ${r.maxJerk}`);
    assert.equal(r.all[r.all.length - 1].scale, 1);
  });
  it("punchline : plus de dépassement de la cible (ancien ressort)", () => {
    const z = makeZoom("punchline", 1, 0.7, anchor, "manuel");
    const p = plan(manualZooms([z]));
    const r = scan(p);
    assert.ok(r.all.every((c) => c.scale <= z.toScale + 1e-9));
    assert.ok(r.maxDs <= 0.025, `vitesse ${r.maxDs}`);
    assert.ok(r.maxJerk <= 0.008, `à-coup ${r.maxJerk}`);
  });
  it("zoom qui démarre pendant le retour d'un autre : il part de l'échelle courante (plus de saut)", () => {
    const p = plan(manualZooms([makeZoom("rapideIn", 1, 0.7, anchor, "manuel"), makeZoom("rapideIn", 2.9, 0.7, anchor, "manuel")]));
    const r = scan(p);
    assert.ok(r.maxDs <= 0.025 && r.maxJerk <= 0.008, `vitesse ${r.maxDs} à-coup ${r.maxJerk}`);
  });
  it("zoom-out après un zoom-in : inverse le zoom-in jusqu'à 1, arrêt sans à-coup", () => {
    const zIn = { ...makeZoom("lentIn", 1, 1, anchor, "manuel"), returnDuration: 0 }; // reste zoomé
    const zOut = makeZoom("lentOut", 5, 1, anchor, "manuel");
    const p = plan(manualZooms([zIn, zOut]));
    const r = scan(p);
    assert.ok(r.maxDs <= 0.01);
    const outStart = Math.round(5 * 30);
    const outEnd = outStart + Math.round(zOut.duration * 30);
    assert.ok(Math.abs(r.all[outStart].scale - zIn.toScale) < 0.01, "le zoom-out part de l'échelle atteinte");
    assert.equal(r.all[outEnd + 1].scale, 1);
    // Fin douce : la vitesse tend vers 0 à l'arrivée.
    assert.ok(Math.abs(r.all[outEnd].scale - r.all[outEnd - 1].scale) < 0.001);
  });
  it("zoom-out seul (rien à dézoomer) : sans effet et signalé, au lieu d'un saut", () => {
    const p = plan(manualZooms([makeZoom("rapideOut", 2, 1, anchor, "manuel")]));
    assert.ok(scan(p).all.every((c) => c.scale === 1));
    assert.ok(p.warnings.some((w) => w.includes("sans effet")));
  });
  it("révélation placée sur une coupe : autorisée (saut masqué par la coupe)", () => {
    const silences = [{ start: 4, end: 5 }];
    const base = plan(() => {}, silences);
    const cut = base.timeline.segments[1].editStartFrame / 30;
    const p = plan(manualZooms([makeZoom("revelation", cut, 1, anchor, "manuel")]), silences);
    assert.equal(p.zooms.length, 1);
    assert.ok(scan(p).maxDs <= 0.03);
  });
  it("continuité résolue : le départ de chaque zoom égale l'échelle juste avant", () => {
    const zs = [makeZoom("rapideIn", 1, 1, anchor, "manuel"), makeZoom("reaction", 1.5, 1, anchor, "manuel"), makeZoom("rapideOut", 2, 1, anchor, "manuel")];
    const { events } = resolveZoomContinuity(zs, [], 30);
    for (let i = 1; i < events.length; i++) {
      assert.ok(Math.abs(events[i].fromScale - relativeScaleAt(events[i].start - 1e-6, events.slice(0, i))) < 1e-3);
    }
  });
});

describe("caméra : cadrage sur le visage", () => {
  const moving = (s: ReturnType<typeof defaultSettings>) => {
    s.zoom.manual = [{ ...makeZoom("lentIn", 0.5, 1.2, anchor, "manuel"), hold: 8, returnDuration: 0.8 }];
    // Visage qui se déplace de gauche à droite (repères manuels), puis petite hauteur.
    s.zoom.faceKeyframes = [
      { t: 0, x: 0.3, y: 0.35, h: 0.2 },
      { t: 4, x: 0.7, y: 0.4, h: 0.2 },
      { t: 8, x: 0.5, y: 0.38, h: 0.2 },
    ];
  };
  it("visage mobile : suivi sans tremblement (≤ 6 px par image) et sans bande noire", () => {
    const p = plan(moving);
    assert.ok(p.face, "trajectoire du visage construite");
    const r = scan(p);
    assert.ok(r.maxFaceMovePx <= 6, `déplacement ${r.maxFaceMovePx.toFixed(2)} px/image`);
  });
  it("le visage reste dans le cadre, front et menton compris, pendant le zoom", () => {
    const r = scan(plan(moving));
    for (const c of r.all) {
      const top = c.scale * (c.face.y - 0.75 * c.face.h) + c.ty;
      const bottom = c.scale * (c.face.y + 0.75 * c.face.h) + c.ty;
      assert.ok(top >= 0.02 && bottom <= 0.98, `front ${top.toFixed(3)} menton ${bottom.toFixed(3)}`);
    }
  });
  it("gros plan : l'échelle est plafonnée pour ne pas couper le visage", () => {
    const p = plan((s) => {
      s.zoom.maxScale = 2;
      s.zoom.manual = [{ ...makeZoom("rapideIn", 0.5, 1.5, anchor, "manuel"), toScale: 2, hold: 5 }];
      s.zoom.faceKeyframes = [{ t: 0, x: 0.5, y: 0.4, h: 0.45 }];
    });
    for (const c of scan(p).all) assert.ok(c.scale <= 0.8 / (0.45 * 1.5) + 1e-9);
  });
  it("visage momentanément perdu : maintien puis retour progressif, aucune discontinuité", () => {
    const track = buildFaceTrack(
      { source: "auto", detector: "test", samples: [{ t: 0, x: 0.3, y: 0.4, h: 0.2, confidence: 0.9 }, { t: 1, x: 0.3, y: 0.4, h: 0.2, confidence: 0.9 }, { t: 1.5, lost: true }, { t: 5, x: 0.7, y: 0.4, h: 0.2, confidence: 0.9 }] },
      8,
    )!;
    // Juste après la perte : position conservée.
    assert.ok(Math.abs(faceAt(track, 1.6).x - 0.3) < 0.02);
    // Perte prolongée : retour vers le cadrage par défaut (0,5), sans saut d'un échantillon à l'autre.
    assert.ok(Math.abs(faceAt(track, 3.5).x - 0.5) < 0.05);
    let maxStep = 0;
    for (let t = 0; t < 8; t += 1 / 30) maxStep = Math.max(maxStep, Math.abs(faceAt(track, t + 1 / 30).x - faceAt(track, t).x));
    assert.ok(maxStep < 0.02, `pas max ${maxStep}`);
    // Détection peu fiable ignorée.
    const noisy = buildFaceTrack({ source: "auto", detector: "test", samples: [{ t: 0, x: 0.9, y: 0.9, h: 0.2, confidence: 0.1 }] }, 2);
    assert.equal(noisy, null);
  });
  it("sans visage connu : zoom centré sur le point d'ancrage, et avertissement explicite", () => {
    const p = plan(manualZooms([makeZoom("rapideIn", 1, 1, anchor, "manuel")]));
    assert.equal(p.face, null);
    assert.ok(p.warnings.some((w) => w.includes("aucune position de visage")));
  });
  it("déterministe : même image → même cadrage, quel que soit l'ordre de calcul", () => {
    const p = plan(moving);
    const a = frameTransformAt(p, 150, W, H);
    frameTransformAt(p, 10, W, H);
    frameTransformAt(p, 299, W, H);
    assert.deepEqual(frameTransformAt(p, 150, W, H), a);
  });
});

describe("caméra : secousses et transitions sans bande noire", () => {
  it("shake et glissement : l'image couvre toujours le cadre", () => {
    const p = plan((s) => {
      s.effects.manual = [{ id: "sh", kind: "shake", start: 1, duration: 0.6, intensity: 1, source: "manuel" }, { id: "im", kind: "impact", start: 3, duration: 0.4, intensity: 1, source: "manuel" }];
      s.zoom.cutTransition = "glissement";
      s.zoom.cutTransitionMinGapSec = 0.5;
    }, [{ start: 2, end: 2.6 }, { start: 5, end: 5.6 }]);
    scan(p); // l'assertion de couverture est vérifiée à chaque image
  });
});
