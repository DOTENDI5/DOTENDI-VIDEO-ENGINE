import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { charWidthEm, clampItemScale, fitTitleSize, listItemPreferredSize } from "../../src/editor/scenes.ts";

describe("taille des titres de scène : le mot le plus long tient dans la zone", () => {
  it("défaut constaté le 18/10 : « entreprises » en Isometra à 150 px dans une zone de 860 px → réduit", () => {
    const size = fitTitleSize("Vos entreprises doivent", 150, 860, "Isometra", false);
    assert.ok(size < 150);
    assert.ok(11 * charWidthEm("Isometra", false) * size <= 860 + 1e-6);
  });
  it("ne grossit jamais un titre : la taille voulue reste un maximum", () => {
    assert.equal(fitTitleSize("250", 230, 860, "Archivo", false), 230);
    assert.equal(fitTitleSize("Montrez", 104, 860, "Anton", true), 104);
  });
  it("majuscules plus larges que les minuscules (titres en capitales)", () => {
    assert.ok(fitTitleSize("ÉTUDIANTS", 170, 860, "Archivo", true) < fitTitleSize("étudiants", 170, 860, "Archivo", false) + 1e-9);
  });
  it("police inconnue : estimation prudente (la plus large mesurée)", () => {
    assert.ok(charWidthEm("Police Inconnue", false) >= charWidthEm("Isometra", false));
  });
  it("accents et chiffres comptés par caractère, espaces insécables compris", () => {
    const s = fitTitleSize("1 250 000 €", 230, 400, "Archivo", false);
    assert.ok(s * 11 * charWidthEm("Archivo", false) <= 400 + 1e-6);
  });
  it("zone nulle ou titre vide : pas de taille négative ni infinie", () => {
    assert.equal(fitTitleSize("", 100, 860, "Archivo", false), 100);
    assert.ok(fitTitleSize("mot", 100, 0, "Archivo", false) >= 0);
  });
});

describe("taille des éléments de liste (une ligne imposée)", () => {
  it("tout le texte doit tenir sur la ligne, pas seulement le mot le plus long", () => {
    const words = fitTitleSize("Votre savoir-faire", 60, 500, "Isometra", false);
    const line = fitTitleSize("Votre savoir-faire", 60, 500, "Isometra", false, true);
    assert.ok(line < words);
    assert.ok(18 * charWidthEm("Isometra", false) * line <= 500 + 1e-6);
  });
});

describe("agrandissement facultatif des listes (Motion Library)", () => {
  it("sans échelle : taille historique exacte (scènes existantes inchangées)", () => {
    assert.equal(listItemPreferredSize("court", 1), 60);
    assert.equal(listItemPreferredSize("un élément plus long", 1), 46);
    assert.equal(clampItemScale(undefined), 1);
  });
  it("échelle bornée entre 1 et 2", () => {
    assert.equal(listItemPreferredSize("court", 1, 1.5), 90);
    assert.equal(clampItemScale(5), 2);
    assert.equal(clampItemScale(0.2), 1);
  });
});
