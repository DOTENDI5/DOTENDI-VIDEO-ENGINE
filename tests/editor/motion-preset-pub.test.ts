// Extension « publicité » du preset recette-etapes (31/10/2026), après le test de bout en bout Yaar Bissap :
// le rendu était muet, sans appel à l'action, et aligné à gauche. Trois options facultatives : cta, musique, alignement.
// Sans ces options, le plan reste celui d'avant (rétrocompatibilité des paramètres v1 existants).
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { listContentWidth, sceneEnvelope } from "../../src/editor/scenes.ts";
import { planFromParams, validateForPreset } from "../../src/motion/library.ts";
import { planRecette, recetteDefaults, recetteTimeline } from "../../src/motion/presets/recette-etapes.ts";

const base = () => recetteDefaults();
const params = (o: Record<string, unknown>) => ({ ...base(), ...o });
const plan = (raw: unknown) => {
  const r = planFromParams(raw);
  assert.ok(!("errors" in r), "errors" in r ? r.errors.join(" | ") : "");
  return r.plan;
};

describe("preset recette-etapes : options publicité", () => {
  it("sans option, le plan est inchangé (pas de musique, alignement du style, dernière scène = signature)", () => {
    const p = plan(base());
    assert.equal(p.music, null);
    const v = validateForPreset(base());
    assert.ok(v.ok);
    assert.deepEqual(p, planRecette(v.params));
    assert.equal(p.scenes.at(-1)!.title, "DR STUDIO");
    assert.equal(p.scenes.at(-1)!.subtitle, "");
  });

  it("CTA : grande ligne de la carte de fin, signature dessous, temps de lecture plus long que la signature seule", () => {
    const p = plan(params({ texts: { ...base().texts, cta: "Partage ta version en commentaire" } }));
    const last = p.scenes.at(-1)!;
    assert.equal(last.title, "Partage ta version en commentaire");
    assert.equal(last.subtitle, "DR STUDIO");
    const sans = recetteTimeline({ ...base(), cta: "" });
    const avec = recetteTimeline({ ...base(), cta: "Partage ta version" });
    assert.ok(avec.brand![1] - avec.brand![0] > sans.brand![1] - sans.brand![0]);
    assert.ok(avec.brand![1] - avec.brand![0] >= 2, "au moins 2 s pour lire marque + CTA");
  });

  it("CTA sans signature : la dernière scène affiche le CTA seul", () => {
    const p = plan(params({ brand: "", texts: { ...base().texts, cta: "Abonne-toi" } }));
    assert.equal(p.scenes.at(-1)!.title, "Abonne-toi");
  });

  it("CTA trop long refusé", () => {
    const v = validateForPreset(params({ texts: { ...base().texts, cta: "x".repeat(41) } }));
    assert.ok(!v.ok);
  });

  it("alignement centré appliqué à toutes les scènes ; valeur inconnue refusée", () => {
    const p = plan(params({ align: "centre" }));
    assert.ok(p.scenes.every((s) => s.style.align === "centre"));
    const v = validateForPreset(params({ align: "droite" }));
    assert.ok(!v.ok && v.errors.some((e) => e.includes("Alignement")));
  });

  it("musique : chemin de la bibliothèque accepté avec avertissement de licence ; volume et fondus dans le plan", () => {
    const raw = params({ music: { path: "assets/music/dr-studio/mixkit-happy-home-801.mp3", volume: 0.6 } });
    const v = validateForPreset(raw);
    assert.ok(v.ok);
    assert.ok(v.warnings.some((w) => w.includes("licence")));
    const p = plan(raw);
    assert.deepEqual(p.music, { path: "assets/music/dr-studio/mixkit-happy-home-801.mp3", volume: 0.6, startSec: 0, fadeInSec: 0.3, fadeOutSec: 1 });
    const p2 = plan(params({ music: { path: "assets/music/a.mp3", volume: 0.5, startSec: 1.7 } }));
    assert.equal(p2.music!.startSec, 1.7);
  });

  it("enchaînements : sortie rapide entre scènes (moins d'images creuses), fondu conservé sur la dernière", () => {
    const p = plan(params({ texts: { ...base().texts, cta: "Partage ta version" } }));
    assert.deepEqual(p.scenes.map((s) => s.exit), ["rapide", "rapide", "rapide", "fondu"]);
    // Images où aucune scène n'est visible à 50 % au moins (fondu de sortie + entrée de la suivante), 30 i/s.
    const low = Array.from({ length: p.durationInFrames - 30 }, (_, i) => i + 15).filter((f) => {
      const t = f / p.fps;
      const visible = p.scenes.filter((s) => t >= s.start && t < s.start + s.duration).map((s) => {
        const e = sceneEnvelope(t - s.start, s.duration, s.enter, s.exit, 0);
        return Math.min(e.opacity, e.reveal);
      });
      return Math.max(0, ...visible) < 0.5;
    });
    assert.ok(low.length <= 4 * (p.scenes.length - 1), `${low.length} images creuses`);
  });

  it("lisibilité téléphone : titre et appel à l'action en mot-clé (grande taille), signature seule inchangée", () => {
    const p = plan(params({ texts: { ...base().texts, cta: "Partage ta version" } }));
    assert.equal(p.scenes[0].layout, "motCle");
    assert.equal(p.scenes.at(-1)!.layout, "motCle");
    assert.equal(plan(base()).scenes.at(-1)!.layout, "phrase");
  });

  it("alignement centré : la liste synchronisée est centrée en bloc ; sans option, aucun champ nouveau", () => {
    const p = plan(params({ align: "centre" }));
    assert.equal(p.scenes.find((s) => s.id === "liste")!.listAlign, "centre");
    const d = plan(base());
    assert.ok(d.scenes.every((s) => s.listAlign === undefined && s.subtitleScale === undefined));
  });

  it("carte de fin avec CTA : signature agrandie (texte secondaire ×1,6) ; signature seule inchangée", () => {
    const p = plan(params({ texts: { ...base().texts, cta: "Partage ta version" } }));
    assert.equal(p.scenes.at(-1)!.subtitleScale, 1.6);
  });

  it("largeur de liste : ligne la plus longue, coupure équilibrée sur deux lignes, bornée par la largeur disponible", () => {
    const m = (t: string) => t.length * 10;
    assert.equal(listContentWidth(["1 l d'eau"], [1], m, 1000), 90);
    // « 50 g de fleurs de bissap » sur deux lignes : meilleure coupure « 50 g de fleurs » / « de bissap » (140).
    assert.equal(listContentWidth(["50 g de fleurs de bissap"], [2], m, 1000), 140);
    assert.equal(listContentWidth(["Feuilles", "50 g de fleurs de bissap"], [1, 2], m, 1000), 140);
    assert.equal(listContentWidth(["x".repeat(100)], [1], m, 800), 800);
    assert.equal(listContentWidth([], [], m, 800), 0);
    // Éléments déjà lus réduits (×0,88) : la largeur finale tient compte de la réduction.
    assert.equal(listContentWidth(["abcdefghij", "abcde"], [1, 1], m, 1000, [0.88, 1]), 88);
  });

  it("musique : chemin hors bibliothèque, remontée de dossier ou volume invalide refusés", () => {
    for (const music of [
      { path: "C:/Users/x/musique.mp3", volume: 0.5 },
      { path: "assets/music/../../secret.mp3", volume: 0.5 },
      { path: "assets/images/logo.png", volume: 0.5 },
      { path: "assets/music/a.mp3", volume: 1.5 },
      { path: "assets/music/a.mp3", volume: 0.5, startSec: -1 },
    ]) {
      const v = validateForPreset(params({ music }));
      assert.ok(!v.ok, JSON.stringify(music));
    }
  });
});
