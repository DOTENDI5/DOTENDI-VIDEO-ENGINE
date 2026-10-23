import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { COMMON_FILES, PaquetError, buildPaquet, validateProfile } from "../../scripts/studio-paquet.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const MODEL = JSON.parse(readFileSync(path.join(ROOT, "studio", "clients", "_MODELE", "profil.json"), "utf8"));
const tmp = () => mkdtempSync(path.join(os.tmpdir(), "studio-paquet-"));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Faux dépôt : fichiers communs (sauf ceux de `skip`), deux clients, des médias dans le dossier du premier. */
const fakeRepo = (skip: string[] = []) => {
  const root = tmp();
  for (const rel of COMMON_FILES) {
    if (skip.includes(rel)) continue;
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), `# ${rel}\nContenu commun de test.\n`);
  }
  for (const slug of ["alpha", "beta"]) {
    const dir = path.join(root, "studio", "clients", slug);
    mkdirSync(path.join(dir, "medias"), { recursive: true });
    const p = clone(MODEL);
    p.statut = "brouillon";
    p.client.slug = slug;
    p.client.nom = `Client ${slug.toUpperCase()} SECRET`;
    writeFileSync(path.join(dir, "profil.json"), JSON.stringify(p, null, 2));
  }
  writeFileSync(path.join(root, "studio", "clients", "alpha", "medias", "rush-confidentiel.mp4"), "FAUX-MEDIA-BINAIRE");
  writeFileSync(path.join(root, "studio", "clients", "alpha", "notes-privees.txt"), "NOTE-PRIVEE-NON-INCLUSE");
  return root;
};

describe("studio : profil client", () => {
  it("le profil modèle du dépôt est valide et reste un modèle", () => {
    const r = validateProfile(MODEL, "_MODELE");
    assert.deepEqual(r.errors, []);
    assert.equal(MODEL.statut, "modele");
  });
  it("refuse un champ manquant, un mauvais type et un slug différent du dossier", () => {
    const p = clone(MODEL);
    delete p.son;
    p.emojis.actives = "oui";
    p.statut = "brouillon";
    p.client.slug = "autre";
    const r = validateProfile(p, "client-x");
    assert.ok(r.errors.some((e) => e.includes("profil.son")), r.errors.join("\n"));
    assert.ok(r.errors.some((e) => e.includes("profil.emojis.actives")));
    assert.ok(r.errors.some((e) => e.includes("slug")));
  });
  it("refuse tout fichier média ou chemin absolu dans le profil", () => {
    const p = clone(MODEL);
    p.identite.referencesArtistiques = ["C:\\Users\\PC\\Downloads\\EXEMPLE.mp4"];
    p.son.musique.ambiance = "musique-client.mp3";
    const r = validateProfile(p, "_MODELE");
    assert.equal(r.errors.filter((e) => e.includes("aucun fichier média")).length, 2);
  });
  it("un profil « approuve » exige l'approbation renseignée", () => {
    const p = clone(MODEL);
    p.statut = "approuve";
    p.client.slug = "c";
    const r = validateProfile(p, "c");
    assert.ok(r.errors.some((e) => e.includes("validation.approuvePar")));
    assert.ok(r.errors.some((e) => e.includes("validation.dateApprobation")));
  });
  it("refuse un prompt Prompt Motion inconnu", () => {
    const p = clone(MODEL);
    p.motion.promptsAutorises = ["pm-02", "pm-23"];
    assert.ok(validateProfile(p, "_MODELE").errors.some((e) => e.includes("pm-23")));
  });
});

describe("studio : paquet portable", () => {
  it("1. génère un paquet complet avec le profil modèle du dépôt", () => {
    const out = tmp();
    const r = buildPaquet({ root: ROOT, client: "_MODELE", outDir: out, date: "2026-10-23" });
    assert.equal(path.basename(r.outPath), "_MODELE-contexte-2026-10-23.md");
    assert.deepEqual(r.missing, [], "tous les fichiers communs existent dans le dépôt");
    const text = readFileSync(r.outPath, "utf8");
    for (const rel of COMMON_FILES) assert.ok(text.includes(`## Fichier : \`${rel}\``), rel);
    assert.ok(text.includes("studio/clients/_MODELE/profil.json"));
    assert.ok(text.includes("n'avez PAS accès au disque"));
  });
  it("2. refuse un profil inexistant et un nom de client dangereux", () => {
    assert.throws(() => buildPaquet({ root: ROOT, client: "client-inexistant-xyz", outDir: tmp() }), (e) => e instanceof PaquetError && /Profil introuvable/.test(e.message));
    assert.throws(() => buildPaquet({ root: ROOT, client: "../_MODELE", outDir: tmp() }), PaquetError);
  });
  it("3 et 4. n'inclut que le client demandé, sans ses médias ni ses autres fichiers", () => {
    const root = fakeRepo();
    const r = buildPaquet({ root, client: "alpha", outDir: tmp() });
    const text = readFileSync(r.outPath, "utf8");
    assert.ok(text.includes("Client ALPHA SECRET"));
    assert.ok(!text.includes("BETA"), "aucune donnée du client beta");
    assert.ok(!text.includes("studio/clients/beta"));
    assert.ok(!text.includes("rush-confidentiel") && !text.includes("FAUX-MEDIA-BINAIRE"), "aucun média du client");
    assert.ok(!text.includes("medias/") && !text.includes("NOTE-PRIVEE"), "aucun autre fichier du dossier client");
  });
  it("5. signale un fichier de référence manquant sans échouer", () => {
    const root = fakeRepo(["studio/prompts-motion/CATALOGUE.md"]);
    const r = buildPaquet({ root, client: "alpha", outDir: tmp() });
    assert.deepEqual(r.missing, ["studio/prompts-motion/CATALOGUE.md"]);
    assert.ok(readFileSync(r.outPath, "utf8").includes("`studio/prompts-motion/CATALOGUE.md` (absent du dépôt"));
  });
  it("6. n'écrase jamais un paquet existant", () => {
    const root = fakeRepo();
    const out = tmp();
    const a = buildPaquet({ root, client: "alpha", outDir: out, date: "2026-10-23" });
    writeFileSync(a.outPath, "VERSION ANNOTÉE PAR L'UTILISATEUR");
    const b = buildPaquet({ root, client: "alpha", outDir: out, date: "2026-10-23" });
    assert.notEqual(a.outPath, b.outPath);
    assert.equal(path.basename(b.outPath), "alpha-contexte-2026-10-23-2.md");
    assert.equal(readFileSync(a.outPath, "utf8"), "VERSION ANNOTÉE PAR L'UTILISATEUR");
    assert.ok(existsSync(b.outPath));
  });
  it("refuse un profil invalide (JSON cassé ou média référencé)", () => {
    const root = fakeRepo();
    writeFileSync(path.join(root, "studio", "clients", "beta", "profil.json"), "{ pas du json");
    assert.throws(() => buildPaquet({ root, client: "beta", outDir: tmp() }), /JSON invalide/);
    const p = clone(MODEL);
    p.statut = "brouillon";
    p.client.slug = "alpha";
    p.identite.logo = "D:\\clients\\alpha\\logo.mov";
    writeFileSync(path.join(root, "studio", "clients", "alpha", "profil.json"), JSON.stringify(p));
    assert.throws(() => buildPaquet({ root, client: "alpha", outDir: tmp() }), /aucun fichier média/);
  });
});
