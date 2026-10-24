import { strict as assert } from "node:assert";
import path from "node:path";
import { describe, it } from "node:test";
import { groupFamilies, lineSimilarity, promptBody, readPrompts } from "../../scripts/studio-prompts-familles.ts";
import { type Word, segmentWords } from "../../scripts/studio-segments.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");

describe("sélection Prompt Motion : familles réelles des 22 prompts (archive du dépôt)", () => {
  const prompts = readPrompts(ROOT);
  const fams = groupFamilies(prompts);
  const famOf = (n: number) => fams.find((f) => f.members.includes(n))!;

  it("lit les 22 prompts archivés, empreintes du manifeste conformes", () => {
    assert.equal(prompts.length, 22);
    assert.deepEqual(prompts.filter((p) => !p.integrity).map((p) => p.n), []);
  });
  it("le titre du document est retiré du corps : il ne sert jamais de preuve", () => {
    assert.equal(promptBody("prompt 2 animation 3D continue <direction>\r\nBuild it", "prompt 2 animation 3D continue"), "<direction>\nBuild it");
    for (const p of prompts) assert.ok(!p.body.startsWith(p.title), `pm-${p.n}`);
  });
  it("détecte les corps identiques : 1 = 4 = 7 = 16 = 17 = 22, et rien d'autre", () => {
    assert.deepEqual(fams.flatMap((f) => f.identical), [[1, 4, 7, 16, 17, 22]]);
  });
  it("regroupe les variantes d'un gabarit sans les déclarer identiques (21 ≈ 1 ; film à objet conducteur)", () => {
    assert.ok(famOf(21).members.includes(1));
    assert.ok(!famOf(1).identical[0].includes(21));
    assert.deepEqual(famOf(5).members, [5, 6, 8, 10, 11, 12, 14, 15, 18, 19, 20]);
    assert.equal(fams.length, 6);
    for (const n of [2, 3, 9, 13]) assert.deepEqual(famOf(n).members, [n]);
  });
  it("les lignes propres d'une variante sont la preuve de sa différence (sujet, durée)", () => {
    assert.ok(famOf(12).ownLines[12].some((l) => l.includes("Winkz Enterprises")));
    assert.ok(famOf(15).ownLines[15].some((l) => l.startsWith("A 10-second")));
    // Le titre de pm-14 parle de restaurant : son texte, non.
    assert.ok(!prompts.find((p) => p.n === 14)!.body.toLowerCase().includes("restaurant"));
  });
  it("similarité de lignes : identique = 1, sans ligne commune = 0", () => {
    assert.equal(lineSimilarity(["a", "b"], ["a", "b"]), 1);
    assert.equal(lineSimilarity(["a"], ["b"]), 0);
  });
});

describe("sélection Prompt Motion : segments horodatés de la transcription", () => {
  let k = 0;
  const w = (text: string, start: number, end = start + 0.3): Word => ({ id: `w${k++}`, text, start, end });
  it("sans ponctuation (bloc Whisper) : coupe sur une pause et sur une majuscule sans virgule ; pas après un sigle", () => {
    const words = [w("Voici", 0.3), w("notre", 0.6), w("offre", 0.9), w("Montrez", 1.2), w("vos", 1.5), w("produits,", 1.8), w("Montrez", 2.1), w("tout", 2.4), w("DR", 3.5), w("Studio", 3.8), w("fin", 4.1)];
    const s = segmentWords(words);
    assert.deepEqual(s.map((x) => x.text), ["Voici notre offre", "Montrez vos produits, Montrez tout", "DR Studio fin"]);
    assert.deepEqual(s.map((x) => x.cut), ["majuscule", "pause", "fin"]);
    assert.equal(s[1].firstWordId, words[3].id);
    assert.equal(s[1].lastWordId, words[7].id);
    assert.equal(s[2].start, 3.5);
  });
  it("texte ponctué : une majuscule en milieu de phrase est un nom propre, pas une coupe (« ta page Facebook »)", () => {
    const words = [w("Ton", 0), w("client", 0.3), w("arrive", 0.6), w("sur", 0.9), w("ta", 1.2), w("page", 1.5), w("Facebook,", 1.8), w("mais", 2.1), w("rien.", 2.4), w("Il", 2.7), w("cherche.", 3.0)];
    assert.deepEqual(segmentWords(words).map((x) => x.text), ["Ton client arrive sur ta page Facebook, mais rien.", "Il cherche."]);
  });
});
