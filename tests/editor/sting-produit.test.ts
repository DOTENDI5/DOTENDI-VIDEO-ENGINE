import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  FLASH_MAX, PAGE_SCROLL, STING_DEFAULT_TEXTS, STING_FRAMES, STING_PALETTE, STING_SHOTS, easeOut, expoOut, kf, lockupScale, pageOffset,
  pageBlur, phrasePosition, shotAt, typedChars, wrapWithPhrase,
} from "../../src/motion/presets/sting-produit.ts";

test("sting : les plans couvrent f0–f359 sans trou ni chevauchement, coupes sèches exactes", () => {
  const seen = new Set<number>();
  for (const [a, b] of Object.values(STING_SHOTS)) for (let f = a; f <= b; f++) {
    assert.ok(!seen.has(f), `image ${f} dans deux plans`);
    seen.add(f);
  }
  assert.equal(seen.size, STING_FRAMES);
  assert.deepEqual([72, 101, 159].map((f) => shotAt(f)), [{ shot: "icone", local: 0 }, { shot: "prompt", local: 0 }, { shot: "reponse", local: 0 }]);
  assert.equal(shotAt(71).shot, "entete");
  assert.equal(shotAt(359.5).shot, "fin");
});

test("sting : kf est continu (demi-images) et constant hors des clés", () => {
  const keys = [[0, 932], [2, 776], [5, 683], [10, 608], [24, 546], [37, 536]] as const;
  assert.equal(kf(-3, keys), 932);
  assert.equal(kf(50, keys), 536);
  for (const [f, v] of keys) assert.ok(Math.abs(kf(f - 1e-6, keys, easeOut) - v) < 0.01 && Math.abs(kf(f + 1e-6, keys, easeOut) - v) < 0.01, `discontinuité à ${f}`);
  assert.ok(Math.abs(expoOut(0.999) - 1) < 0.01);
});

test("sting : le prompt s'écrit de f20 à f49, en avançant sans jamais reculer", () => {
  const len = STING_DEFAULT_TEXTS.prompt.length;
  let prev = 0;
  for (let f = 0; f <= 57; f++) {
    const n = typedChars(f, len);
    assert.ok(n >= prev, `recul à ${f}`);
    prev = n;
  }
  assert.equal(typedChars(19, len), 0);
  assert.ok(typedChars(22, len) > 0);
  assert.equal(typedChars(49, len), len);
  // Rythme humain : au moins une image sans nouveau caractère pendant la frappe.
  const steps = Array.from({ length: 29 }, (_, i) => typedChars(21 + i, len) - typedChars(20 + i, len));
  assert.ok(steps.includes(0));
});

test("sting : la page réponse arrive 420 px trop bas et se pose à 0 à l'image 21", () => {
  assert.equal(pageOffset(0), 420);
  assert.equal(pageOffset(21), 0);
  assert.equal(pageOffset(27), -6);
  for (let i = 1; i < PAGE_SCROLL.length - 1; i++) assert.ok(PAGE_SCROLL[i][1] < PAGE_SCROLL[i - 1][1]);
});

test("sting : la phrase clé n'est jamais coupée et sa position est connue", () => {
  const t = STING_DEFAULT_TEXTS;
  const lines = wrapWithPhrase(t.corps, t.phraseCle, 33);
  assert.equal(lines.map((l) => l.join("")).join(" "), t.corps);
  assert.ok(lines.every((l) => l.join("").length <= 33 || l.length <= 2));
  assert.ok(lines.every((l) => /^[^,.;:]/.test(l[0])), "ponctuation en début de ligne");
  const pos = phrasePosition(lines, t.phraseCle);
  assert.ok(pos);
  assert.equal(lines[pos.line].join("").slice(pos.charsBefore, pos.charsBefore + t.phraseCle.length), t.phraseCle);
  assert.equal(phrasePosition(wrapWithPhrase("sans phrase", "absente", 33), "absente"), null);
});

test("sting : un nom de produit long réduit la ligne d'en-tête au lieu de déborder", () => {
  assert.equal(lockupScale("DR", "Motion"), 1);
  assert.ok(lockupScale("Une marque au nom très long", "Motion") < 0.6);
});

test("sting : palette sans violet, magenta ni orange ; aucun hasard ni marque tierce dans le code", () => {
  const hue = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max - min < 0.08) return null; // gris
    const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
    return (h * 60 + 360) % 360;
  };
  const colors = Object.values(STING_PALETTE).flat();
  for (const c of colors) {
    const h = hue(c);
    if (h === null) continue;
    assert.ok(!(h > 255 && h < 345), `${c} violet/magenta`);
    assert.ok(!(h > 15 && h < 40), `${c} orange`);
  }
  const src = readFileSync(new URL("../../src/remotion/MotionSting/StingProduit.tsx", import.meta.url), "utf8") + readFileSync(new URL("../../src/motion/presets/sting-produit.ts", import.meta.url), "utf8");
  assert.ok(!src.includes("Math.random("));
  assert.doesNotMatch(src, /whop|frame by frame|taxtello|claude/i);
});

test("sting : la coupe f158 → f159 ne produit pas d'image vide (voile plafonné, flou du raccord modéré)", () => {
  assert.ok(FLASH_MAX.sortie <= 0.5 && FLASH_MAX.entree <= 0.5, "voile trop opaque autour de la coupe");
  assert.ok(pageBlur(0) <= 12, "page trop floue à la coupe : texte illisible");
  assert.equal(pageBlur(8), 0);
});
