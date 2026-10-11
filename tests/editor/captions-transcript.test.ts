import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildCaptionPages, splitLines } from "../../src/editor/captions.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import { editWord, parseSrt, parseWhisperJson, sanitizeWords } from "../../src/editor/transcript.ts";
import type { Word } from "../../src/editor/types.ts";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/whisper-words-12s.json", import.meta.url), "utf8"));

describe("parseWhisperJson (sortie réelle whisper.cpp)", () => {
  const t = parseWhisperJson(fixture);
  it("garde les mots français avec apostrophes et accents", () => {
    const texts = t.words.map((w) => w.text);
    assert.ok(texts.includes("j'accompagne"));
    assert.ok(texts.includes("réseaux"));
    assert.ok(texts.includes("qu'elle"));
  });
  it("ignore le jeton spécial de début", () => {
    assert.ok(!t.words.some((w) => w.text.startsWith("[")));
  });
  it("produit des timings croissants sans chevauchement", () => {
    for (let i = 1; i < t.words.length; i++) assert.ok(t.words[i].start >= t.words[i - 1].end - 1e-9);
  });
  it("signale que les timings au mot sont approximatifs", () => {
    assert.ok(t.warnings.some((w) => w.includes("approximatifs")));
    // Les timings viennent de Whisper ; seuls les mots recalés (durée quasi nulle) sont marqués estimés.
    const estimated = t.words.filter((w) => w.timing === "estimated");
    assert.ok(estimated.length <= 3, `${estimated.length} mots estimés`);
    assert.ok(t.words.every((w) => w.end - w.start >= 0.079 || t.words.indexOf(w) === t.words.length - 1 || w.timing === "whisper"));
  });
  it("découpe en phrases sur la ponctuation", () => {
    assert.ok(t.segments[0].text.endsWith("chose."));
  });
  it("refuse un JSON invalide avec un message clair", () => {
    assert.throws(() => parseWhisperJson({ foo: 1 }), /transcription/);
  });
});

describe("sanitizeWords", () => {
  it("allonge un mot de 10 ms sans empiéter sur le suivant", () => {
    const w = (id: string, start: number, end: number): Word => ({ id, text: id, start, end, confidence: null, timing: "whisper" });
    const out = sanitizeWords([w("mais", 2.27, 2.28), w("que", 2.28, 2.42)]);
    assert.equal(out[0].end, 2.28); // pas de place : on ne déborde pas
    const out2 = sanitizeWords([w("mais", 2.27, 2.28), w("que", 2.6, 2.7)]);
    assert.ok(out2[0].end - out2[0].start >= 0.08);
  });
  it("un mot de durée nulle collé au suivant devient visible (cas réel : « de » 25,28–25,28)", () => {
    const w = (id: string, start: number, end: number): Word => ({ id, text: id, start, end, confidence: null, timing: "whisper" });
    const out = sanitizeWords([w("stratégie", 24.8, 25.28), w("de", 25.28, 25.28), w("création", 25.28, 25.9)]);
    const de = out.find((x) => x.text === "de")!;
    assert.ok(de.end - de.start >= 0.079, `durée ${de.end - de.start}`);
    assert.equal(de.timing, "estimated");
    for (let i = 1; i < out.length; i++) assert.ok(out[i].start >= out[i - 1].end - 1e-9);
  });
  it("un mot ponctuel dans une partie conservée reste affiché après les coupes", () => {
    const tl = buildTimeline([{ start: 0, end: 10 }], 30);
    const r = buildCaptionPages([{ id: "x", text: "la", start: 5, end: 5, confidence: null, timing: "whisper" }], tl, defaultSettings().captions);
    assert.equal(r.droppedWords, 0);
  });
});

describe("parseSrt et édition manuelle", () => {
  const srt = "1\n00:00:01,000 --> 00:00:02,000\nBonjour à tous\n\n2\n00:00:03,500 --> 00:00:04,000\nC'est parti !\n";
  it("estime les mots dans chaque bloc", () => {
    const t = parseSrt(srt);
    assert.equal(t.words.length, 5);
    assert.ok(t.words.every((w) => w.timing === "estimated"));
    assert.equal(t.words[0].start, 1);
    assert.equal(t.words[2].end, 2);
  });
  it("corrige un mot mal reconnu", () => {
    const t = parseWhisperJson(fixture);
    const bad = t.words.find((w) => w.text === "Tendee")!;
    const fixed = editWord(t, bad.id, { text: "DOTENDI" });
    assert.ok(fixed.words.some((w) => w.text === "DOTENDI"));
    assert.equal(fixed.edited, true);
  });
  it("refuse une fin avant le début", () => {
    const t = parseSrt(srt);
    assert.throws(() => editWord(t, t.words[0].id, { start: 3, end: 2 }));
  });
});

describe("sous-titres après suppression des silences", () => {
  const s = defaultSettings().captions;
  const words: Word[] = [
    { id: "a", text: "Avant", start: 1, end: 1.5, confidence: null, timing: "whisper" },
    { id: "b", text: "coupé", start: 4.5, end: 5, confidence: null, timing: "whisper" },
    { id: "c", text: "après", start: 7, end: 7.5, confidence: null, timing: "whisper" },
  ];
  const tl = buildTimeline(
    [
      { start: 0, end: 4.2 },
      { start: 5.9, end: 10 },
    ],
    30,
  );
  const { pages, droppedWords } = buildCaptionPages(words, tl, { ...s, uppercase: false });
  it("décale les mots situés après la coupe", () => {
    const after = pages.flatMap((p) => p.words).find((w) => w.text === "après")!;
    assert.ok(Math.abs(after.start - (7 - 1.7)) < 1e-6);
  });
  it("supprime et compte les mots tombés dans une coupe", () => {
    assert.equal(droppedWords, 1);
    assert.ok(!pages.flatMap((p) => p.words).some((w) => w.text === "coupé"));
  });
  it("respecte le nombre maximal de mots par page", () => {
    const many: Word[] = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, text: `mot${i}`, start: i * 0.3, end: i * 0.3 + 0.25, confidence: null, timing: "whisper" }));
    const r = buildCaptionPages(many, buildTimeline([{ start: 0, end: 4 }], 30), { ...s, maxWordsPerPage: 3 });
    assert.ok(r.pages.every((p) => p.words.length <= 3));
  });
  it("mode mot par mot : une page par mot", () => {
    const r = buildCaptionPages(words, tl, { ...s, style: "motParMot" });
    assert.ok(r.pages.every((p) => p.words.length === 1));
  });
  it("un mot très long reste seul sur sa ligne", () => {
    const ws = ["anticonstitutionnellement", "et", "voilà"].map((text, i) => ({ text, start: i, end: i + 1, emphasis: false, estimated: false }));
    assert.deepEqual(splitLines(ws, 12).map((l) => l.length), [1, 2]);
  });
});
