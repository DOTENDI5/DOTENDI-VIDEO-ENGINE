import assert from "node:assert/strict";
import { test } from "node:test";
import { editorialParts } from "../../src/editor/captions.ts";
import { SIGNATURE_LAYOUTS, signatureIntervals } from "../../src/editor/scenes.ts";
import type { CaptionWord, PlannedScene } from "../../src/editor/types.ts";

const w = (text: string, emphasis = false): CaptionWord => ({ text, start: 0, end: 0.3, emphasis, estimated: false });

test("sous-titres éditoriaux : petits mots / mot clé / suite en italique ; sans mot clé, ligne sobre", () => {
  const p = editorialParts([w("et"), w("à"), w("devenir", true), w("indépendant")]);
  assert.deepEqual(p.before.map((x) => x.text), ["et", "à"]);
  assert.equal(p.key?.text, "devenir");
  assert.deepEqual(p.after.map((x) => x.text), ["indépendant"]);
  const plain = editorialParts([w("un"), w("pack"), w("de")]);
  assert.equal(plain.key, null);
  assert.equal(plain.before.length, 3);
  assert.equal(editorialParts([w("rien", true), w("fin", true)]).key?.text, "rien", "premier mot mis en évidence seulement");
});

test("scènes signature : intervalles où les sous-titres s'effacent", () => {
  const sc = (layout: PlannedScene["layout"], start: number, duration: number) => ({ layout, start, duration }) as PlannedScene;
  const out = signatureIntervals([sc("murCartes", 3, 5), sc("titre", 9, 2), sc("chrono", 20, 1.5)]);
  assert.deepEqual(out, [{ start: 3, end: 8 }, { start: 20, end: 21.5 }]);
  assert.deepEqual([...SIGNATURE_LAYOUTS].sort(), ["chrono", "commentaire", "depart", "filConducteur", "logoFin", "manifeste", "murCartes", "pageProfil"]);
});
