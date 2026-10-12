import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { computeCutPlan, parseSilenceDetect, SILENCE_MODES } from "../../src/editor/silence.ts";
import { buildTimeline, editToSrc, mapInterval, srcToEdit } from "../../src/editor/timeline.ts";
import type { SilenceSettings } from "../../src/editor/types.ts";

const S: SilenceSettings = {
  enabled: true,
  mode: "personnalise",
  thresholdDb: -35,
  minSilenceSec: 0.3,
  paddingBeforeSec: 0.1,
  paddingAfterSec: 0.2,
  minKeepSec: 0.3,
  minCutSec: 0.05,
};
const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

describe("parseSilenceDetect", () => {
  it("lit les paires start/end et ferme un silence final ouvert", () => {
    const log = `[silencedetect @ 0x1] silence_start: 1.5
[silencedetect @ 0x1] silence_end: 2.25 | silence_duration: 0.75
[silencedetect @ 0x1] silence_start: 9.1`;
    assert.deepEqual(parseSilenceDetect(log, 10), [
      { start: 1.5, end: 2.25 },
      { start: 9.1, end: 10 },
    ]);
  });
  it("ramène un silence_start négatif à 0", () => {
    assert.deepEqual(parseSilenceDetect("silence_start: -0.002\nsilence_end: 0.8", 5), [{ start: 0, end: 0.8 }]);
  });
});

describe("computeCutPlan", () => {
  it("coupe un silence au DÉBUT en gardant la marge avant la parole", () => {
    const p = computeCutPlan([{ start: 0, end: 2 }], 10, S);
    assert.deepEqual(p.removed, [{ start: 0, end: 1.9 }]);
    assert.deepEqual(p.kept, [{ start: 1.9, end: 10 }]);
  });
  it("coupe un silence au MILIEU avec les deux marges", () => {
    const p = computeCutPlan([{ start: 4, end: 6 }], 10, S);
    assert.deepEqual(p.removed, [{ start: 4.2, end: 5.9 }]);
    assert.deepEqual(p.kept, [
      { start: 0, end: 4.2 },
      { start: 5.9, end: 10 },
    ]);
  });
  it("coupe un silence à la FIN en gardant la marge après la parole", () => {
    const p = computeCutPlan([{ start: 8, end: 10 }], 10, S);
    assert.deepEqual(p.removed, [{ start: 8.2, end: 10 }]);
    assert.deepEqual(p.kept, [{ start: 0, end: 8.2 }]);
  });
  it("ignore les silences plus courts que le minimum", () => {
    assert.equal(computeCutPlan([{ start: 4, end: 4.2 }], 10, S).removed.length, 0);
  });
  it("ne coupe rien quand la suppression est désactivée", () => {
    const p = computeCutPlan([{ start: 4, end: 6 }], 10, { ...S, enabled: false });
    assert.deepEqual(p.kept, [{ start: 0, end: 10 }]);
  });
  it("fusionne un segment conservé trop court au lieu de supprimer la parole", () => {
    // Parole de 4.0 à 4.15 seulement entre deux silences → segment conservé trop court.
    const p = computeCutPlan([{ start: 2, end: 4 }, { start: 4.15, end: 6 }], 10, { ...S, minKeepSec: 0.6 });
    const covers415 = p.kept.some((k) => k.start <= 4.0 && k.end >= 4.15);
    assert.ok(covers415, "la parole courte doit rester dans un segment conservé");
  });
  it("ne produit jamais un montage vide si tout est silence", () => {
    const p = computeCutPlan([{ start: 0, end: 10 }], 10, S);
    assert.deepEqual(p.kept, [{ start: 0, end: 10 }]);
  });
  it("les modes prudent et dynamique gardent des marges positives", () => {
    for (const m of Object.values(SILENCE_MODES)) {
      assert.ok(m.paddingBeforeSec > 0 && m.paddingAfterSec > 0);
    }
  });
});

describe("timeline et conversion des timestamps", () => {
  const tl = buildTimeline(
    [
      { start: 0, end: 4.2 },
      { start: 5.9, end: 10 },
    ],
    30,
  );
  it("calcule les frames à partir de la durée cumulée", () => {
    assert.equal(tl.segments[0].editEndFrame, 126);
    assert.equal(tl.segments[1].editStartFrame, 126);
    assert.equal(tl.totalFrames, Math.round(8.3 * 30));
  });
  it("décale un instant situé APRÈS une coupe", () => {
    near(srcToEdit(tl, 6.9)!, 5.2);
  });
  it("ne déplace pas un instant AVANT la coupe", () => {
    near(srcToEdit(tl, 1)!, 1);
  });
  it("renvoie null pour un instant coupé", () => {
    assert.equal(srcToEdit(tl, 5), null);
  });
  it("aller-retour source → montage → source", () => {
    near(editToSrc(tl, srcToEdit(tl, 7.5)!)!, 7.5, 1e-9);
  });
  it("un mot à cheval sur une coupe garde sa partie conservée", () => {
    const iv = mapInterval(tl, 4.0, 6.1)!;
    near(iv.start, 4.0);
    near(iv.end, 4.2 + 0.2);
  });
  it("un mot entièrement coupé disparaît", () => {
    assert.equal(mapInterval(tl, 4.5, 5.5), null);
  });
  it("pas de dérive d'arrondi sur beaucoup de segments", () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ start: i * 0.5, end: i * 0.5 + 0.333 }));
    const t = buildTimeline(many, 30);
    near(t.totalFrames, Math.round(200 * 0.333 * 30), 1);
    for (let i = 1; i < t.segments.length; i++) assert.equal(t.segments[i].editStartFrame, t.segments[i - 1].editEndFrame);
  });
});

describe("timeline sur une vidéo longue (8 min 17 s, 124 coupes successives)", () => {
  // Même motif que la vidéo de reproduction des saccades : 3 s de parole, 1 s de silence.
  const silences = Array.from({ length: 124 }, (_, i) => ({ start: 4 * i + 3, end: 4 * i + 4 }));
  const plan = computeCutPlan(silences, 497, SILENCE_MODES.prudent ? { ...S, ...SILENCE_MODES.prudent, enabled: true } : S);
  const tl = buildTimeline(plan.kept, 30);
  const segs = tl.segments;

  it("produit un segment par passage de parole", () => {
    assert.equal(segs.length, 125);
  });
  it("aucune image source n'est jouée deux fois (pas de chevauchement source)", () => {
    for (let i = 1; i < segs.length; i++) {
      const prevLastSrcFrame = segs[i - 1].srcStartFrame + (segs[i - 1].editEndFrame - segs[i - 1].editStartFrame) - 1;
      assert.ok(prevLastSrcFrame < segs[i].srcStartFrame, `segment ${i} rejoue la source (${prevLastSrcFrame} ≥ ${segs[i].srcStartFrame})`);
    }
  });
  it("le montage est contigu : chaque segment commence où le précédent finit", () => {
    for (let i = 1; i < segs.length; i++) assert.equal(segs[i].editStartFrame, segs[i - 1].editEndFrame);
  });
  it("bornes exactes au début, entre segments et à la fin", () => {
    for (const s of segs) {
      near(srcToEdit(tl, s.srcStart)!, s.editStartFrame / 30, 1e-9);
      near(editToSrc(tl, s.editStartFrame / 30)!, s.srcStart, 1e-9);
    }
    near(editToSrc(tl, tl.totalFrames / 30)!, segs[segs.length - 1].srcEnd, 1e-9);
  });
  it("le temps du montage ne recule jamais quand le temps source avance", () => {
    let prev = -1;
    for (let t = 0; t <= 497; t += 0.05) {
      const e = srcToEdit(tl, t);
      if (e === null) continue;
      assert.ok(e >= prev - 1e-9, `retour en arrière à t=${t.toFixed(2)} s : ${e} < ${prev}`);
      prev = e;
    }
  });
});
