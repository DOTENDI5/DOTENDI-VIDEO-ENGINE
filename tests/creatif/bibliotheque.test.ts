// Bibliothèque de connaissances créatives : fiches Markdown à en-tête, statut honnête (une fiche « validée » porte
// source, licence et date), accès refusé par défaut (agent ou catégorie non listés dans acces.json).
import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { type Acces, chargerBibliotheque, fichesPourAgent, parseFiche, validateAcces, validateMetaFiche } from "../../src/creatif/bibliotheque.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const tmp = mkdtempSync(path.join(tmpdir(), "creatif-biblio-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

const meta = {
  id: "objectif-avant-demande",
  titre: "L'objectif avant la demande",
  type: "decision",
  categorie: "strategie",
  source: "notion:40747fe13bb88110b2afc0abc609a810",
  licence: "interne DOTENDI",
  statut: "valide",
  date_consultation: "2026-10-30",
  date_validation: "2026-10-28",
  tags: ["brief"],
};
const fiche = (m: Record<string, string | string[]>, corps = "Texte.") =>
  `---\n${Object.entries(m).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(", ")}]` : v}`).join("\n")}\n---\n${corps}\n`;

describe("parseFiche", () => {
  it("lit l'en-tête (valeurs simples et listes) et le corps, y compris en fins de ligne Windows", () => {
    const r = parseFiche(fiche(meta, "Ligne 1\nLigne 2").replace(/\n/g, "\r\n"));
    assert.ok(!("erreur" in r));
    assert.equal(r.meta.id, "objectif-avant-demande");
    assert.deepEqual(r.meta.tags, ["brief"]);
    assert.equal(r.corps, "Ligne 1\nLigne 2");
  });
  it("signale une fiche sans en-tête", () => {
    assert.ok("erreur" in parseFiche("# Titre seul"));
  });
});

describe("validateMetaFiche", () => {
  it("accepte une fiche validée complète", () => {
    assert.deepEqual(validateMetaFiche(meta), []);
  });
  it("une fiche validée ou testée exige date de validation et licence connue", () => {
    const sansDate: Record<string, unknown> = { ...meta };
    delete sansDate.date_validation;
    assert.ok(validateMetaFiche(sansDate).some((x) => x.includes("date_validation")));
    assert.ok(validateMetaFiche({ ...meta, licence: "inconnue" }).some((x) => x.includes("licence")));
  });
  it("une fiche à étudier peut avoir une licence inconnue", () => {
    const m: Record<string, unknown> = { ...meta };
    delete m.date_validation;
    assert.deepEqual(validateMetaFiche({ ...m, statut: "a_etudier", licence: "inconnue" }), []);
  });
  it("refuse catégorie, type, statut et identifiant invalides", () => {
    const p = validateMetaFiche({ ...meta, categorie: "montage", type: "avis", statut: "fini", id: "Mauvais ID" });
    assert.equal(p.length, 4, p.join(" | "));
  });
});

describe("chargerBibliotheque", () => {
  it("indexe les fiches et signale catégorie incohérente, doublon et nom de fichier différent de l'id", () => {
    const d = path.join(tmp, "biblio");
    mkdirSync(path.join(d, "strategie"), { recursive: true });
    mkdirSync(path.join(d, "motion"), { recursive: true });
    writeFileSync(path.join(d, "strategie", "objectif-avant-demande.md"), fiche(meta));
    writeFileSync(path.join(d, "motion", "objectif-avant-demande.md"), fiche(meta));
    writeFileSync(path.join(d, "strategie", "autre-nom.md"), fiche({ ...meta, id: "encore-un" }));
    writeFileSync(path.join(d, "LISEZMOI.md"), "# ignoré");
    const { fiches, problemes } = chargerBibliotheque(d);
    assert.equal(fiches.length, 3);
    assert.ok(problemes.some((x) => x.includes("catégorie")), problemes.join(" | "));
    assert.ok(problemes.some((x) => x.includes("doublon")), problemes.join(" | "));
    assert.ok(problemes.some((x) => x.includes("nom de fichier")), problemes.join(" | "));
  });
});

describe("accès par agent", () => {
  const acces: Acces = { version: 1, agents: { "cr-scenariste": { categories: ["strategie"], statuts: ["valide"] } } };
  const { fiches } = { fiches: [
    { ...meta, tags: ["brief"], chemin: "x", corps: "" },
    { ...meta, id: "a-etudier", statut: "a_etudier", tags: [], chemin: "y", corps: "" },
    { ...meta, id: "motion-1", categorie: "motion", tags: [], chemin: "z", corps: "" },
  ] };
  it("ne renvoie que les catégories et statuts autorisés", () => {
    const r = fichesPourAgent(fiches as never, acces, "cr-scenariste");
    assert.ok("fiches" in r);
    assert.deepEqual(r.fiches.map((f) => f.id), ["objectif-avant-demande"]);
  });
  it("refuse par défaut un agent inconnu et une catégorie non autorisée", () => {
    assert.ok("erreur" in fichesPourAgent(fiches as never, acces, "cr-inconnu"));
    assert.ok("erreur" in fichesPourAgent(fiches as never, acces, "cr-scenariste", { categorie: "motion" }));
  });
  it("validateAcces refuse une catégorie ou un statut inexistants", () => {
    assert.ok(validateAcces({ version: 1, agents: { a: { categories: ["montage"], statuts: ["valide"] } } }).length > 0);
    assert.ok(validateAcces({ version: 1, agents: { a: { categories: ["motion"], statuts: ["fini"] } } }).length > 0);
  });
});

describe("dossier creatif/ du dépôt", () => {
  it("toutes les fiches sont valides et acces.json est cohérent", () => {
    const { fiches, problemes } = chargerBibliotheque(path.join(ROOT, "creatif", "bibliotheque"));
    assert.deepEqual(problemes, []);
    assert.ok(fiches.length >= 10, `${fiches.length} fiches`);
    const acces = JSON.parse(readFileSync(path.join(ROOT, "creatif", "acces.json"), "utf8"));
    assert.deepEqual(validateAcces(acces), []);
  });
});
