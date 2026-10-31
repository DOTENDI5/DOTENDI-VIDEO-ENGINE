// Contrôle qualité créatif : contrôles déterministes + grille pondérée. Le QC ne valide jamais seul : la meilleure
// décision possible est « à valider par un humain » (règle Notion : validation humaine avant livraison).
import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  type Grille,
  type NoteCritere,
  type RapportQC,
  controleContraste,
  controleDebitVoixOff,
  controleDuree,
  controleMotsParLigne,
  controleSansPrix,
  controleZoneSecurite,
  decisionQC,
  scorePondere,
  validateGrille,
  validateRapportQC,
} from "../../src/creatif/qc.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");

const grille: Grille = {
  id: "motion",
  format: "motion",
  version: 1,
  source: "notion:40947fe13bb881dc9168d9f6c26a6486",
  seuil: 7,
  seuilStatut: "provisoire",
  criteres: [
    { id: "message", libelle: "Message", question: "Compris sans effort ?", poids: 0.5, bloquant: true },
    { id: "lisibilite", libelle: "Lisibilité", question: "Lisible sur mobile ?", poids: 0.5, bloquant: false },
  ],
};
const notes = (a: number, b: number): NoteCritere[] => [
  { critere: "message", note: a, commentaire: "" },
  { critere: "lisibilite", note: b, commentaire: "" },
];

describe("contrôles déterministes", () => {
  it("contraste : blanc sur bleu nuit passe, gris clair sur blanc échoue, couleur illisible échoue", () => {
    assert.equal(controleContraste("#FFFFFF", "#0A1F44").ok, true);
    assert.equal(controleContraste("#CCCCCC", "#FFFFFF").ok, false);
    assert.equal(controleContraste("blanc", "#FFFFFF").ok, false);
  });
  it("durée dans les bornes de la catégorie", () => {
    assert.equal(controleDuree(15, { min: 15, max: 15 }).ok, true);
    assert.equal(controleDuree(12, { min: 15, max: 30 }).ok, false);
  });
  it("débit de voix off : seules les répliques en voix off comptent", () => {
    const lent = { dureeCibleSec: 10, repliques: [{ texte: "un deux trois quatre cinq", intention: "neutre" as const, voixOff: true }] };
    const rapide = { dureeCibleSec: 2, repliques: [{ texte: "un deux trois quatre cinq six sept huit", intention: "neutre" as const, voixOff: true }] };
    const ecrit = { dureeCibleSec: 2, repliques: [{ texte: "un deux trois quatre cinq six sept huit", intention: "neutre" as const, voixOff: false }] };
    assert.equal(controleDebitVoixOff(lent).ok, true);
    assert.equal(controleDebitVoixOff(rapide).ok, false);
    assert.equal(controleDebitVoixOff(ecrit).ok, true);
  });
  it("mots par ligne", () => {
    assert.equal(controleMotsParLigne(["Nouvelle collection", "en boutique"], 7).ok, true);
    assert.equal(controleMotsParLigne(["un deux trois quatre cinq six sept huit"], 7).ok, false);
  });
  it("zone de sécurité 9:16 : bloc dans la zone sûre ou dans la bande de l'interface", () => {
    assert.equal(controleZoneSecurite("vertical", { x: 0.1, y: 0.3, w: 0.7, h: 0.2 }).ok, true);
    assert.equal(controleZoneSecurite("vertical", { x: 0.1, y: 0.75, w: 0.7, h: 0.15 }).ok, false);
  });
  it("aucun prix dans les textes créatifs", () => {
    assert.equal(controleSansPrix(["Nouvelle collection"]).ok, true);
    assert.equal(controleSansPrix(["Dès 5 000 FCFA"]).ok, false);
  });
});

describe("grille pondérée", () => {
  it("validateGrille : poids de somme 1, ids uniques, seuil 0-10", () => {
    assert.deepEqual(validateGrille(grille), []);
    assert.ok(validateGrille({ ...grille, criteres: [{ ...grille.criteres[0], poids: 0.7 }, grille.criteres[1]] }).length > 0);
    assert.ok(validateGrille({ ...grille, criteres: [grille.criteres[0], { ...grille.criteres[0] }] }).length > 0);
    assert.ok(validateGrille({ ...grille, seuil: 12 }).length > 0);
  });
  it("score pondéré ; critère manquant, en double ou hors bornes signalé", () => {
    assert.deepEqual(scorePondere(grille, notes(8, 6)), { score: 7, problemes: [] });
    assert.ok(scorePondere(grille, notes(8, 6).slice(0, 1)).problemes.length > 0);
    assert.ok(scorePondere(grille, [...notes(8, 6), notes(8, 6)[0]]).problemes.length > 0);
    assert.ok(scorePondere(grille, notes(11, 6)).problemes.length > 0);
  });
  it("décision : jamais « valide » ; à corriger si score < seuil, critère bloquant < seuil ou contrôle échoué", () => {
    assert.equal(decisionQC(grille, notes(8, 8), []), "a_valider_par_humain");
    assert.equal(decisionQC(grille, notes(6, 6), []), "a_corriger");
    assert.equal(decisionQC(grille, notes(6, 10), []), "a_corriger");
    assert.equal(decisionQC(grille, notes(8, 8), [{ id: "contraste", ok: false, message: "" }]), "a_corriger");
  });
  it("validateRapportQC recalcule score et décision et exige des corrections quand c'est à corriger", () => {
    const base: RapportQC = { version: 1, dossierId: "test-01", grilleId: "motion", livrable: "script.json", notes: notes(8, 8), score: 8, seuil: 7, decision: "a_valider_par_humain", corrections: [], controles: [] };
    assert.deepEqual(validateRapportQC(base, grille), []);
    assert.ok(validateRapportQC({ ...base, score: 9.5 }, grille).length > 0);
    assert.ok(validateRapportQC({ ...base, decision: "valide" as never }, grille).length > 0);
    const aCorriger = { ...base, notes: notes(5, 5), score: 5, decision: "a_corriger" as const };
    assert.ok(validateRapportQC(aCorriger, grille).some((x) => x.includes("correction")));
  });
});

describe("grilles du dépôt (creatif/grilles)", () => {
  it("sont toutes valides et couvrent motion, affiche, avatar et vidéo produit", () => {
    const dir = path.join(ROOT, "creatif", "grilles");
    const grilles = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Grille);
    for (const g of grilles) assert.deepEqual(validateGrille(g), [], g.id);
    assert.deepEqual(grilles.map((g) => g.format).sort(), ["affiche", "avatar", "motion", "video-produit"]);
  });
});
