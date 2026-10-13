import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type FontAssetLike, assetFontsFromCatalog, familyFromFileName, fontChoicesWithAssets, usedAssetFonts, weightFromName } from "../../src/editor/asset-fonts.ts";

const entry = (p: Partial<FontAssetLike> & { path: string }): FontAssetLike => ({ type: "font", origin: "bibliotheque", ok: true, family: null, subfamily: null, weight: null, ...p });

describe("polices des assets", () => {
  it("lit la famille et la graisse mesurées dans le fichier", () => {
    const fonts = assetFontsFromCatalog([entry({ path: "assets/fonts/Montserrat-Bold.ttf", family: "Montserrat", subfamily: "Bold", weight: 700 })]);
    assert.deepEqual(fonts, [{ family: "Montserrat", weight: 700, style: "normal", path: "assets/fonts/Montserrat-Bold.ttf", measured: true }]);
  });
  it("WOFF/WOFF2 : famille et graisse déduites du nom de fichier (non mesurées)", () => {
    const [f] = assetFontsFromCatalog([entry({ path: "assets/fonts/Bebas_Neue-BlackItalic.woff2" })]);
    assert.deepEqual(f, { family: "Bebas Neue", weight: 900, style: "italic", path: "assets/fonts/Bebas_Neue-BlackItalic.woff2", measured: false });
  });
  it("ignore les polices système, les fichiers invalides et les autres types", () => {
    const fonts = assetFontsFromCatalog([
      entry({ path: "C:/Windows/Fonts/arial.ttf", origin: "systeme", family: "Arial", weight: 400 }),
      entry({ path: "assets/fonts/casse.ttf", ok: false }),
      { ...entry({ path: "assets/music/a.mp3" }), type: "music" },
    ]);
    assert.deepEqual(fonts, []);
  });
  it("pas de double enregistrement : même famille, graisse et style → une seule fois", () => {
    const fonts = assetFontsFromCatalog([
      entry({ path: "assets/fonts/Inter-Bold.ttf", family: "Inter", weight: 700 }),
      entry({ path: "assets/fonts/copie/Inter-Bold.otf", family: "Inter", weight: 700 }),
      entry({ path: "assets/fonts/Inter-Regular.ttf", family: "Inter", weight: 400 }),
    ]);
    assert.deepEqual(fonts.map((f) => `${f.family}/${f.weight}`), ["Inter/400", "Inter/700"]);
  });
  it("graisse d'après le nom de variante", () => {
    assert.equal(weightFromName("Thin"), 100);
    assert.equal(weightFromName("ExtraBold"), 800);
    assert.equal(weightFromName("Semi Bold"), 600);
    assert.equal(weightFromName("Regular"), 400);
    assert.equal(weightFromName(""), 400);
  });
  it("famille d'après le nom de fichier", () => {
    assert.equal(familyFromFileName("Poppins-SemiBold.ttf"), "Poppins");
    assert.equal(familyFromFileName("open_sans.woff"), "open sans");
  });
  it("liste du sélecteur : polices système puis polices des assets, sans doublon de famille", () => {
    const options = fontChoicesWithAssets(
      [{ id: "Arial Black", label: "Arial Black" }],
      [
        { family: "Inter", weight: 400, style: "normal", path: "a", measured: true },
        { family: "Inter", weight: 700, style: "normal", path: "b", measured: true },
        { family: "Arial Black", weight: 900, style: "normal", path: "c", measured: true },
      ],
    );
    assert.deepEqual(options, [
      { id: "Arial Black", label: "Arial Black" },
      { id: "Inter", label: "Inter (assets : 400, 700)" },
    ]);
  });
  it("le rendu ne charge que les polices réellement utilisées", () => {
    const all = [
      { family: "Inter", weight: 700, style: "normal" as const, path: "a", measured: true },
      { family: "Bebas Neue", weight: 400, style: "normal" as const, path: "b", measured: false },
    ];
    assert.deepEqual(usedAssetFonts(all, ["Bebas Neue", "", "Arial"]).map((f) => f.family), ["Bebas Neue"]);
  });
});
