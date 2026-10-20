import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { MOTION_PRESETS, motionFontFaces, planFromParams, referenceById, validateForPreset } from "../../src/motion/library.ts";
import { READ_HOLD_SEC, planRecette, recetteDefaults, recetteTimeline } from "../../src/motion/presets/recette-etapes.ts";
import { MOTION_REFERENCES } from "../../src/motion/references.ts";
import { DR_STUDIO_PALETTE, MOTION_FONTS, MOTION_SCHEMA_VERSION } from "../../src/motion/schema.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

const ok = (raw: unknown) => {
  const v = validateForPreset(raw);
  assert.ok(v.ok, v.ok ? "" : v.errors.join(" | "));
  return v.params;
};
const errs = (raw: unknown) => {
  const v = validateForPreset(raw);
  assert.ok(!v.ok, "aurait dû être refusé");
  return v.errors.join(" | ");
};

describe("Motion Library : références (prompts originaux archivés)", () => {
  const body = (path: string) => readFileSync(path, "utf8").split("\n").slice(1).join("\n");
  it("dix références, identifiants stables et uniques, numérotées 1 à 10", () => {
    assert.equal(MOTION_REFERENCES.length, 10);
    assert.equal(new Set(MOTION_REFERENCES.map((r) => r.id)).size, 10);
    assert.deepEqual(MOTION_REFERENCES.map((r) => r.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const r of MOTION_REFERENCES) assert.match(r.id, new RegExp(`^pm-${String(r.number).padStart(2, "0")}-[a-z0-9-]+$`));
  });
  it("chaque source est archivée, et son empreinte correspond au fichier (rien de recopié à la main)", () => {
    for (const r of MOTION_REFERENCES) {
      assert.equal(r.source.status, "archivee", r.id);
      assert.ok(existsSync(r.source.path), r.source.path);
      assert.equal(createHash("sha256").update(readFileSync(r.source.path, "utf8"), "utf8").digest("hex"), r.source.sha256, r.id);
    }
  });
  it("le titre noté dans la fiche est bien celui du document", () => {
    for (const r of MOTION_REFERENCES) assert.ok(readFileSync(r.source.path, "utf8").split("\n")[0].startsWith(r.documentTitle), r.id);
  });
  it("corps identiques signalés : 4 et 7 reprennent mot pour mot le texte de 1", () => {
    const one = referenceById("pm-01-showreel-15s")!;
    for (const id of ["pm-04-showreel-telecom", "pm-07-showreel-sans-titre"]) {
      const r = referenceById(id)!;
      assert.equal(r.sameBodyAs, one.id);
      assert.equal(body(r.source.path), body(one.source.path), id);
    }
    for (const r of MOTION_REFERENCES.filter((x) => !x.sameBodyAs && x.id !== one.id)) assert.notEqual(body(r.source.path), body(one.source.path), r.id);
  });
  it("prise en charge honnête : WebGL expérimental, showreel partiel, aucune référence exécutable telle quelle", () => {
    assert.deepEqual(MOTION_REFERENCES.filter((r) => r.support === "experimental").map((r) => r.number), [2, 9]);
    // Showreel (1, 4, 7) : partiel, grâce au prototype « Showreel en boucle » ; il manque seulement le 60 i/s.
    assert.deepEqual(MOTION_REFERENCES.filter((r) => r.support === "partiel").map((r) => r.number), [1, 4, 7]);
    assert.ok(MOTION_REFERENCES.every((r) => r.presetId === null && r.support !== "executable"));
    // WebGL et API externes : jamais disponibles. Morphing et 3D CSS : disponibles (prouvés par showreel-boucle.test.ts).
    for (const r of MOTION_REFERENCES) for (const d of r.dependencies) if (/WebGL|API externe/i.test(d.need) && !/sans WebGL/i.test(d.need)) assert.equal(d.available, false, `${r.id} : ${d.need}`);
  });
  it("presets : maison (sans référence) ou rattachés à une référence existante", () => {
    for (const p of MOTION_PRESETS) assert.ok(p.referenceId === null || referenceById(p.referenceId), p.id);
  });
  it("aucune marque de référence imposée par défaut (ni Claude, ni Taxtello, ni Prompt Motion, ni fal)", () => {
    for (const p of MOTION_PRESETS) assert.doesNotMatch(JSON.stringify(p.defaults()), /claude|taxtello|prompt motion|\bfal\b|agenthud|quickdesign/i, p.id);
  });
});

describe("Motion Library : schéma et validation", () => {
  it("valeurs par défaut valides, identité DR STUDIO comme simple défaut", () => {
    const p = ok(recetteDefaults());
    assert.equal(p.version, MOTION_SCHEMA_VERSION);
    assert.deepEqual(p.palette, DR_STUDIO_PALETTE);
  });
  it("couleurs d'un client acceptées si lisibles", () => {
    ok({ ...recetteDefaults(), palette: { background: "#FFFFFF", text: "#1B1B1B", accent: "#C2410C", secondary: "#6B7280" } });
  });
  it("refuse ce que le moteur ne sait pas faire ou ce qui est mal formé", () => {
    const d = recetteDefaults();
    assert.match(errs({ ...d, presetId: "survol-3d" }), /Preset inconnu/);
    assert.match(errs({ ...d, version: 2 }), /Version/);
    assert.match(errs({ ...d, format: "source" }), /Format/);
    assert.match(errs({ ...d, fps: 60 }), /Cadence/);
    assert.match(errs({ ...d, durationSec: 30 }), /Durée/);
    assert.match(errs({ ...d, tempo: 3 }), /Rythme/);
    assert.match(errs({ ...d, texts: { ...d.texts, script: "alert(1)" } }), /inconnu/);
    assert.match(errs({ ...d, texts: { ...d.texts, titre: "" } }), /obligatoire/);
    assert.match(errs({ ...d, items: ["a"] }), /2 à 6/);
    assert.match(errs({ ...d, items: Array(7).fill("x") }), /2 à 6/);
    assert.match(errs({ ...d, items: ["x".repeat(40), "b"] }), /trop long/);
    assert.match(errs({ ...d, palette: { ...d.palette, accent: "jaune" } }), /Couleur/);
    assert.match(errs({ ...d, palette: { ...d.palette, text: "#0B1F44" } }), /Contraste/);
    assert.match(errs({ ...d, titleFont: "Comic Sans MS" }), /Police/);
    assert.match(errs(null), /Preset inconnu/);
  });
  it("un texte qui ressemble à du code reste du texte (rien n'est exécuté)", () => {
    const p = ok({ ...recetteDefaults(), texts: { ...recetteDefaults().texts, titre: "${process.exit()}" } });
    assert.equal(p.texts.titre, "${process.exit()}");
  });
  it("les anciens projets ne sont pas concernés : réglages de projet inchangés", () => {
    assert.ok(!("motion" in defaultSettings()));
    assert.deepEqual(sanitizeSettings(defaultSettings()), sanitizeSettings(JSON.parse(JSON.stringify(defaultSettings()))));
  });
});

describe("Motion Library : preset pilote « Recette en étapes »", () => {
  it("scènes contiguës qui couvrent toute la durée, au bon nombre d'images", () => {
    for (const format of ["vertical", "horizontal", "carre"] as const) {
      const p = planRecette({ ...recetteDefaults(), format });
      assert.equal(p.durationInFrames, 240);
      assert.equal(p.scenes[0].start, 0);
      for (let i = 1; i < p.scenes.length; i++) assert.ok(Math.abs(p.scenes[i].start - (p.scenes[i - 1].start + p.scenes[i - 1].duration)) < 1e-9);
      const last = p.scenes.at(-1)!;
      assert.ok(Math.abs(last.start + last.duration - 8) < 1e-9);
    }
    assert.deepEqual([planRecette({ ...recetteDefaults(), format: "horizontal" }).width, planRecette(recetteDefaults()).height], [1920, 1920]);
  });
  it("éléments un à un, dans la durée de la liste ; le rythme resserre les apparitions", () => {
    const d = recetteDefaults();
    const t = recetteTimeline(d);
    assert.ok(t.itemTimes.every((x, i, a) => x >= 0 && (i === 0 || x > a[i - 1])));
    assert.ok(t.itemTimes.at(-1)! + 0.3 <= t.list[1] - t.list[0], "le dernier élément apparaît avant la fin de la liste");
    // Défaut du rendu du 18/10 : dernier élément lisible 0,6 s seulement → au moins READ_HOLD_SEC avant le fondu.
    for (const n of [2, 5, 6]) for (const D of [5, 8, 10]) {
      const tt = recetteTimeline({ ...d, items: Array(n).fill("x"), durationSec: D });
      assert.ok(tt.list[1] - tt.list[0] - 0.3 - tt.itemTimes.at(-1)! >= READ_HOLD_SEC - 1e-9, `n=${n} D=${D}`);
    }
    // Le rythme agit quand il reste de la place (sinon l'écart est déjà borné par la durée).
    const roomy = { ...d, durationSec: 10, items: ["a", "b", "c"] };
    assert.ok(recetteTimeline({ ...roomy, tempo: 1.5 }).itemTimes[1] < recetteTimeline(roomy).itemTimes[1]);
    assert.ok(recetteTimeline({ ...d, durationSec: 5, items: Array(6).fill("x") }).itemTimes.at(-1)! < recetteTimeline({ ...d, durationSec: 5, items: Array(6).fill("x") }).list[1]);
  });
  it("liste : agrandie en vertical et en carré, en cartes sur trois colonnes en paysage (défauts du rendu du 18/10)", () => {
    const list = (format: "vertical" | "horizontal" | "carre") => planRecette({ ...recetteDefaults(), format }).scenes.find((s) => s.id === "liste")!;
    assert.deepEqual([list("vertical").grid, list("vertical").itemScale], ["baseline", 1.5]);
    assert.deepEqual([list("carre").grid, list("carre").itemScale], ["baseline", 1.3]);
    assert.deepEqual([list("horizontal").grid, list("horizontal").itemScale], ["modulaire", 1]);
    assert.deepEqual([list("horizontal").title, list("horizontal").subtitle], ["Ingrédients", ""], "intitulé au-dessus des cartes");
    assert.deepEqual([list("vertical").title, list("vertical").subtitle], ["", "Ingrédients"]);
  });
  it("résultat chiffré → mise en page chiffre ; sans signature → pas de scène finale", () => {
    const p = planRecette({ ...recetteDefaults(), brand: "" });
    assert.equal(p.scenes.find((s) => s.id === "resultat")!.layout, "chiffre");
    assert.ok(!p.scenes.some((s) => s.id === "signature"));
    assert.equal(planRecette({ ...recetteDefaults(), texts: { ...recetteDefaults().texts, resultat: "Bon appétit" } }).scenes.find((s) => s.id === "resultat")!.layout, "motCle");
  });
  it("avertit quand les éléments apparaîtraient presque ensemble (trop d'éléments pour la durée)", () => {
    const r = planFromParams({ ...recetteDefaults(), durationSec: 5, items: Array(6).fill("x") });
    assert.ok("warnings" in r && r.warnings.some((w) => w.includes("presque en même temps")));
    const ok2 = planFromParams(recetteDefaults());
    assert.ok("warnings" in ok2 && !ok2.warnings.some((w) => w.includes("presque en même temps")));
  });
  it("planFromParams : validation obligatoire avant le plan", () => {
    assert.ok("plan" in planFromParams(recetteDefaults()));
    assert.ok("errors" in planFromParams({ ...recetteDefaults(), fps: 12 }));
  });
  it("polices : uniquement des fichiers locaux existants", () => {
    for (const f of MOTION_FONTS) for (const face of motionFontFaces([f])) assert.ok(existsSync(`public/${face.path}`), face.path);
  });
});
