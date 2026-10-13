import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { applyPreset, BUILTIN_PRESETS, defaultSettings, stripProjectOnlySettings } from "../../src/editor/presets.ts";
import { type MediaCandidate, proposeScenes, shortPhrase, splitSentences } from "../../src/editor/scene-proposals.ts";
import { SCENE_PRESETS, contrastRatio, duplicateCaptionIntervals, hideCaptionsIn, paletteProblems, sceneStyle } from "../../src/editor/scenes.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import type { GraphicScene, MediaInfo, ProjectSettings, Transcript, Word } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

/** Mots réguliers : 0,35 s par mot, 0,05 s entre les mots, 0,6 s entre les phrases. */
const wordsOf = (sentences: string[], startAt = 0.5) => {
  const out: Word[] = [];
  let t = startAt;
  sentences.forEach((s, si) => {
    for (const text of s.split(/\s+/)) {
      out.push({ id: `w${out.length}`, text, start: t, end: t + 0.35, confidence: 0.9, timing: "whisper" });
      t += 0.4;
    }
    if (si < sentences.length - 1) t += 0.6;
  });
  return out;
};

const JULES = ["Je m'appelle Jules René.", "J'ai fréquenté le lycée X.", "C'était une très belle expérience.", "Voilà, c'est toute mon histoire."];
const words = wordsOf(JULES);
const duration = words.at(-1)!.end + 1;
const fullTl = buildTimeline([{ start: 0, end: duration }], 30);
const info: MediaInfo = { durationSec: duration, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
const transcript: Transcript = { version: 1, language: "fr", source: "manual", model: null, words, segments: [], edited: false, warnings: [], createdAt: "2026-10-13T00:00:00.000Z" };

const planWith = (patch: (s: ProjectSettings) => void, silences: { start: number; end: number }[] | null = []) => {
  const s = defaultSettings();
  s.silence.enabled = silences !== null && silences.length > 0;
  patch(s);
  return buildEditPlan({ settings: s, source: { kind: "project", path: "source.mp4" }, info, silences, transcript, sfxLibrary: [] });
};

describe("scènes graphiques : propositions (règles heuristiques)", () => {
  const proposals = proposeScenes(words, fullTl, []);
  const bySentence = (needle: string) => proposals.find((p) => p.sentence.includes(needle));

  it("découpe la transcription en 4 phrases", () => {
    assert.deepEqual(splitSentences(words).map((s) => s.text), JULES);
  });
  it("présentation : visage gardé, nom en bandeau", () => {
    const p = bySentence("Jules")!;
    assert.equal(p.visual, "visage");
    assert.equal(p.scene?.layout, "nom");
    assert.equal(p.scene?.title, "Jules René");
  });
  it("lycée X : scène plein écran typographique, sans logo inventé", () => {
    const p = bySentence("lycée")!;
    assert.equal(p.visual, "graphique");
    assert.equal(p.scene?.layout, "carte");
    assert.equal(p.scene?.title, "Lycée X");
    assert.equal(p.scene?.media, null);
    assert.match(p.reason, /aucun logo/);
  });
  it("lycée X avec un vrai fichier local à ce nom : l'image est proposée", () => {
    const media: MediaCandidate[] = [{ media: { kind: "builtin", path: "assets/images/lycee-x-logo.png" }, name: "lycee-x-logo.png" }, { media: { kind: "builtin", path: "assets/images/google.png" }, name: "google.png" }];
    const p = proposeScenes(words, fullTl, media).find((x) => x.sentence.includes("lycée"))!;
    assert.equal(p.scene?.media?.path, "assets/images/lycee-x-logo.png");
    assert.equal(p.scene?.preset, "carteIllustree");
    // Un autre lycée ne reçoit jamais ce logo.
    const other = wordsOf(["J'ai fréquenté le lycée Y."]);
    const q = proposeScenes(other, buildTimeline([{ start: 0, end: 5 }], 30), media, { minGapSec: 0, maxCoverage: 1, introSec: 0 })[0];
    assert.equal(q.scene?.media, null);
  });
  it("émotion : on garde le visage, aucune scène", () => {
    const p = bySentence("belle")!;
    assert.equal(p.visual, "visage");
    assert.equal(p.scene, null);
  });
  it("conclusion : pause éditoriale avec une phrase courte, sans « Voilà »", () => {
    const p = bySentence("histoire")!;
    assert.equal(p.visual, "pause");
    assert.equal(p.scene?.layout, "phrase");
    assert.equal(p.scene?.title, "C'est toute mon histoire");
  });
  it("intervalles : chaque proposition couvre exactement sa phrase", () => {
    const p = bySentence("lycée")!;
    const ws = words.filter((w) => w.start >= p.src.start - 1e-9 && w.end <= p.src.end + 1e-9);
    assert.equal(ws.map((w) => w.text).join(" "), "J'ai fréquenté le lycée X.");
    assert.ok(Math.abs(p.edit.start - p.src.start) < 1e-6, "sans coupe, montage = source");
  });
  it("identifiants stables : un recalcul donne les mêmes propositions", () => {
    assert.deepEqual(proposeScenes(words, fullTl, []).map((p) => p.id), proposals.map((p) => p.id));
  });
  it("pas une scène par phrase : écart minimal entre deux scènes plein écran", () => {
    const many = wordsOf(["Le lycée Hugo.", "Le collège Ferry.", "L'école Curie.", "Le club Alpha."]);
    const tl = buildTimeline([{ start: 0, end: many.at(-1)!.end + 1 }], 30);
    const full = proposeScenes(many, tl, []).filter((p) => p.scene && p.scene.layout !== "nom");
    for (let i = 1; i < full.length; i++) assert.ok(full[i].edit.start >= full[i - 1].edit.end + 1.5 - 1e-9);
    assert.ok(full.length < 4);
  });
  it("« je suis content » n'est pas pris pour un nom", () => {
    const w = wordsOf(["Aujourd'hui je suis content."]);
    const p = proposeScenes(w, buildTimeline([{ start: 0, end: 5 }], 30), []);
    assert.ok(!p.some((x) => x.scene?.layout === "nom"));
  });
  it("chiffres et dates", () => {
    const w = wordsOf(["Nous avons aidé 250 clients.", "J'ai commencé en 2015 puis tout changé en 2020."]);
    const p = proposeScenes(w, buildTimeline([{ start: 0, end: 12 }], 30), [], { minGapSec: 0, maxCoverage: 1, introSec: 0 });
    assert.equal(p[0].scene?.layout, "chiffre");
    assert.equal(p[0].scene?.title, "250 clients");
    assert.equal(p[1].scene?.layout, "etapes");
    assert.deepEqual(p[1].scene?.items, ["2015", "2020"]);
  });
  it("phrase courte : mots de liaison retirés, refus au-delà de la limite", () => {
    assert.equal(shortPhrase("Donc, bref, il faut agir."), "Il faut agir");
    assert.equal(shortPhrase("un deux trois quatre cinq six sept huit", 7), null);
  });
});

const accept = (needle: string): GraphicScene => {
  const p = proposeScenes(words, fullTl, []).find((x) => x.sentence.includes(needle))!;
  return p.scene!;
};

describe("scènes graphiques : placement dans le montage", () => {
  it("désactivées par défaut : aucun changement du rendu actuel", () => {
    const plan = planWith(() => {});
    assert.deepEqual(plan.scenes, []);
    assert.equal(defaultSettings().graphics.enabled, false);
  });
  it("la scène couvre ses mots, avec une petite avance et un maintien", () => {
    const sc = accept("lycée");
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
    });
    const first = words.find((w) => w.id === sc.fromWordId)!;
    const last = words.find((w) => w.id === sc.toWordId)!;
    const [p] = plan.scenes;
    assert.ok(p.fullScreen);
    assert.ok(Math.abs(p.start - (first.start - 0.12)) < 1e-6);
    assert.ok(Math.abs(p.start + p.duration - (last.end + 0.3)) < 1e-6);
  });
  it("la scène suit les coupes de silence (temps du montage, pas de la source)", () => {
    const sc = accept("lycée");
    const first = words.find((w) => w.id === sc.fromWordId)!;
    // Silence coupé avant la phrase : tout est avancé d'autant.
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
      s.silence = { ...s.silence, enabled: true, minSilenceSec: 0.3, paddingBeforeSec: 0, paddingAfterSec: 0, minKeepSec: 0, minCutSec: 0.1 };
    }, [{ start: 0, end: 0.45 }]);
    const shift = 0.45;
    assert.ok(plan.scenes[0].start < first.start - 0.12 - shift + 0.05, `début ${plan.scenes[0].start}`);
  });
  it("mot coupé au montage : scène retirée et signalée (pas placée au hasard)", () => {
    const sc = { ...accept("lycée"), fromWordId: "inexistant" };
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
    });
    assert.equal(plan.scenes.length, 0);
    assert.ok(plan.warnings.some((w) => w.includes("retirée")));
  });
  it("garder le visage : la scène reste enregistrée mais n'est pas affichée", () => {
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [{ ...accept("lycée"), keepFace: true }];
    });
    assert.equal(plan.scenes.length, 0);
  });
  it("pas de chevauchement : la scène suivante commence à la fin de la précédente", () => {
    const a = accept("lycée");
    const b = { ...accept("histoire"), fromWordId: a.toWordId, id: "b" };
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [b, a];
    });
    for (let i = 1; i < plan.scenes.length; i++) assert.ok(plan.scenes[i].start >= plan.scenes[i - 1].start + plan.scenes[i - 1].duration - 1e-9);
  });
  it("la durée du montage et la voix ne changent pas (la vidéo continue sous la scène)", () => {
    const off = planWith(() => {});
    const on = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [accept("lycée"), accept("histoire")];
    });
    assert.equal(on.durationInFrames, off.durationInFrames);
    assert.deepEqual(on.timeline, off.timeline);
    assert.deepEqual(on.voiceIntervals, off.voiceIntervals);
  });
  it("pause éditoriale : les sous-titres identiques à la phrase affichée sont masqués", () => {
    const sc = accept("histoire");
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
    });
    const [p] = plan.scenes;
    const inScene = plan.captions.pages.flatMap((pg) => pg.words).filter((w) => (w.start + w.end) / 2 >= p.start && (w.start + w.end) / 2 < p.start + p.duration);
    assert.equal(inScene.length, 0);
    // Ailleurs les sous-titres restent.
    assert.ok(plan.captions.pages.some((pg) => pg.words.some((w) => /jules/i.test(w.text))));
  });
  it("carte « Lycée X » : les sous-titres restent (la phrase dite n'est pas affichée en entier)", () => {
    const sc = accept("lycée");
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
    });
    assert.deepEqual(duplicateCaptionIntervals(plan.scenes, plan.captions.pages), []);
    assert.ok(plan.captions.pages.some((pg) => pg.words.some((w) => /fréquenté/i.test(w.text))));
  });
  it("hideCaptionsIn recalcule les bornes de la page", () => {
    const pages = [{ start: 0, end: 2, words: [{ text: "a", start: 0, end: 0.5, emphasis: false, estimated: false }, { text: "b", start: 1, end: 2, emphasis: false, estimated: false }] }];
    assert.deepEqual(hideCaptionsIn(pages, [{ start: 0.9, end: 3 }]), [{ start: 0, end: 0.5, words: [pages[0].words[0]] }]);
  });
  it("polices des scènes ajoutées aux polices à charger", () => {
    const plan = buildEditPlan({
      settings: { ...defaultSettings(), graphics: { ...defaultSettings().graphics, enabled: true, scenes: [accept("lycée")] } },
      source: { kind: "project", path: "source.mp4" },
      info,
      silences: [],
      transcript,
      sfxLibrary: [],
      assetFonts: [{ family: "Playfair Display", weight: 400, style: "normal", path: "assets/fonts/p.ttf", measured: true }, { family: "Anton", weight: 400, style: "normal", path: "assets/fonts/a.ttf", measured: true }],
    });
    assert.deepEqual(plan.fontFaces.map((f) => f.family), ["Playfair Display"]);
  });
});

describe("scènes graphiques : style, palettes et réglages", () => {
  it("palette du projet appliquée à toutes les scènes, retouche par scène possible", () => {
    const g = { preset: "premiumSombre" as const, palette: { background: "#101010", text: "#FFFFFF", accent: "#33AA77", secondary: "#999999" } };
    assert.equal(sceneStyle(g, { preset: null, palette: null }).palette.background, "#101010");
    assert.equal(sceneStyle(g, { preset: "editorialBlanc", palette: { accent: "#AA3300" } }).palette.accent, "#AA3300");
    assert.equal(sceneStyle(g, { preset: "editorialBlanc", palette: null }).titleFont, "Playfair Display");
    assert.equal(sceneStyle({ preset: "typoDynamique", palette: null }, { preset: null, palette: null }).palette.background, SCENE_PRESETS.typoDynamique.palette.background);
  });
  it("les six presets ont des palettes lisibles (texte ≥ 4,5:1, accent ≥ 3:1)", () => {
    for (const [id, p] of Object.entries(SCENE_PRESETS)) assert.deepEqual(paletteProblems(p.palette), [], id);
  });
  it("contraste : blanc sur noir = 21:1 ; une palette illisible est signalée", () => {
    assert.ok(Math.abs(contrastRatio("#FFF", "#000")! - 21) < 1e-9);
    assert.equal(paletteProblems({ background: "#FFFFFF", text: "#DDDDDD", accent: "#EEEEEE", secondary: "#000000" }).length, 2);
  });
  it("palette illisible : avertissement dans le plan", () => {
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.palette = { background: "#FFFFFF", text: "#EEEEEE", accent: "#000000", secondary: "#000000" };
      s.graphics.scenes = [accept("lycée")];
    });
    assert.ok(plan.warnings.some((w) => w.includes("texte peu lisible")));
  });
  it("validation : réglages absents → valeurs par défaut, scènes nettoyées", () => {
    const s = sanitizeSettings({ graphics: { enabled: "oui", preset: "rose", scenes: [{ id: "a", fromWordId: "w1", toWordId: "w2", layout: "??", title: 5, media: { kind: "builtin", path: "../secret" }, palette: { text: "rouge", accent: "#123456" } }, { id: "sans-mots" }] } });
    assert.equal(s.graphics.enabled, true);
    assert.equal(s.graphics.preset, "editorialBlanc");
    assert.equal(s.graphics.scenes.length, 1);
    assert.equal(s.graphics.scenes[0].layout, "phrase");
    assert.equal(s.graphics.scenes[0].title, "");
    assert.equal(s.graphics.scenes[0].media, null);
    assert.deepEqual(s.graphics.scenes[0].palette, { accent: "#123456" });
    assert.deepEqual(sanitizeSettings({}).graphics, defaultSettings().graphics);
  });
  it("un profil de montage ne touche pas aux scènes du projet et n'en emporte pas", () => {
    const base = defaultSettings();
    base.graphics.scenes = [accept("lycée")];
    base.graphics.rejected = ["x"];
    const applied = applyPreset(base, { ...BUILTIN_PRESETS[0], patch: { ...BUILTIN_PRESETS[0].patch, graphics: { scenes: [], rejected: [], preset: "information" } } });
    assert.equal(applied.graphics.scenes.length, 1);
    assert.deepEqual(applied.graphics.rejected, ["x"]);
    assert.equal(applied.graphics.preset, "information");
    const g = stripProjectOnlySettings(base).graphics as Record<string, unknown>;
    assert.ok(!("scenes" in g) && !("rejected" in g));
  });
});

describe("scènes graphiques : animation", () => {
  it("entrée, maintien immobile, sortie ; jamais de valeur hors de [0, 1]", async () => {
    const { sceneEnvelope, sceneTimings } = await import("../../src/editor/scenes.ts");
    assert.equal(sceneEnvelope(0, 3, "fondu", "fondu").opacity, 0);
    assert.equal(sceneEnvelope(1.5, 3, "fondu", "fondu").opacity, 1);
    assert.equal(sceneEnvelope(1.5, 3, "fondu", "fondu").reveal, 1);
    assert.equal(sceneEnvelope(1.6, 3, "fondu", "fondu").opacity, sceneEnvelope(2.2, 3, "fondu", "fondu").opacity);
    assert.ok(sceneEnvelope(3, 3, "fondu", "fondu").opacity < 1e-9);
    for (let t = -0.5; t < 4; t += 0.05) {
      const e = sceneEnvelope(t, 3, "revelation", "rapide", 2);
      assert.ok(e.opacity >= 0 && e.opacity <= 1 && e.reveal >= 0 && e.reveal <= 1);
    }
    // Scène très courte : entrée + sortie ne dépassent jamais 40 % de sa durée.
    const s = sceneTimings(1, "revelation", "fondu");
    assert.ok(s.inSec + s.outSec <= 0.4 + 1e-9);
    // Le texte secondaire apparaît après le titre.
    assert.ok(sceneEnvelope(0.2, 3, "montee", "fondu", 1).reveal < sceneEnvelope(0.2, 3, "montee", "fondu", 0).reveal);
  });
});

describe("scènes graphiques : transcription réelle (VIDEO 10)", () => {
  it("une règle dont la phrase est trop longue laisse sa chance à la suivante", () => {
    const w = wordsOf(["Les coulisses transforment une entreprise inconnue à une entreprise réelle.", "Qu'est-ce que ton client ne voit jamais dans ton entreprise?"]);
    const p = proposeScenes(w, buildTimeline([{ start: 0, end: 20 }], 30), [], { minGapSec: 0, maxCoverage: 1, introSec: 0 });
    assert.deepEqual(p.map((x) => x.scene?.title), ["Les coulisses transforment une entreprise inconnue à une entreprise réelle", "Qu'est-ce que ton client ne voit jamais dans ton entreprise ?"]);
    // Réglages par défaut : deux phrases collées → une seule scène (écart minimal de 1,5 s).
    assert.equal(proposeScenes(w, buildTimeline([{ start: 0, end: 20 }], 30), []).length, 1);
  });
});

describe("scènes graphiques : cohabitation avec les sous-titres et les effets (constats des images de rendu)", () => {
  it("les effets visant l'image de la personne sont masqués pendant une scène plein écran ; les effets globaux restent", () => {
    const sc = accept("lycée");
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [sc];
      s.effects.progressBar = true;
      s.effects.manual = [
        { id: "cadre", kind: "encadre", start: 3, duration: 1, intensity: 1, source: "manuel" },
        { id: "tard", kind: "texteAnime", start: 9.5, duration: 0.5, intensity: 1, text: "Fin", source: "manuel" },
      ];
    });
    const [p] = plan.scenes;
    assert.ok(p.start < 4 && p.start + p.duration > 3, "l'encadré chevauche bien la scène");
    const kinds = plan.effects.map((e) => e.id);
    assert.ok(!kinds.includes("cadre"));
    assert.ok(kinds.includes("tard"));
    assert.ok(kinds.includes("fx_progress"));
    assert.ok(plan.warnings.some((w) => w.includes("masqué(s) pendant les scènes")));
  });
  it("bande des sous-titres connue de la scène quand des sous-titres restent visibles", () => {
    const plan = planWith((s) => {
      s.graphics.enabled = true;
      s.graphics.scenes = [accept("lycée"), accept("histoire")];
    });
    const lycee = plan.scenes.find((x) => x.title === "Lycée X")!;
    const fin = plan.scenes.find((x) => x.layout === "phrase")!;
    assert.ok(lycee.captionsBand && lycee.captionsBand.top < plan.captions.settings.positionY && lycee.captionsBand.bottom > plan.captions.settings.positionY);
    // Sous-titres masqués (doublon) pendant la pause : toute la hauteur est libre.
    assert.equal(fin.captionsBand, null);
  });
  it("texte secondaire : couleur lisible, sinon couleur du texte", async () => {
    const { readableOn } = await import("../../src/editor/scenes.ts");
    assert.equal(readableOn("#E39B2D", "#EAF1F8", "#102033"), "#102033");
    assert.equal(readableOn("#6B6F78", "#F6F3EC", "#16181D"), "#6B6F78");
  });
});
