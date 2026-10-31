// Variété d'une production à l'autre : la rotation des SFX démarre à un point propre à chaque projet.
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { CLEAN_GAIN_DB_MAX, rotateForProject } from "../../src/editor/sfx.ts";
import type { SfxAsset } from "../../src/editor/types.ts";

const a = (id: string, category: SfxAsset["category"], gainDb: number): SfxAsset => ({ id, category, label: id, media: { kind: "builtin", path: `assets/${id}.wav` }, durationSec: 1, gainDb });
const lib: SfxAsset[] = [
  ...["a", "b", "c", "d", "e", "f"].map((n, i) => a(`t-${n}`, "transition", i)),
  a("t-faible", "transition", 26),
  ...["a", "b", "c"].map((n, i) => a(`p-${n}`, "pop", i)),
  a("seul", "riser", 3),
];

describe("rotation des SFX par projet", () => {
  it("même projet, même ordre (aperçu et export identiques)", () => {
    assert.deepEqual(rotateForProject(lib, "projet-1").map((x) => x.id), rotateForProject(lib, "projet-1").map((x) => x.id));
  });
  it("des projets différents n'ouvrent pas tous avec le même fichier de transition", () => {
    const firsts = new Set(Array.from({ length: 20 }, (_, i) => rotateForProject(lib, `20261027-${i}`).find((x) => x.category === "transition")!.id));
    assert.ok(firsts.size >= 3, `${firsts.size} fichiers de tête différents`);
  });
  it("un fichier trop faible (gain > seuil) n'est jamais en tête quand des fichiers propres existent", () => {
    for (let i = 0; i < 30; i++) {
      const first = rotateForProject(lib, `p${i}`).find((x) => x.category === "transition")!;
      assert.ok((first.gainDb ?? 0) <= CLEAN_GAIN_DB_MAX, first.id);
    }
  });
  it("aucun fichier perdu ni dupliqué ; l'ordre global des catégories est conservé", () => {
    const out = rotateForProject(lib, "x");
    assert.deepEqual(out.map((x) => x.id).sort(), lib.map((x) => x.id).sort());
    assert.deepEqual([...new Set(out.map((x) => x.category))], ["transition", "pop", "riser"]);
  });
});
