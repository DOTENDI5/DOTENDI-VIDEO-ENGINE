import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MOTION_EXPORTS, parseMotionExportId } from "../../src/server/motion-export.ts";

test("export Motion Library : seule une composition de la liste est acceptée", () => {
  assert.equal(parseMotionExportId("StingProduit"), "StingProduit");
  assert.equal(parseMotionExportId("ShowreelBoucle"), "ShowreelBoucle");
  for (const bad of ["ShowreelBoucleSousImages", "AutoEdit", "MotionPreset", "stingproduit", "", "constructor", "__proto__", 42, null, undefined]) {
    assert.throws(() => parseMotionExportId(bad), /non exportable/);
  }
  assert.deepEqual(Object.keys(MOTION_EXPORTS), ["StingProduit", "ShowreelBoucle"]);
  // Le flou par sous-images vise toujours la cadence finale de la composition affichée (30 i/s).
  assert.equal(MOTION_EXPORTS.ShowreelBoucle.subframes, 3);
  const worker = readFileSync(new URL("../../scripts/render-worker.mjs", import.meta.url), "utf8");
  for (const spec of Object.values(MOTION_EXPORTS)) assert.ok(worker.includes(`"${spec.composition}"`), `${spec.composition} absente de la liste du worker`);
});
