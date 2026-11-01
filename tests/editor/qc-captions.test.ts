import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildCaptionPages } from "../../src/editor/captions.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { checkCaptionPages } from "../../src/editor/qc-captions.ts";
import { buildTimeline } from "../../src/editor/timeline.ts";
import { parseWhisperJson } from "../../src/editor/transcript.ts";
import type { CaptionPage, CaptionWord } from "../../src/editor/types.ts";

const w = (text: string, start: number, end: number): CaptionWord => ({ text, start, end, emphasis: false, estimated: false });
const opts = { maxCharsPerLine: 16, maxPageDurationSec: 2.2 };

describe("contrôle qualité des sous-titres", () => {
  it("accepte une page de deux lignes lisible", () => {
    const pages: CaptionPage[] = [{ start: 0, end: 1.8, words: [w("JE", 0, 0.3), w("T'AIDE", 0.3, 0.8), w("À", 0.8, 1), w("MONTER", 1, 1.8)] }];
    assert.deepEqual(checkCaptionPages(pages, opts), []);
  });
  it("refuse une page de trois lignes (règle : deux lignes maximum)", () => {
    const words = ["PREMIERMOTLONG", "DEUXIEMEMOTLONG", "TROISIEMEMOTLONG"].map((t, i) => w(t, i, i + 0.9));
    const issues = checkCaptionPages([{ start: 0, end: 3, words }], { ...opts, maxPageDurationSec: 3 });
    assert.ok(issues.some((i) => i.level === "erreur" && i.message.includes("3 lignes")), JSON.stringify(issues));
  });
  it("refuse des pages qui se chevauchent et une durée nulle", () => {
    const pages: CaptionPage[] = [
      { start: 0, end: 1.5, words: [w("UN", 0, 1.5)] },
      { start: 1, end: 2, words: [w("DEUX", 1, 2)] },
      { start: 3, end: 3, words: [w("ZERO", 3, 3)] },
    ];
    const issues = checkCaptionPages(pages, opts);
    assert.ok(issues.some((i) => i.message.includes("chevauche")));
    assert.ok(issues.some((i) => i.message.includes("durée nulle")));
  });
  it("avertit d'une lecture trop rapide et d'une page trop longue", () => {
    const fast: CaptionPage[] = [{ start: 0, end: 0.5, words: [w("BEAUCOUP", 0, 0.2), w("DE", 0.2, 0.3), w("TEXTE", 0.3, 0.5)] }];
    assert.ok(checkCaptionPages(fast, opts).some((i) => i.level === "avertissement" && i.message.includes("lecture rapide")));
    const slow: CaptionPage[] = [{ start: 0, end: 5, words: [w("LONG", 0, 5)] }];
    assert.ok(checkCaptionPages(slow, opts).some((i) => i.message.includes("affichée 5.00 s")));
  });
});

describe("contrôle qualité sur la transcription réelle (12 s, réglages par défaut)", () => {
  it("le générateur de pages ne produit aucune erreur de sous-titres", () => {
    const fixture = JSON.parse(readFileSync(new URL("../fixtures/whisper-words-12s.json", import.meta.url), "utf8"));
    const words = parseWhisperJson(fixture).words;
    const s = defaultSettings().captions;
    const tl = buildTimeline([{ start: 0, end: 12 }], 30);
    const { pages } = buildCaptionPages(words, tl, s);
    assert.ok(pages.length > 0);
    const errors = checkCaptionPages(pages, { maxCharsPerLine: s.maxCharsPerLine, maxPageDurationSec: s.maxPageDurationSec }).filter((i) => i.level === "erreur");
    assert.deepEqual(errors, []);
  });
});
