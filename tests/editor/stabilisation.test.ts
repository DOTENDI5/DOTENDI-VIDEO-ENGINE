// Stabilisation du 23/10/2026 : un test par défaut corrigé (transcription, phrases, sous-titres, zooms, SFX, inserts,
// émojis, mur de cartes, musique). Les valeurs « avant » citées viennent des mesures faites sur VIDEO 16 / VIDEO 23.
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { buildCaptionPages, markGlue, splitLines } from "../../src/editor/captions.ts";
import { MAX_WALL_CARDS, wallCameraKeys, wallLayout } from "../../src/editor/card-wall.ts";
import { assignEmojis, emojiForWord, isLibraryEmoji } from "../../src/editor/emoji.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { insertRhythmWarnings } from "../../src/editor/scenes.ts";
import { needsCapitalCuts, sentenceEndAt, splitSentences } from "../../src/editor/sentences.ts";
import { BUILTIN_SFX, IMPACT_ON_ZOOM_MIN_GAP_SEC, buildSfxEvents } from "../../src/editor/sfx.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import { DOUBTFUL_CONFIDENCE, doubtfulPassages, editWord, parseWhisperJson, tokenConfidence } from "../../src/editor/transcript.ts";
import { whisperArgs } from "../../src/editor/transcription-mode.ts";
import type { CaptionPage, CaptionWord, MediaInfo, Transcript, Word } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";
import { buildZoomEvents, cameraAt, makeZoom, zoomEnd } from "../../src/editor/zoom.ts";

const cw = (text: string, start: number, end = start + 0.3, emphasis = false): CaptionWord => ({ text, start, end, emphasis, estimated: false });
const word = (id: string, text: string, start: number, confidence: number | null = null): Word => ({ id, text, start, end: start + 0.3, confidence, timing: "whisper" });
const transcriptOf = (words: Word[]): Transcript => ({ version: 1, language: "fr", source: "whisper", model: null, words, segments: [], edited: false, warnings: [], createdAt: "" });

describe("A. transcription : confiance mesurée, passages douteux, correction synchronisée", () => {
  it("whisper.cpp est lancé avec « -ojf » (probabilités des tokens)", () => {
    const a = whisperArgs({ mode: "rapide", modelPath: "m.bin", wav: "a.wav", outBase: "o", language: "fr", threads: 4, prompt: "" });
    assert.ok(a.includes("-ojf") && a.includes("-oj"));
  });
  it("confiance = moyenne des tokens de texte (jetons spéciaux et ponctuation ignorés) ; null sans tokens", () => {
    // Valeurs réelles mesurées le 23/10 (VIDEO 23, extrait de 6 s) : « entrepuille ».
    assert.equal(tokenConfidence([{ text: " entre", p: 0.63 }, { text: "p", p: 0.85 }, { text: "u", p: 0.08 }, { text: "ille", p: 0.51 }]), 0.52);
    assert.equal(tokenConfidence([{ text: " partir", p: 0.99 }, { text: ".", p: 0.66 }, { text: "[_TT_275]", p: 0.05 }]), 0.99);
    assert.equal(tokenConfidence(undefined), null);
  });
  it("parseWhisperJson garde la confiance de chaque mot", () => {
    const t = parseWhisperJson({ transcription: [
      { text: " visage", offsets: { from: 1540, to: 2000 }, tokens: [{ text: " vis", p: 0.99 }, { text: "age", p: 1 }] },
      { text: " péretrophique", offsets: { from: 2490, to: 3300 }, tokens: [{ text: " pé", p: 0.72 }, { text: "ret", p: 0.64 }, { text: "roph", p: 0.56 }, { text: "ique", p: 0.43 }] },
    ] });
    assert.deepEqual(t.words.map((w) => w.confidence), [1, 0.59]);
  });
  it("passages douteux regroupés, sans rien corriger ; un mot confirmé n'est plus signalé", () => {
    const ws = [word("a", "Faire", 0, 0.9), word("b", "entrepuille", 0.4, 0.52), word("c", "péretrophique", 0.8, 0.59), word("d", "jusqu'au", 1.2, 0.81)];
    const d = doubtfulPassages(ws);
    assert.equal(d.length, 1);
    assert.equal(d[0].text, "entrepuille péretrophique");
    assert.equal(d[0].firstWordId, "b");
    assert.ok(d[0].minConfidence < DOUBTFUL_CONFIDENCE);
    // Correction du texte : même identifiant, mêmes horodatages, confiance « confirmée ».
    const t2 = editWord(transcriptOf(ws), "b", { text: "entreprise" });
    const b = t2.words.find((w) => w.id === "b")!;
    assert.equal(b.text, "entreprise");
    assert.equal(b.start, 0.4);
    assert.equal(b.confidence, 1);
    // Confirmer un mot tel quel le retire aussi des passages à vérifier.
    const t3 = editWord(t2, "c", { text: "péretrophique" });
    assert.equal(doubtfulPassages(t3.words).length, 0);
  });
  it("le plan signale les passages à vérifier ; après correction, les sous-titres restent calés sur les mêmes instants", () => {
    const info: MediaInfo = { durationSec: 4, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
    const ws = [word("a", "Votre", 0.5, 0.95), word("b", "entrepuille", 0.9, 0.52), word("c", "grandit.", 1.3, 0.97)];
    const base = { source: { kind: "project" as const, path: "s.mp4" }, info, sfxLibrary: BUILTIN_SFX, silences: [] };
    const before = buildEditPlan({ ...base, settings: defaultSettings(), transcript: transcriptOf(ws) });
    assert.ok(before.warnings.some((w) => w.includes("passage(s) à vérifier") && w.includes("entrepuille")));
    const after = buildEditPlan({ ...base, settings: defaultSettings(), transcript: editWord(transcriptOf(ws), "b", { text: "entreprise" }) });
    assert.ok(!after.warnings.some((w) => w.includes("passage(s) à vérifier")));
    const times = (p: typeof before) => p.captions.pages.flatMap((x) => x.words.map((w) => [w.start, w.end]));
    assert.deepEqual(times(after), times(before));
    assert.ok(after.captions.pages.flatMap((x) => x.words).some((w) => w.text.toLowerCase() === "entreprise"));
  });
});

describe("A. phrases : ponctuation, pauses, majuscules seulement sans ponctuation", () => {
  it("texte non ponctué → coupe sur majuscule ; texte ponctué → non", () => {
    assert.equal(needsCapitalCuts([cw("Faites", 0), cw("de", 0.3), cw("vos", 0.6)]), true);
    const punct = [cw("Ton", 0), cw("client", 0.3), cw("sur", 0.6), cw("Facebook,", 0.9), cw("rien.", 1.2)];
    assert.equal(splitSentences(punct).length, 1);
  });
  it("un instant sur une frontière appartient à la phrase qui commence", () => {
    const s = splitSentences([cw("Ton", 0, 0.3), cw("client.", 0.3, 1.26), cw("Facebook", 1.26, 1.6), cw("rien.", 1.6, 3.44)]);
    assert.equal(sentenceEndAt(s, 1.26), 3.44);
  });
});

describe("A. sous-titres : expressions indissociables", () => {
  const s = { ...defaultSettings().captions, maxWordsPerPage: 2, uppercase: false };
  const words = (texts: string[]) => texts.map((t, i) => word(String(i), t, i * 0.3));
  const tl = buildTimeline([{ start: 0, end: 10 }], 30);
  const pagesOf = (texts: string[], extra = {}) => buildCaptionPages(words(texts), tl, { ...s, ...extra }).pages.map((p) => p.words.map((w) => w.text).join(" "));
  it("ne coupe pas « DR Studio » ni « 10 secondes » entre deux pages", () => {
    assert.ok(pagesOf(["avec", "DR", "Studio", "aujourd'hui"]).some((p) => p.includes("DR Studio")));
    assert.ok(pagesOf(["juste", "10", "secondes", "pour", "comprendre"]).some((p) => p.includes("10 secondes")));
  });
  it("une page ne se termine pas sur un petit mot (« de », « votre »)", () => {
    for (const p of pagesOf(["la", "valeur", "de", "votre", "marque", "reste"])) assert.ok(!/\b(de|votre)$/.test(p), p);
  });
  it("expression du projet (keepTogether) gardée sur une page", () => {
    assert.ok(pagesOf(["c'est", "une", "porte", "d'entrée", "vers", "vous"], { keepTogether: ["porte d'entrée"] }).some((p) => p.includes("porte d'entrée")));
  });
  it("en capitales, les mots ordinaires ne deviennent pas des sigles soudés", () => {
    const pages = pagesOf(["Montrez", "votre", "équipe", "Montrez", "vos", "produits"], { uppercase: true });
    assert.ok(pages.length >= 3, pages.join(" | "));
  });
  it("à l'intérieur d'une page, un mot soudé descend avec le suivant sur la ligne d'après", () => {
    const line = markGlue([cw("vraiment", 0), cw("DR", 0.3), cw("Studio", 0.6)], []);
    assert.deepEqual(splitLines(line, 12).map((l) => l.map((w) => w.text).join(" ")), ["vraiment", "DR Studio"]);
  });
});

describe("B. zooms : maintien jusqu'à la fin de la phrase, vitesse harmonisée", () => {
  const zs = { ...defaultSettings().zoom, onSentences: false, onKeywords: true, keywordZoom: "punchline" as const, intensity: 0.7 };
  // Phrase de 0,07 à 3,44 s découpée en 3 pages ; mot-clé « Facebook » à 1,26 s (cas VIDEO 16).
  const pages: CaptionPage[] = [
    { start: 0.07, end: 1.26, words: [cw("Ton", 0.07), cw("client", 0.4), cw("arrive", 0.8)] },
    { start: 1.26, end: 2.07, words: [cw("Facebook,", 1.26, 1.7, true), cw("mais", 1.75)] },
    { start: 2.1, end: 3.44, words: [cw("rien", 2.1), cw("en", 2.5), cw("secondes.", 3.0, 3.44)] },
    { start: 3.6, end: 4.5, words: [cw("Il", 3.6), cw("cherche.", 3.9, 4.5)] },
  ];
  it("le retour ne commence pas avant la fin de la phrase (avant le 23/10 : retour à 2,07 s, en pleine phrase)", () => {
    const [z] = buildZoomEvents(pages, 10, zs);
    const returnStart = z.start + z.duration + z.hold;
    assert.ok(returnStart >= 3.44 - 1e-6, `retour à ${returnStart}`);
  });
  it("une coupe dans la phrase termine le maintien (le changement de plan masque le retour)", () => {
    const [z] = buildZoomEvents(pages, 10, zs, [2.5]);
    assert.ok(Math.abs(z.start + z.duration + z.hold - 2.5) < 1e-6);
  });
  it("vitesse d'échelle ≤ 1,6 % par image à 30 i/s (avant : 2,1 %)", () => {
    const z = makeZoom("punchline", 0, 0.7, { x: 0.5, y: 0.4 }, "auto-mot-cle");
    let max = 0;
    for (let f = 1; f < 60; f++) max = Math.max(max, Math.abs(cameraAt(f / 30, [z], 1, { maxScale: 1.35 }).scale - cameraAt((f - 1) / 30, [z], 1, { maxScale: 1.35 }).scale));
    assert.ok(max <= 0.016, `max ${max}`);
    assert.ok(zoomEnd(z) > 1.2);
  });
});

describe("E. SFX reliés aux événements visibles", () => {
  const lib = BUILTIN_SFX;
  const s = { ...defaultSettings().sfx, minGapSec: 0.6 };
  const z = (t: number) => makeZoom("punchline", t, 0.7, { x: 0.5, y: 0.4 }, "auto-mot-cle");
  it(`un impact de zoom au plus toutes les ${IMPACT_ON_ZOOM_MIN_GAP_SEC} s (avant : le même impact sur chacun des 4 zooms)`, () => {
    const ev = buildSfxEvents([z(1), z(4), z(9.5), z(13)], [], [], lib, s, 20).events.filter((e) => e.category === "impact");
    assert.deepEqual(ev.map((e) => Math.round(e.time)), [1, 10]);
  });
  it("aucun son pour un zoom caché sous une scène plein écran ; la scène a son entrée et ses éléments", () => {
    const scene = { start: 3, duration: 5, fullScreen: true, itemTimes: [0.5, 1.5, 2.5] };
    const ev = buildSfxEvents([z(4)], [], [], lib, s, 20, [], [scene]).events;
    assert.ok(!ev.some((e) => e.trigger === "zoom"));
    // Entrée (transition), éléments (pops), puis retour à la facecam (whoosh discret, ajouté le 25/10).
    assert.deepEqual(ev.filter((e) => e.trigger === "scene").map((e) => [e.category, Math.round(e.time * 100) / 100]), [["transition", 2.95], ["pop", 3.5], ["pop", 4.5], ["pop", 5.5], ["whoosh", 7.95]]);
  });
  it("sons de scènes désactivables", () => {
    const ev = buildSfxEvents([], [], [], lib, { ...s, onScenes: false }, 20, [], [{ start: 3, duration: 5, fullScreen: true, itemTimes: [1] }]).events;
    assert.equal(ev.length, 0);
  });
});

describe("B/F. rythme des inserts et capacité des scènes", () => {
  const sc = (layout: string, start: number, duration: number, items: string[] = []) => ({ layout, start, duration, fullScreen: true, title: "", items }) as Parameters<typeof insertRhythmWarnings>[0][number];
  it("alerte au-delà d'un tiers de la durée et quand deux inserts s'enchaînent sans facecam", () => {
    const w = insertRhythmWarnings([sc("phrase", 15.92, 8.72), sc("etapes", 24.64, 6.36), sc("etapes", 43.52, 5.64)], 49.2);
    assert.ok(w.some((x) => x.includes("42 %")), w.join("\n"));
    assert.ok(w.some((x) => x.includes("0.0 s de facecam")));
  });
  it("pas d'alerte pour des inserts espacés et dosés", () => {
    assert.deepEqual(insertRhythmWarnings([sc("etapes", 5, 4), sc("titre", 20, 4)], 49), []);
  });
  it("éléments au-delà de la capacité signalés (mur : 6 cartes)", () => {
    assert.ok(insertRhythmWarnings([sc("murCartes", 0, 5, ["a", "b", "c", "d", "e", "f", "g"])], 60).some((x) => x.includes("6 affichés")));
  });
});

describe("F. mur de cartes : 1 à 6 cartes, 4 cartes inchangé", () => {
  it("4 cartes : colonnes et caméra identiques à VIDEO 16", () => {
    assert.deepEqual(wallLayout(4), { cols: 8, heroCols: [-1.5, -0.5, 0.5, 1.5], count: 4 });
    const tt = [0.6, 1.8, 3, 4.2];
    const c = wallCameraKeys(tt, 6, (i) => i * 10);
    assert.deepEqual(c.dist, [[0, -520], [0.7, -130], [2, 60], [3.2, 260], [4.3, 900], [6, 1050]]);
    assert.deepEqual(c.rx, [[0, -2], [1.8, 0], [3.2, 10], [4.2, 12], [6, 14]]);
    assert.deepEqual(c.lift, [[0, 0], [3, 0], [4.2, 120], [6, 160]]);
  });
  it("5 cartes centrées sur une grille impaire ; images clés croissantes pour 1 à 6 cartes", () => {
    assert.deepEqual(wallLayout(5).heroCols, [-2, -1, 0, 1, 2]);
    assert.equal(wallLayout(5).cols, 9);
    for (let n = 1; n <= MAX_WALL_CARDS; n++) {
      const tt = Array.from({ length: n }, (_, i) => 0.6 + i * 0.9);
      const c = wallCameraKeys(tt, 7, () => 0);
      for (const ks of [c.dist, c.ry, c.rx, c.lift]) for (let i = 1; i < ks.length; i++) assert.ok(ks[i][0] > ks[i - 1][0], `n=${n}`);
    }
  });
});

describe("D. émojis : bibliothèque contrôlée, sens, modération", () => {
  it("association par le sens (mot-clé) ; association du projet prioritaire ; hors bibliothèque refusé", () => {
    assert.equal(emojiForWord("Clients"), "🤝");
    assert.equal(emojiForWord("rentabilisons"), "💰");
    assert.equal(emojiForWord("bonjour"), null);
    assert.equal(emojiForWord("marque", { marque: "⭐" }), "⭐");
    assert.equal(isLibraryEmoji("🦄"), false);
    const s = sanitizeSettings({ ...defaultSettings(), captions: { ...defaultSettings().captions, emojis: { enabled: true, maxPerMinute: 3, minGapSec: 8, map: { a: "🦄", b: "🎯" } } } });
    assert.deepEqual(s.captions.emojis.map, { b: "🎯" });
  });
  it("seulement sur des mots mis en évidence, écart minimal, plafond par minute, jamais deux fois le même de suite", () => {
    const page = (t: number, text: string, emphasis: boolean): CaptionPage => ({ start: t, end: t + 1, words: [cw(text, t, t + 0.5, emphasis)] });
    const pages = [page(0, "clients", false), page(1, "clients", true), page(3, "argent", true), page(10, "produits", true), page(20, "produits", true), page(30, "équipe", true), page(40, "idée", true)];
    const r = assignEmojis(pages, { enabled: true, maxPerMinute: 3, minGapSec: 8, map: {} });
    const placed = r.pages.flatMap((p) => p.words.filter((w) => w.emoji).map((w) => [w.start, w.emoji]));
    assert.deepEqual(placed, [[1, "🤝"], [10, "🛍️"], [30, "👥"]]);
    assert.equal(pages[1].words[0].emoji, undefined, "pages d'origine intactes");
  });
});

describe("E. musique : absence signalée", () => {
  it("le plan avertit quand aucune musique de fond n'est prévue", () => {
    const info: MediaInfo = { durationSec: 3, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
    const p = buildEditPlan({ source: { kind: "project", path: "s.mp4" }, info, transcript: null, sfxLibrary: [], silences: [], settings: defaultSettings() });
    assert.ok(p.warnings.some((w) => w.startsWith("Aucune musique de fond")));
  });
});

describe("F. objet conducteur (prompt 8) et carte de fin", async () => {
  const { throughLineAt, revealTimes, OPEN_SEC } = await import("../../src/editor/through-line.ts");
  const tt = [0.43, 1.93, 2.89, 3.76, 4.6, 5.78]; // instants réels de VIDEO 24 (identité … histoire), relatifs à la scène
  it("une seule carte ouverte à la fois, chacune pleine sur son mot", () => {
    for (let t = 0; t < 6.5; t += 0.02) assert.ok(throughLineAt(t, tt, 6.5).open.filter((o) => o > 0.5).length <= 1, `t=${t}`);
    for (const [i, x] of tt.entries()) assert.equal(throughLineAt(x + OPEN_SEC / 2, tt, 6.5).active, i);
  });
  it("chaque élément refermé reste sur le rail jusqu'à la fin (lecture ≥ 1 s, même à 0,84 s d'écart)", () => {
    const end = throughLineAt(6.49, tt, 6.5);
    assert.deepEqual(end.chip.map((c) => Math.round(c)), [1, 1, 1, 1, 1, 0]);
    assert.equal(Math.round(end.open[5]), 1, "le dernier élément reste ouvert");
  });
  it("l'objet grandit depuis rien et la caméra pousse sans arrêt", () => {
    assert.equal(throughLineAt(0, tt, 6.5).objectIn, 0);
    assert.ok(throughLineAt(3, tt, 6.5).push > throughLineAt(2, tt, 6.5).push);
  });
  it("slogan : instants prononcés, sinon répartis", () => {
    assert.deepEqual(revealTimes(2, [0.1, 1.2], 3), [0.1, 1.2]);
    assert.equal(revealTimes(3, null, 4).length, 3);
  });
});
