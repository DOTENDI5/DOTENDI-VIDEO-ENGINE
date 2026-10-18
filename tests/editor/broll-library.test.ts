import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { BROLL_CATEGORIES, BROLL_TEMPLATES, sceneFromTemplate, searchTemplates, sentenceAt, suggestTemplates } from "../../src/editor/broll-library.ts";
import { THEMATIC_PALETTES } from "../../src/editor/design-system.ts";
import type { Word } from "../../src/editor/types.ts";

const words = (text: string, start = 0): Word[] =>
  text.split(" ").map((t, i) => ({ id: `w${start + i}`, text: t, start: start + i * 0.4, end: start + i * 0.4 + 0.35, confidence: null, timing: "whisper" }));

describe("bibliothèque B-roll : catalogue", () => {
  it("chaque modèle appartient à une catégorie disponible et utilise une palette thématique existante", () => {
    for (const t of BROLL_TEMPLATES) {
      assert.ok(BROLL_CATEGORIES.find((c) => c.id === t.category)?.available, t.id);
      assert.ok(THEMATIC_PALETTES.some((p) => p.id === t.paletteId), t.id);
    }
    assert.equal(new Set(BROLL_TEMPLATES.map((t) => t.id)).size, BROLL_TEMPLATES.length);
  });
  it("les catégories indisponibles disent pourquoi et n'ont aucun modèle", () => {
    for (const c of BROLL_CATEGORIES.filter((x) => !x.available)) {
      assert.ok(c.note && c.note.length > 10);
      assert.equal(BROLL_TEMPLATES.filter((t) => t.category === c.id).length, 0);
    }
  });
  it("recherche sans accents et filtre par catégorie", () => {
    assert.ok(searchTemplates("etapes").some((t) => t.id === "etapes"));
    assert.deepEqual(searchTemplates("", "data").map((t) => t.category), ["data", "data"]);
    assert.equal(searchTemplates("zzz").length, 0);
  });
});

describe("bibliothèque B-roll : sens de la phrase", () => {
  it("chiffre → chiffre clé, avec le chiffre prononcé", () => {
    const s = suggestTemplates("Nous avons aidé 250 clients cette année.");
    assert.equal(s[0].id, "chiffre-cle");
    const sc = sceneFromTemplate(BROLL_TEMPLATES.find((t) => t.id === "chiffre-cle")!, words("Nous avons aidé 250 clients cette année."));
    assert.equal(sc.title, "250 clients");
  });
  it("présentation → bandeau nom ; question → question ; dates → chronologie", () => {
    assert.equal(suggestTemplates("Bonjour, je m'appelle Marie Dupont.")[0].id, "bandeau-nom");
    assert.equal(suggestTemplates("Pourquoi votre entreprise stagne ?")[0].id, "question");
    assert.equal(suggestTemplates("Entre 2019 et 2024 tout a changé.")[0].id, "chronologie");
  });
  it("sans indice : repli sobre sur la phrase éditoriale, jamais d'effet gratuit", () => {
    const s = suggestTemplates("on va regarder ça ensemble tranquillement");
    assert.deepEqual(s.map((x) => x.id), ["phrase-editoriale"]);
  });
  it("étapes : les éléments viennent des mots prononcés", () => {
    const sc = sceneFromTemplate(BROLL_TEMPLATES.find((t) => t.id === "etapes")!, words("on prépare le fichier, puis on coupe les silences, ensuite on exporte la vidéo"));
    assert.ok(sc.items.length >= 2 && sc.items.length <= 4, JSON.stringify(sc.items));
    for (const it of sc.items) for (const w of it.toLowerCase().split(" ")) assert.ok("on prépare le fichier, puis on coupe les silences, ensuite on exporte la vidéo".includes(w.replace(/[.,]$/, "")), w);
  });
  it("la scène est rattachée aux mots (suit les coupes) et porte la palette du modèle", () => {
    const ws = words("Il faut agir maintenant !");
    const t = BROLL_TEMPLATES.find((x) => x.id === "mot-impact")!;
    const sc = sceneFromTemplate(t, ws);
    assert.equal(sc.fromWordId, "w0");
    assert.equal(sc.toWordId, "w4");
    assert.deepEqual(sc.palette, THEMATIC_PALETTES.find((p) => p.id === t.paletteId)!.palette);
    assert.equal(sceneFromTemplate(t, ws).id, sc.id, "identifiant stable");
  });
  it("phrase sous la tête de lecture", () => {
    const ws = [...words("Première phrase ici."), ...words("Deuxième phrase là.", 10)];
    assert.equal(sentenceAt(ws, 0.5)![0].id, "w0");
    assert.equal(sentenceAt(ws, 4.5)![0].id, "w0", "entre deux phrases : la précédente");
    assert.equal(sentenceAt(ws, 11)![0].id, "w10");
  });
  it("transcription sans ponctuation : un passage court autour de la tête de lecture, pas tout le texte", () => {
    const ws = words("Faire de votre employé le visage de votre entreprise Jusqu'au jour où il décide de partir Attention ces derniers ne décident pas qu'il ne faut jamais montrer vos employés Au contraire un employé peut avoir des vidéos plus humaines");
    const at = ws.find((w) => w.text === "Attention")!;
    const s = sentenceAt(ws, at.start + 0.1)!;
    assert.ok(s.length <= 14, `${s.length} mots`);
    assert.equal(s[0].text, "Attention", "coupe sur la majuscule qui ouvre la phrase");
    assert.ok(s.some((w) => w.id === at.id));
  });
});
