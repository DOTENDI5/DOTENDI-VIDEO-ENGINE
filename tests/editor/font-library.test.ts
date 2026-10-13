import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type FontFileLike, buildFontLibrary, nearestWeight } from "../../src/editor/font-library.ts";

const file = (family: string, weight: number, o: Partial<FontFileLike> = {}): FontFileLike => ({
  id: `${family}-${weight}${o.italic ? "i" : ""}`,
  path: `assets/fonts/${family}-${weight}.ttf`,
  origin: "bibliotheque",
  ok: true,
  family,
  weight,
  italic: false,
  license: { status: "documentee", name: "SIL Open Font License 1.1" },
  missingFrenchChars: [],
  ...o,
});

describe("bibliothèque typographique", () => {
  const lib = buildFontLibrary([
    file("Archivo", 700),
    file("Archivo", 400),
    file("Archivo", 400, { italic: true }),
    file("Caveat", 400),
    file("Arial", 400, { origin: "systeme", path: "C:/Windows/Fonts/arial.ttf", license: { status: "inconnue", name: null } }),
    file("Cassée", 400, { ok: false }),
    file("Sans accents", 400, { missingFrenchChars: ["é", "è"] }),
  ]);
  const by = (f: string) => lib.find((x) => x.family === f)!;

  it("regroupe par famille, graisses réelles triées, italique détecté ; ignore les fichiers illisibles", () => {
    assert.deepEqual(by("Archivo").weights, [400, 700]);
    assert.equal(by("Archivo").italic, true);
    assert.equal(lib.some((x) => x.family === "Cassée"), false);
  });
  it("fichier de chargement de l'aperçu : graisse la plus proche de 400, non italique", () => {
    assert.equal(by("Archivo").previewFile?.weight, 400);
    assert.equal(by("Archivo").previewFile?.italic, false);
  });
  it("licence : celle du catalogue ; police Windows : utilisable ici, non redistribuable, pas inventée", () => {
    assert.equal(by("Archivo").license, "SIL Open Font License 1.1");
    assert.equal(by("Arial").source, "systeme");
    assert.match(by("Arial").license, /Windows/);
  });
  it("usages : police manuscrite réservée aux titres courts, jamais conseillée pour les sous-titres", () => {
    assert.deepEqual(by("Caveat").uses, ["titres"]);
    assert.ok(by("Archivo").uses.includes("sous-titres"));
  });
  it("caractères français manquants signalés et usage sous-titres retiré", () => {
    assert.match(by("Sans accents").warnings.join(" "), /é, è/);
    assert.ok(!by("Sans accents").uses.includes("sous-titres"));
  });
  it("réglages conseillés bornés et cohérents", () => {
    for (const f of lib) {
      assert.ok(f.recommended.lineHeight >= 1 && f.recommended.lineHeight <= 1.4, f.family);
      assert.ok(f.recommended.sizePx >= 48 && f.recommended.sizePx <= 110, f.family);
    }
  });
  it("graisse la plus proche disponible (pas de faux gras synthétisé)", () => {
    assert.equal(nearestWeight([400, 700], 800), 700);
    assert.equal(nearestWeight([400, 700], 500), 400);
    assert.equal(nearestWeight([], 600), 600);
  });
});

describe("polices choisies dans la bibliothèque : appliquées au rendu", async () => {
  const { sanitizeSettings } = await import("../../src/editor/validate.ts");
  const { defaultSettings } = await import("../../src/editor/presets.ts");
  const { sceneStyle } = await import("../../src/editor/scenes.ts");
  const { buildEditPlan } = await import("../../src/editor/plan.ts");
  it("interligne des sous-titres : 1,15 par défaut, borné entre 0,9 et 1,8", () => {
    assert.equal(defaultSettings().captions.lineHeight, 1.15);
    assert.equal(sanitizeSettings({ captions: { lineHeight: 5 } }).captions.lineHeight, 1.8);
    assert.equal(sanitizeSettings({ captions: { lineHeight: "x" } }).captions.lineHeight, 1.15);
  });
  it("polices des scènes : remplacent celles du style, pour toutes les scènes ; null = police du style", () => {
    assert.equal(sceneStyle({ preset: "premiumSombre", palette: null, titleFont: "Anton", bodyFont: null }, { preset: null, palette: null }).titleFont, "Anton");
    assert.equal(sceneStyle({ preset: "premiumSombre", palette: null, titleFont: null, bodyFont: null }, { preset: null, palette: null }).titleFont, "Cinzel");
    assert.equal(sanitizeSettings({ graphics: { titleFont: "  " } }).graphics.titleFont, null);
  });
  it("la police choisie pour les scènes est chargée pour l'export (mêmes fichiers que l'aperçu)", () => {
    const s = defaultSettings();
    s.graphics = { ...s.graphics, enabled: true, titleFont: "Anton", scenes: [{ id: "a", proposalId: null, layout: "titre", preset: null, title: "T", subtitle: "", items: [], media: null, fromWordId: "w0", toWordId: "w0", keepFace: false, palette: null, enter: "fondu", exit: "fondu" }] };
    const plan = buildEditPlan({
      settings: s,
      source: { kind: "project", path: "s.mp4" },
      info: { durationSec: 5, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 },
      silences: [],
      transcript: { version: 1, language: "fr", source: "manual", model: null, words: [{ id: "w0", text: "T", start: 1, end: 1.4, confidence: 1, timing: "whisper" }], segments: [], edited: false, warnings: [], createdAt: "" },
      sfxLibrary: [],
      assetFonts: [{ family: "Anton", weight: 400, style: "normal", path: "assets/fonts/anton.ttf", measured: true }],
    });
    assert.equal(plan.scenes[0].style.titleFont, "Anton");
    assert.ok(plan.fontFaces.some((f) => f.family === "Anton"));
  });
});
