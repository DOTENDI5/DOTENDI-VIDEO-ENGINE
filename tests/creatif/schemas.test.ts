// Contrats des sorties créatives (brief, script) : une sortie invalide est refusée avec ses raisons, jamais corrigée
// en silence. Règle Notion transverse : aucun prix dans une sortie créative (le devis vient du catalogue validé).
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type Brief, type Script, detecterPrix, validateBrief, validateScript } from "../../src/creatif/schemas.ts";

const brief = (over: Partial<Brief> = {}): Brief => ({
  version: 1,
  dossierId: "test-boutique-01",
  demande: "Une pub pour ma boutique de pagnes, budget 15 000 FCFA.",
  format: "motion",
  objectif: "Faire venir des clientes en boutique pour la nouvelle collection.",
  cible: "Femmes actives de Ouagadougou, 25-45 ans.",
  tension: "Trouver un pagne original avant une cérémonie, sans faire dix boutiques.",
  promesse: "La nouvelle collection est déjà en rayon.",
  preuves: [],
  objections: ["Je n'ai pas le temps de me déplacer."],
  cta: "Passez en boutique cette semaine.",
  canaux: ["facebook", "whatsapp"],
  faits: ["Boutique située au marché central (dit par le client)."],
  hypotheses: ["La cible consulte Facebook le soir."],
  manquants: [],
  ...over,
});

const script = (over: Partial<Script> = {}): Script => ({
  version: 1,
  dossierId: "test-boutique-01",
  format: "motion",
  hook: "Une cérémonie samedi et rien à porter ?",
  repliques: [
    { texte: "Une cérémonie samedi et rien à porter ?", intention: "suspense", voixOff: true },
    { texte: "La nouvelle collection est arrivée.", intention: "enthousiasme", voixOff: true },
  ],
  cta: "Passez en boutique cette semaine.",
  dureeCibleSec: 15,
  ...over,
});

describe("detecterPrix", () => {
  it("repère les montants et devises courants", () => {
    assert.ok(detecterPrix("seulement 10 500 FCFA").length > 0);
    assert.ok(detecterPrix("à 5000 F CFA").length > 0);
    assert.ok(detecterPrix("prix : 20 €").length > 0);
    assert.ok(detecterPrix("$30 offerts").length > 0);
  });
  it("ne signale pas un texte sans montant", () => {
    assert.deepEqual(detecterPrix("La nouvelle collection est arrivée, 3 modèles exclusifs."), []);
  });
});

describe("validateBrief", () => {
  it("accepte un brief complet ; la demande d'origine du client peut citer un budget", () => {
    assert.deepEqual(validateBrief(brief()), []);
  });
  it("refuse une entrée qui n'est pas un objet", () => {
    assert.ok(validateBrief(null).length > 0);
    assert.ok(validateBrief([]).length > 0);
  });
  it("refuse version, format et identifiant de dossier inconnus", () => {
    const p = validateBrief({ ...brief(), version: 2, format: "film", dossierId: "Pas un id" });
    assert.equal(p.length, 3, p.join(" | "));
  });
  it("brief vague : un champ essentiel vide exige la liste des informations manquantes", () => {
    assert.ok(validateBrief(brief({ cible: "", manquants: [] })).some((x) => x.includes("manquants")));
    assert.deepEqual(validateBrief(brief({ cible: "", manquants: ["Cible : âge et ville non précisés."] })), []);
  });
  it("refuse un prix ajouté par l'agent ailleurs que dans la demande", () => {
    const p = validateBrief(brief({ promesse: "Pagnes à partir de 7 500 FCFA." }));
    assert.ok(p.some((x) => x.includes("prix")), p.join(" | "));
  });
});

describe("validateScript", () => {
  it("accepte un script conforme", () => {
    assert.deepEqual(validateScript(script()), []);
  });
  it("refuse une intention de voix inconnue, un script vide et une durée invalide", () => {
    assert.ok(validateScript(script({ repliques: [] })).length > 0);
    assert.ok(validateScript(script({ repliques: [{ texte: "Bonjour", intention: "colere-feinte" as never, voixOff: true }] })).length > 0);
    assert.ok(validateScript(script({ dureeCibleSec: 0 })).length > 0);
  });
  it("refuse un prix dans une réplique ou le CTA", () => {
    assert.ok(validateScript(script({ cta: "Profitez-en à 2 000 FCFA !" })).some((x) => x.includes("prix")));
  });
});
