import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { BROLL_TEMPLATES, clauses, enumerationAt, passageFor, sceneFromTemplate, templateUnfitReason } from "../../src/editor/broll-library.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { itemReveal, planScenes, sceneEnvelope } from "../../src/editor/scenes.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import type { Word } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

const words = (text: string, start = 0): Word[] =>
  text.split(" ").map((t, i) => ({ id: `w${i}`, text: t, start: start + i * 0.4, end: start + i * 0.4 + 0.35, confidence: null, timing: "whisper" }));

// Passage réel de VIDEO 23 (transcription whisper, ponctuation d'origine).
const VIDEO23 = "Vos entreprises doivent avoir plusieurs visages, plusieurs formats et surtout une agité propre Montrez votre équipe, montrez vos produits, montrez vos locaux, montrez vos clients Montrez votre savoir-faire Ainsi, si une personne qui l'entreprise demeure,";
const enumTpl = BROLL_TEMPLATES.find((t) => t.id === "enumeration")!;

describe("énumération synchronisée : détection", () => {
  const ws = words(VIDEO23);
  const at = (txt: string) => ws.find((w) => w.text === txt)!.start + 0.01;
  it("découpe en propositions sur virgules, pauses et majuscules (pas après un sigle)", () => {
    const cs = clauses(words("Montrez votre équipe, montrez vos produits DR Studio est là"));
    assert.deepEqual(cs.map((c) => c.map((w) => w.text).join(" ")), ["Montrez votre équipe,", "montrez vos produits", "DR Studio est là"]);
  });
  it("VIDEO 23 : les cinq « montrez… » forment une énumération, où que soit la tête de lecture dedans", () => {
    for (const w of ["équipe,", "locaux,", "savoir-faire"]) assert.equal(enumerationAt(ws, at(w))!.length, 5, w);
  });
  it("hors énumération : rien", () => {
    assert.equal(enumerationAt(ws, at("visages,")), null);
    assert.equal(enumerationAt(ws, at("Ainsi,")), null);
  });
  it("liste de déterminants sans verbe commun", () => {
    const g = enumerationAt(words("votre équipe, vos produits, vos locaux"), 0.1)!;
    assert.equal(g.length, 3);
  });
});

describe("énumération synchronisée : scène", () => {
  const ws = words(VIDEO23);
  const start = ws.find((w) => w.text === "équipe,")!.start + 0.01;
  const passage = passageFor(enumTpl, ws, start)!;
  const sc = sceneFromTemplate(enumTpl, passage)!;
  it("verbe commun en sous-titre, éléments sans répétition, rien d'inventé", () => {
    assert.equal(sc.subtitle, "Montrez…");
    assert.deepEqual(sc.items, ["Votre équipe", "Vos produits", "Vos locaux", "Vos clients", "Votre savoir-faire"]);
    assert.equal(sc.layout, "etapes");
    assert.equal(sc.grid, "baseline");
  });
  it("chaque élément apparaît sur son premier mot distinctif (« votre », « vos »)", () => {
    assert.deepEqual(sc.itemWordIds!.map((id) => ws.find((w) => w.id === id)!.text.toLowerCase()), ["votre", "vos", "vos", "vos", "votre"]);
    assert.equal(sc.fromWordId, passage[0].id);
    assert.equal(sc.toWordId, passage.at(-1)!.id);
  });
  it("refusée hors énumération, avec la raison", () => {
    const p = passageFor(enumTpl, ws, ws.find((w) => w.text === "visages,")!.start)!;
    assert.equal(sceneFromTemplate(enumTpl, p), null);
    assert.match(templateUnfitReason(enumTpl, p)!, /énumération/);
  });

  it("plan : instants des éléments dans le montage ; un mot coupé → apparition échelonnée et avertissement", () => {
    const g = { ...defaultSettings().graphics, enabled: true, scenes: [sc] };
    const total = ws.at(-1)!.end + 1;
    const full = planScenes(g, ws, buildTimeline([{ start: 0, end: total }], 30), total).scenes[0];
    assert.equal(full.itemTimes!.length, 5);
    assert.ok(full.itemTimes!.every((t, i, a) => t >= 0 && (i === 0 || t > a[i - 1])), JSON.stringify(full.itemTimes));
    const vos = ws.find((w) => w.id === sc.itemWordIds![1])!;
    const cut = planScenes(g, ws, buildTimeline([{ start: 0, end: vos.start - 0.01 }, { start: vos.end + 0.01, end: total }], 30), total);
    assert.equal(cut.scenes[0].itemTimes, null);
    assert.ok(cut.warnings.some((x) => x.includes("énumération")));
  });
  it("apparition : invisible avant son mot, complète 0,3 s après ; sans instants, comportement échelonné inchangé", () => {
    const scene = { duration: 6, enter: "fondu" as const, exit: "fondu" as const, itemTimes: [0.5, 2] };
    assert.equal(itemReveal(1.9, 1, scene), 0);
    assert.equal(itemReveal(2.4, 1, scene), 1);
    assert.equal(itemReveal(1, 2, { ...scene, itemTimes: null }), sceneEnvelope(1, 6, "fondu", "fondu", 3).reveal);
  });
  it("sauvegarde : instants conservés si un par élément, sinon abandonnés", () => {
    const ok = sanitizeSettings({ graphics: { scenes: [sc] } }).graphics.scenes[0];
    assert.deepEqual(ok.itemWordIds, sc.itemWordIds);
    const bad = sanitizeSettings({ graphics: { scenes: [{ ...sc, itemWordIds: ["w1"] }] } }).graphics.scenes[0];
    assert.equal(bad.itemWordIds, null);
  });
});

describe("énumération synchronisée : verbes à la première personne (audit du 20/10)", () => {
  // Passage réel du projet d'audit (transcription whisper) : pas de mot répété, mais un pronom sujet à chaque élément.
  const ws = words("Ma méthode est simple. J'analyse, j'identifie les failles, je construis une stratégie et je mesure les résultats.");
  const at = (txt: string) => ws.find((w) => w.text === txt)!.start + 0.01;
  it("« et » suivi d'un pronom sujet ouvre une proposition ; les quatre actions forment l'énumération", () => {
    for (const w of ["J'analyse,", "failles,", "stratégie", "résultats."]) assert.equal(enumerationAt(ws, at(w))!.length, 4, w);
    const scene = sceneFromTemplate(enumTpl, passageFor(enumTpl, ws, at("failles,"))!);
    assert.deepEqual(scene!.items, ["J'analyse", "J'identifie les failles", "Je construis une stratégie", "Je mesure les résultats"]);
  });
  it("« et » suivi d'un nom ne coupe pas (« des photos et des vidéos » reste un seul élément)", () => {
    const cs = clauses(words("Je publie des photos et des vidéos"));
    assert.equal(cs.length, 1);
  });
});

describe("énumération synchronisée : scène repoussée par la précédente (22/10)", () => {
  it("les éléments restent calés sur leurs mots quand le début de la scène est repoussé", () => {
    const ws = words("Il cherche son activité il cherche son lieu Mais ta page contient des photos une photo et le numéro fin fin fin");
    const id = (t: string, from = 0) => ws.find((w, i) => i >= from && w.text === t)!.id;
    const g = {
      ...defaultSettings().graphics,
      enabled: true,
      scenes: [
        { id: "a", proposalId: null, layout: "etapes" as const, preset: null, title: "", subtitle: "", items: [], media: null, fromWordId: id("Il"), toWordId: id("lieu"), keepFace: false, palette: null, enter: "fondu" as const, exit: "rapide" as const },
        // Commence au mot « Mais », qui suit de près la fin de la scène précédente (+ son maintien) : elle est repoussée.
        { id: "b", proposalId: null, layout: "etapes" as const, preset: null, title: "", subtitle: "", items: ["photos", "numéro"], media: null, fromWordId: id("Mais"), toWordId: id("numéro"), keepFace: false, palette: null, enter: "fondu" as const, exit: "rapide" as const, itemWordIds: [id("photos"), id("numéro")] },
      ],
    };
    const total = ws.at(-1)!.end + 1;
    const plan = planScenes(g, ws, buildTimeline([{ start: 0, end: total }], 30), total);
    const b = plan.scenes.find((s) => s.id === "b")!;
    const a = plan.scenes.find((s) => s.id === "a")!;
    assert.ok(Math.abs(b.start - (a.start + a.duration)) < 1e-9, "scène b repoussée à la fin de a");
    for (const [i, word] of ["photos", "numéro"].entries()) {
      const w = ws.find((x) => x.id === id(word))!;
      assert.ok(Math.abs(b.start + b.itemTimes![i] - w.start) < 1e-6, `« ${word} » apparaît sur son mot`);
    }
  });
});
