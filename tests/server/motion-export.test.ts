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

test("export d'un preset : livraison bloquée tant que les droits de la musique ne sont ni vérifiés ni autorisés par le propriétaire", async () => {
  const { musicRightsProblem, HUMAN_REVIEW } = await import("../../src/server/motion-export.ts");
  const p = "assets/music/dr-studio/mixkit-happy-home-801.mp3";
  const lic = (o: object) => ({ status: "documentee" as const, name: null, source: null, url: null, restrictions: null, ...o });
  assert.match(musicRightsProblem(p, undefined)!, /absente du catalogue/);
  // État réel du catalogue au 31/10 : licence « documentée » d'après le nom du fichier, non vérifiée.
  assert.match(musicRightsProblem(p, { license: lic({ source: "Mixkit, d'après le nom du fichier" }), verified: false })!, /non vérifiés/);
  assert.match(musicRightsProblem(p, { license: lic({ name: "Mixkit License", url: "https://mixkit.co/license/" }), verified: false })!, /non vérifiés/);
  assert.match(musicRightsProblem(p, { license: lic({ name: "Mixkit License" }), verified: true })!, /non vérifiés/);
  assert.equal(musicRightsProblem(p, { license: lic({ name: "Mixkit License", url: "https://mixkit.co/license/" }), verified: true }), null);
  // Autorisation du propriétaire (01/11/2026) : lève le blocage sans valoir vérification juridique.
  assert.equal(musicRightsProblem(p, { license: lic({ source: "Mixkit, d'après le nom du fichier" }), verified: false, autorisationProprietaire: { par: "propriétaire", le: "2026-11-01", portee: "productions", note: "licence non vérifiée juridiquement" } }), null);
  assert.match(HUMAN_REVIEW, /humains/);
});

test("export d'un preset : paramètres invalides refusés avant tout rendu", async () => {
  const { runPresetExport } = await import("../../src/server/motion-export.ts");
  const ctx = { signal: new AbortController().signal, progress: () => {}, log: async () => {} };
  await assert.rejects(runPresetExport({ presetId: "recette-etapes" }, ctx), /Paramètres refusés/);
});
