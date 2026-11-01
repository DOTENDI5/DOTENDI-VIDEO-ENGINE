// Droits des musiques (vérifiée ≠ autorisée par le propriétaire ≠ non autorisée) et choix automatique d'un morceau.
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { choisirMusique, droitsAudio } from "../../src/library/musique.ts";
import type { AssetEntry } from "../../src/library/types.ts";

const lic = (o: Partial<AssetEntry["license"]> = {}): AssetEntry["license"] => ({ status: "documentee", name: null, source: "Mixkit, d'après le nom du fichier", url: null, restrictions: null, ...o });
const AUTORISATION = { par: "propriétaire", le: "2026-11-01", portee: "productions DOTENDI", note: "licence non vérifiée juridiquement" };
const morceau = (path: string, dureeSec: number, o: Partial<AssetEntry> = {}) =>
  ({ path, name: path.split("/").pop()!, type: "music", durationSec: dureeSec, mood: [], keywords: [], tags: [], useCases: [], emotion: [], license: lic(), verified: false, autorisationProprietaire: AUTORISATION, validation: { status: "ok", missing: [], errors: [] }, ...o }) as AssetEntry;

describe("droits des musiques", () => {
  it("trois états distincts ; l'autorisation du propriétaire n'est jamais présentée comme une vérification", () => {
    assert.equal(droitsAudio(morceau("a", 60, { autorisationProprietaire: null })).statut, "non_autorisee");
    assert.equal(droitsAudio(morceau("a", 60, { autorisationProprietaire: null })).utilisable, false);
    const p = droitsAudio(morceau("a", 60));
    assert.equal(p.statut, "autorisee_proprietaire");
    assert.ok(p.utilisable);
    assert.match(p.libelle, /non vérifiée juridiquement/);
    assert.match(p.note!, /propriétaire/);
    // verified sans nom ni adresse de licence : pas une vérification ; avec : vérifiée.
    assert.equal(droitsAudio(morceau("a", 60, { verified: true, autorisationProprietaire: null })).statut, "non_autorisee");
    assert.equal(droitsAudio(morceau("a", 60, { verified: true, license: lic({ name: "Mixkit License", url: "https://mixkit.co/license/" }) })).statut, "verifiee");
    assert.equal(droitsAudio(undefined).utilisable, false);
  });
});

describe("choix automatique", () => {
  const cat = [morceau("m/court", 8), morceau("m/long-a", 120), morceau("m/long-b", 110), morceau("m/interdit", 300, { autorisationProprietaire: null }), morceau("m/erreur", 90, { validation: { status: "erreur", missing: [], errors: ["illisible"] } })];

  it("jamais un morceau non autorisé ni en erreur ; un morceau qui couvre la vidéo est préféré", () => {
    for (const g of ["a", "b", "c", "d", "e", "f"]) {
      const c = choisirMusique(cat, { dureeSec: 30, graine: g })!;
      assert.ok(["m/long-a", "m/long-b"].includes(c.morceau.path), c.morceau.path);
      assert.match(c.raison, /autorisée par le propriétaire/);
    }
  });

  it("stable pour une même production, variable d'une production à l'autre", () => {
    assert.equal(choisirMusique(cat, { dureeSec: 30, graine: "projet-1" })!.morceau.path, choisirMusique(cat, { dureeSec: 30, graine: "projet-1" })!.morceau.path);
    const vus = new Set(Array.from({ length: 20 }, (_, i) => choisirMusique(cat, { dureeSec: 30, graine: `p${i}` })!.morceau.path));
    assert.equal(vus.size, 2);
  });

  it("ambiance renseignée qui correspond au brief prioritaire ; aucun morceau utilisable → null", () => {
    const avecAmbiance = [...cat, morceau("m/fete", 60, { mood: ["festif", "joyeux"] })];
    assert.equal(choisirMusique(avecAmbiance, { dureeSec: 30, graine: "x", mots: "ambiance festif" })!.morceau.path, "m/fete");
    assert.equal(choisirMusique([cat[3]], { dureeSec: 30, graine: "x" }), null);
  });
});
