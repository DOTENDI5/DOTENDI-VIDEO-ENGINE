// Cerveaux : registre des cartes, consigne construite, moteur claude-cli (avec un remplaçant local du CLI).
import { strict as assert } from "node:assert";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

process.env.DOTENDI_MISSIONS_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-cerveaux-"));
const S = await import("../../src/missions/service.ts");
const { cartesCerveaux, carteCerveau, consigneCerveau, executerCerveau } = await import("../../src/missions/cerveaux.ts");
const { PLANS } = await import("../../src/missions/modele.ts");

const preparer = async () => {
  const { mission } = await S.creerMission({ typeProduction: "motion-preset", objectif: "Test LLM", demande: `LLM ${Math.random()}` });
  await S.avancer(mission.id);
  return { id: mission.id, ...(await S.reserverEtape(mission.id, "strategie")) };
};

describe("registre des cerveaux", () => {
  it("chaque cerveau du plan a une carte valide et disponible ou partielle ; les autres sont déclarés indisponibles", () => {
    const cartes = cartesCerveaux();
    for (const n of PLANS["motion-preset"].noeuds) if ("cerveau" in n) assert.notEqual(carteCerveau(n.cerveau).statut, "indisponible", n.cerveau);
    for (const id of ["cr-directeur-artistique", "cr-realisateur-ia", "cr-avatar"]) assert.equal(cartes.find((c) => c.id === id)!.statut, "indisponible");
    for (const c of cartes) assert.ok(c.interdictions.length || c.statut === "indisponible", `${c.id} sans interdictions`);
  });

  it("consigne : règles, interdictions, fiches autorisées seulement, entrée et format de sortie", async () => {
    const { tache } = await preparer();
    const c = consigneCerveau(carteCerveau("cr-stratege"), tache);
    assert.match(c, /Aucun prix/);
    assert.match(c, /Fiches de la bibliothèque autorisées/);
    assert.match(c, /"demande"/);
    assert.match(c, /Réponds UNIQUEMENT par un objet JSON/);
  });
});

describe("moteur claude-cli (remplaçant local, aucun quota)", () => {
  const bin = `node "${path.resolve("tests/missions/fixtures/faux-claude.mjs")}"`;

  it("sans autorisation (DOTENDI_LLM absent) : indisponible", async () => {
    delete process.env.DOTENDI_LLM;
    const { tache } = await preparer();
    assert.equal((await executerCerveau("cr-stratege", tache)).erreurs[0].code, "E_CERVEAU_INDISPONIBLE");
  });

  it("réponse JSON lue, coût compté, action sensible remontée pour décision humaine", async () => {
    process.env.DOTENDI_LLM = "claude-cli";
    process.env.DOTENDI_CLAUDE_BIN = bin;
    const { id, tache } = await preparer();
    const r = await executerCerveau("cr-stratege", tache);
    assert.equal(r.statut, "ok", JSON.stringify(r.erreurs));
    assert.equal(r.simule, false);
    assert.equal(r.cout.coutUsd, 0.0123);
    assert.equal(r.cout.appelsLlm, 1);
    assert.equal((await S.deposerResultat(id, "strategie", r)).accepte, true);
    const m = S.lireMission(id);
    assert.ok(m.validations.some((v) => v.type === "action_sensible"));
    assert.equal(m.couts.coutUsd, 0.0123);
  });

  it("réponse illisible → E_SORTIE_INVALIDE ; demande de précision → besoin humain", async () => {
    process.env.FAUX_CLAUDE_MODE = "illisible";
    const a = await preparer();
    assert.equal((await executerCerveau("cr-stratege", a.tache)).erreurs[0].code, "E_SORTIE_INVALIDE");
    process.env.FAUX_CLAUDE_MODE = "besoin";
    const b = await preparer();
    const r = await executerCerveau("cr-stratege", b.tache);
    assert.equal(r.statut, "besoin_humain");
    await S.deposerResultat(b.id, "strategie", r);
    assert.equal(S.lireMission(b.id).statut, "bloquee");
    delete process.env.FAUX_CLAUDE_MODE;
    delete process.env.DOTENDI_LLM;
  });
});
