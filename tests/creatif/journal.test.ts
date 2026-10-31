// Journal JSONL d'un dossier créatif : une entrée invalide n'est jamais écrite, une ligne illisible est signalée
// (numéro de ligne) au lieu d'être ignorée.
import { strict as assert } from "node:assert";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { type EntreeJournal, ajouterAuJournal, cheminJournal, empreinte, lireJournal, validateEntree } from "../../src/creatif/journal.ts";

const dir = mkdtempSync(path.join(tmpdir(), "creatif-journal-"));
after(() => rmSync(dir, { recursive: true, force: true }));

const entree = (over: Partial<EntreeJournal> = {}): EntreeJournal => ({
  ts: "2026-10-30T12:00:00.000Z",
  dossierId: "test-boutique-01",
  agent: "cr-stratege",
  etape: "brief",
  statut: "ok",
  code: null,
  message: "Brief produit.",
  ...over,
});

describe("validateEntree", () => {
  it("accepte une entrée ok sans code d'erreur", () => {
    assert.deepEqual(validateEntree(entree()), []);
  });
  it("un statut bloqué ou en erreur exige un code connu", () => {
    assert.ok(validateEntree(entree({ statut: "bloque" })).length > 0);
    assert.ok(validateEntree(entree({ statut: "bloque", code: "E_INCONNU" as never })).length > 0);
    assert.deepEqual(validateEntree(entree({ statut: "bloque", code: "E_INFO_MANQUANTE" })), []);
  });
  it("un statut ok ou à valider n'a pas de code d'erreur", () => {
    assert.ok(validateEntree(entree({ statut: "ok", code: "E_SCHEMA" })).length > 0);
  });
  it("refuse un horodatage qui n'est pas ISO et un statut inconnu", () => {
    assert.ok(validateEntree(entree({ ts: "30/10/2026" })).length > 0);
    assert.ok(validateEntree(entree({ statut: "valide" as never })).length > 0);
  });
});

describe("ajouterAuJournal / lireJournal", () => {
  it("écrit puis relit les entrées dans l'ordre", () => {
    const f = cheminJournal(dir, "dossier-a");
    ajouterAuJournal(f, entree());
    ajouterAuJournal(f, entree({ etape: "script", agent: "cr-scenariste", statut: "a_valider", message: "Script à valider." }));
    const { entrees, problemes } = lireJournal(f);
    assert.deepEqual(problemes, []);
    assert.deepEqual(entrees.map((e) => e.etape), ["brief", "script"]);
  });
  it("refuse d'écrire une entrée invalide (rien n'est ajouté)", () => {
    const f = cheminJournal(dir, "dossier-b");
    assert.throws(() => ajouterAuJournal(f, entree({ statut: "erreur" })), /code/);
    assert.deepEqual(lireJournal(f), { entrees: [], problemes: [] });
  });
  it("signale une ligne illisible avec son numéro", () => {
    const f = cheminJournal(dir, "dossier-c");
    ajouterAuJournal(f, entree());
    appendFileSync(f, "{pas du json\n");
    const { entrees, problemes } = lireJournal(f);
    assert.equal(entrees.length, 1);
    assert.equal(problemes.length, 1);
    assert.match(problemes[0], /ligne 2/);
  });
});

describe("empreinte", () => {
  it("est stable et distingue deux contenus", () => {
    assert.equal(empreinte("abc"), empreinte("abc"));
    assert.notEqual(empreinte("abc"), empreinte("abd"));
    assert.match(empreinte("abc"), /^[0-9a-f]{16}$/);
  });
});
