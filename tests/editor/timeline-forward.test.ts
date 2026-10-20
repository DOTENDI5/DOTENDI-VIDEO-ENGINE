import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTimeline, srcToEdit, srcToEditForward } from "../../src/editor/timeline.ts";

// Cas réel (projet d'audit du 20/10) : « J'analyse, » horodaté 17,48 → 18,51 s par Whisper, alors que la parole
// reprend vers 17,69 s ; le silence coupé couvre 17,29 → 17,69 s.
const tl = buildTimeline([{ start: 0, end: 17.29 }, { start: 17.69, end: 30 }], 30);

test("srcToEditForward : un mot dont seul le début tombe dans une coupe reste atteignable", () => {
  assert.equal(srcToEdit(tl, 17.48), null, "constat : le début approximatif du mot est dans la coupe");
  const e = srcToEditForward(tl, 17.48, 18.51);
  assert.ok(e !== null);
  assert.ok(Math.abs(e - srcToEdit(tl, 17.69)!) < 1e-9, "on arrive au premier instant conservé du mot");
});

test("srcToEditForward : identique à srcToEdit hors coupe, null si tout l'intervalle est coupé", () => {
  assert.equal(srcToEditForward(tl, 5, 6), srcToEdit(tl, 5));
  assert.equal(srcToEditForward(tl, 17.3, 17.6), null);
  assert.equal(srcToEditForward(tl, 17.3, 17.69), null, "fin exclue : le mot s'arrête avant la reprise");
  assert.equal(srcToEditForward(tl, 31, 32), null);
});
