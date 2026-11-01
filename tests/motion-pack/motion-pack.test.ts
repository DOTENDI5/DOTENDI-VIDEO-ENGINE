// Bibliothèque Motion Design : lecture du pack, plan du cerveau (sélection ET rejet justifiés), placement des sons,
// contrôle des couleurs. S'exécute seulement si le pack est présent (copie locale hors Git) ; aucun rendu ici.
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { chargerStyles, evenementsDe, lireDefauts, lireLongueur, racinePack } from "../../src/motion-pack/catalogue.ts";
import { lireEntreeMotionDesign, planifier, recommanderStyles, type EntreeMotionDesign } from "../../src/motion-pack/cerveau.ts";
import { presenceCouleur } from "../../src/motion-pack/controle.ts";
import { instantsForts } from "../../src/motion-pack/rendu.ts";

const PACK = existsSync(racinePack());
const entree = (o: Partial<EntreeMotionDesign> = {}): EntreeMotionDesign => ({ brief: "Annonce d'une soirée", objectif: "Faire venir du monde", typeVideo: "annonce", styleId: "motion-neon-glow", directionArtistique: "nocturne", couleurs: {}, typographie: null, dureeSec: 6, format: "vertical", texte: "LIVE", sousTexte: "SAMEDI", medias: [], sons: true, ...o });

describe("lecture des fichiers du pack (fonctions pures)", () => {
  it("valeurs par défaut lues dans le gabarit, longueur conseillée lue dans « This style »", () => {
    const d = lireDefauts("const DEFAULT_DUR = 6, DEFAULT_TEXT = 'NEON', DEFAULT_SUB = 'OPEN LATE';\nconst DEFAULT_COLORS = { bg: '#0a0610', c1: '#FF2BD6' };");
    assert.deepEqual(d, { dureeSec: 6, texte: "NEON", sousTexte: "OPEN LATE", couleurs: { bg: "#0a0610", c1: "#ff2bd6" } });
    assert.deepEqual(lireLongueur("`text` is the sign word (keep it to 4-8 characters)"), { min: 4, max: 8, unite: "caracteres" });
    assert.deepEqual(lireLongueur("`text` is the words (best with 2-6)"), { min: 2, max: 6, unite: "mots" });
    assert.equal(lireLongueur("`text` is optional"), null);
  });

  it("mots du mouvement → événements : mots entiers seulement (« constant » n'est pas « stat »)", () => {
    assert.deepEqual(evenementsDe(["Constant buzz modulation"]).evenements, ["scintillement"]);
    assert.deepEqual(evenementsDe(["The beat length is set from the word count"]).evenements, []);
    assert.deepEqual(evenementsDe(["Each cell flips through characters"]).sfxSuggeres.map((s) => s.categorie), ["Gear"]);
  });
});

describe("pack réel", { skip: !PACK && "pack absent (workspace/bibliotheque-motion/original)" }, () => {
  it("20 styles, fichiers présents, mêmes paramètres communs, déterministes, transparence possible", () => {
    const s = chargerStyles();
    assert.equal(s.length, 20);
    assert.deepEqual(s.map((x) => x.numero), Array.from({ length: 20 }, (_, i) => i + 1));
    for (const f of s) {
      assert.ok(f.mouvement.length && f.contrat.length && f.bonPour.length && f.eviter.length, f.id);
      assert.ok(f.capacites.transparence && f.capacites.deterministe && f.capacites.formatsLibres, f.id);
      assert.ok(f.cles.includes("bg") && f.cles.includes("c1"), f.id);
    }
  });

  it("plan : couleurs de la DA appliquées aux seuls rôles fournis ; « Money » écarté si le brief ne parle pas d'argent", () => {
    const p = planifier(entree({ couleurs: { fond: "#0B0614", principale: "#FF3B6B" } }));
    assert.deepEqual(p.couleurs, { bg: "#0b0614", c1: "#ff3b6b" });
    assert.deepEqual(p.categoriesSons, ["Clicks"]);
    assert.ok(p.ecartes.some((x) => x.element === "catégorie de sons Money" && /ne parle pas d'argent/.test(x.raison)));
    assert.ok(p.ecartes.some((x) => x.element === "catégorie de sons Whooshes"));
    const argent = planifier(entree({ brief: "Payer ses factures avec Mobile Money" }));
    assert.ok(argent.categoriesSons.includes("Money"));
  });

  it("plan : règles du pack appliquées (longueur du texte, fond clair déconseillé, couleur inexistante écartée)", () => {
    const p = planifier(entree({ texte: "BIENVENUE A TOUS", couleurs: { fond: "#ffffff", quatrieme: "#123456" } }));
    assert.ok(p.avertissements.some((x) => /4-8/.test(x)));
    assert.ok(p.avertissements.some((x) => /fonds clairs/.test(x)));
    assert.ok(p.ecartes.some((x) => x.element === "couleur quatrieme" && /pas de couleur c4/.test(x.raison)));
  });

  it("sans style ou sans texte : besoin humain (rien n'est inventé) ; style suggéré d'après le brief", () => {
    assert.throws(() => planifier(entree({ styleId: null })), (e: Error & { besoinHumain?: boolean }) => Boolean(e.besoinHumain) && /Suggestions/.test(e.message));
    assert.throws(() => planifier(entree({ texte: "" })), (e: Error & { besoinHumain?: boolean }) => Boolean(e.besoinHumain));
    assert.ok(recommanderStyles({ brief: "airport travel departures countdown", objectif: "", typeVideo: "" }, chargerStyles())[0].id === "motion-split-flap");
  });

  it("typographie : emploi serif aussi pour Art Déco, emploi mono jamais remplacé", () => {
    assert.deepEqual(planifier(entree({ styleId: "motion-art-deco", texte: "GALA", typographie: "Cinzel" })).polices, { sans: "Cinzel", serif: "Cinzel" });
    const s = planifier(entree({ styleId: "motion-split-flap", texte: "NOW|BOARDING", typographie: "Anton" }));
    assert.deepEqual(s.polices, { sans: "Anton" });
    assert.ok(s.ecartes.some((x) => x.element === "typographie (emploi mono)"));
  });

  it("médias : fichier hors projet ou absent écarté ; musique hors bibliothèque écartée", () => {
    const p = planifier(entree({ medias: [{ type: "video", chemin: "C:/Windows/win.ini" }, { type: "musique", chemin: "package.json" }] }));
    assert.equal(p.fond, null);
    assert.equal(p.musique, null);
    assert.equal(p.ecartes.filter((x) => x.element.startsWith("média") || x.element === "musique").length, 2);
  });
});

describe("entrée et mesures", () => {
  it("entrée stricte : format, durée, typographie et médias vérifiés", () => {
    const e = lireEntreeMotionDesign({ brief: "b", objectif: "o", format: "cinema", dureeSec: -1, typographie: "Comic Sans", medias: [{ type: "gif", chemin: "x" }] });
    assert.ok("problemes" in e && e.problemes.length === 4, JSON.stringify(e));
    assert.ok("entree" in lireEntreeMotionDesign({ brief: "b", objectif: "o", format: "carre", dureeSec: 5 }));
  });

  it("sons calés sur les pics de mouvement, espacés d'au moins 1,5 s, nombre limité", () => {
    const e = Array.from({ length: 180 }, (_, i) => ([10, 11, 12, 60, 61, 100, 150].includes(i) ? 20 + i / 10 : 0.2));
    const t = instantsForts(e, 30, 3);
    assert.ok(t.length <= 3);
    assert.ok(t.every((x, i) => i === 0 || x.t - t[i - 1].t >= 1.5));
    assert.deepEqual(instantsForts(Array(90).fill(0), 30, 4), []);
  });

  it("présence d'une couleur : mesurée sur l'image où elle est la plus visible", () => {
    const img = (rgb: number[], n: number, autre: number[], m: number) => new Uint8Array([...Array(n).fill(rgb).flat(), ...Array(m).fill(autre).flat()]);
    const vert = [61, 220, 132];
    assert.equal(presenceCouleur([img(vert, 0, [0, 0, 0], 100), img(vert, 10, [0, 0, 0], 90)], "#3ddc84"), 0.1);
  });
});
