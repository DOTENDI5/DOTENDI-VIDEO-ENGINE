import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { defaultSettings, DOTENDI_THEME } from "../../src/editor/presets.ts";
import { applyTypoPreset, BRAND, mix, textLayers, TYPO_PRESETS } from "../../src/editor/typography.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";
import { parseFont } from "../../src/library/font-parse.ts";

const isPink = (c: string) => /^#ff2d95$/i.test(c);

describe("typographie", () => {
  it("palette par défaut : marine, jaune, blanc, gris — aucun rose imposé", () => {
    const s = defaultSettings();
    assert.ok(!isPink(DOTENDI_THEME.colors.accent));
    assert.ok(!isPink(s.captions.highlightColor) && !isPink(s.captions.keywordColor));
    assert.equal(DOTENDI_THEME.colors.background, BRAND.navy);
    assert.equal(DOTENDI_THEME.colors.accent, BRAND.yellow);
  });
  it("seuls les presets « Gloss » activent reflet et lueur ; le défaut est plat", () => {
    assert.equal(defaultSettings().captions.gloss, 0);
    for (const [id, p] of Object.entries(TYPO_PRESETS)) {
      if (id.endsWith("Gloss")) assert.ok(p.patch.gloss > 0, id);
      else assert.ok(p.patch.gloss === 0 && p.patch.glow === 0, id);
    }
    assert.ok(TYPO_PRESETS.futuristicGloss.patch.gloss < TYPO_PRESETS.glamGloss.patch.gloss, "Futuristic reste plus subtil que Glam");
  });
  it("appliquer un preset garde les autres réglages (style, position, mots-clés)", () => {
    const c = { ...defaultSettings().captions, style: "motsCles" as const, positionY: 0.7, keywords: ["test"] };
    const r = applyTypoPreset(c, "cinematic");
    assert.equal(r.fontFamily, "Georgia");
    assert.equal(r.typoPreset, "cinematic");
    assert.equal(r.style, "motsCles");
    assert.equal(r.positionY, 0.7);
    assert.deepEqual(r.keywords, ["test"]);
  });
  it("reflet nul → un seul calque ; reflet → calque contour + remplissage en dégradé", () => {
    const flat = textLayers({ strokePx: 4, strokeColor: BRAND.navy, shadowStrength: 0.5, glow: 0, glowColor: BRAND.yellow, gloss: 0 }, "#ffffff", 1);
    assert.equal(flat.under, null);
    assert.equal(flat.fill.color, "#ffffff");
    const gloss = textLayers({ strokePx: 3, strokeColor: BRAND.navy, shadowStrength: 0.5, glow: 0.2, glowColor: BRAND.yellow, gloss: 0.35 }, "#ffffff", 1);
    assert.ok(gloss.under && String(gloss.under.WebkitTextStroke).includes("6px"));
    assert.ok(String(gloss.fill.backgroundImage).startsWith("linear-gradient"));
    assert.ok(String(gloss.under.textShadow).includes("0 0 "), "lueur présente");
  });
  it("sur un bandeau, pas de contour (lisibilité)", () => {
    const l = textLayers({ strokePx: 6, strokeColor: BRAND.navy, shadowStrength: 0, glow: 0, glowColor: BRAND.yellow, gloss: 0 }, "#ffffff", 1, true);
    assert.equal(l.fill.WebkitTextStroke, "0");
  });
  it("mélange de couleurs borné et sûr", () => {
    assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
    assert.equal(mix("#000000", "#ffffff", 2), "#ffffff");
    assert.equal(mix("rgba(0,0,0,1)", "#ffffff", 0.5), "rgba(0,0,0,1)");
  });
  it("validation : police de mots-clés et intensités bornées", () => {
    const s = sanitizeSettings({ captions: { emphasisFontFamily: "Georgia", glow: 5, gloss: -1, strokeColor: "javascript:1" } });
    assert.equal(s.captions.emphasisFontFamily, "Georgia");
    assert.equal(s.captions.glow, 1);
    assert.equal(s.captions.gloss, 0);
    assert.equal(s.captions.strokeColor, defaultSettings().captions.strokeColor);
    assert.equal(sanitizeSettings({ captions: { emphasisFontFamily: "<script>" } }).captions.emphasisFontFamily, "");
  });
  it("chaque police des presets existe sur ce PC et contient les accents français", { skip: process.platform !== "win32" }, () => {
    const files: Record<string, string> = { "Segoe UI": "segoeui.ttf", "Arial Black": "ariblk.ttf", Georgia: "georgia.ttf" };
    const families = new Set(Object.values(TYPO_PRESETS).flatMap((p) => [p.patch.fontFamily, p.patch.emphasisFontFamily]).filter(Boolean));
    for (const fam of families) {
      const file = `C:/Windows/Fonts/${files[fam]}`;
      assert.ok(files[fam] && existsSync(file), `police ${fam} absente`);
      assert.deepEqual(parseFont(new Uint8Array(readFileSync(file))).missingFrenchChars, [], fam);
    }
  });
});

// Ancien thème par défaut rose (v1.0) hérité sans choix de l'utilisateur → charte bleu nuit et jaune.
import { DOTENDI_PINK_THEME, defaultSettings as defaults } from "../../src/editor/presets.ts";
import { sanitizeSettings as sanitize } from "../../src/editor/validate.ts";
describe("migration de l'ancien thème rose par défaut", () => {
  const legacy = () => {
    const s = defaults();
    s.theme = { ...s.theme, id: "dotendi", colors: { ...s.theme.colors, accent: "#FF2D95", accent2: "#7A5CFF", background: "#0B1F5C" } };
    s.captions.highlightColor = "#FF2D95";
    return s;
  };
  it("un projet v1.0 (thème « dotendi » rose) repasse en bleu nuit et jaune", () => {
    const s = sanitize(legacy());
    assert.deepEqual(s.theme.colors, DOTENDI_THEME.colors);
    assert.equal(s.captions.highlightColor, DOTENDI_THEME.colors.accent);
  });
  it("le thème rose CHOISI explicitement (dotendi-rose) est conservé", () => {
    const s = defaults();
    s.theme = { ...DOTENDI_PINK_THEME };
    s.captions.highlightColor = "#FF2D95";
    const out = sanitize(s);
    assert.equal(out.theme.colors.accent, "#FF2D95");
    assert.equal(out.captions.highlightColor, "#FF2D95");
  });
  it("un rose choisi à la main sur le thème par défaut n'est pas touché s'il ne correspond pas à l'ancienne signature", () => {
    const s = defaults();
    s.captions.highlightColor = "#FF2D95";
    assert.equal(sanitize(s).captions.highlightColor, "#FF2D95");
  });
});
