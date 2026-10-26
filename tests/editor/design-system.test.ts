import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { contrastRatio } from "../../src/editor/color.ts";
import { denoiseNeed } from "../../src/editor/denoise.ts";
import {
  CAPTION_PALETTES,
  GRADIENTS,
  GRAPHIC_PALETTES,
  THEMATIC_PALETTES,
  GRID_IDS,
  REQUESTED_FONTS,
  applyCaptionPalette,
  captionColorProblems,
  designRegistry,
  pickGrid,
  safeAreaFor,
  textOnGradient,
} from "../../src/editor/design-system.ts";
import { gradingNeeds } from "../../src/editor/grading-plan.ts";
import { buildEditPlan } from "../../src/editor/plan.ts";
import { defaultSettings } from "../../src/editor/presets.ts";
import { SCENE_PALETTES } from "../../src/editor/scenes.ts";
import type { GraphicScene, MediaInfo, Transcript, Word } from "../../src/editor/types.ts";
import { sanitizeSettings } from "../../src/editor/validate.ts";

const c = (a: string, b: string) => contrastRatio(a, b)!;

describe("système de design : codes fournis", () => {
  it("palettes de sous-titres : 14, codes HEX exactement ceux fournis", () => {
    assert.equal(CAPTION_PALETTES.length, 14);
    const codes = CAPTION_PALETTES.flatMap((p) => p.colors.map((x) => x.hex));
    assert.deepEqual(codes, [
      "#FFF3E6", "#381932", "#FDD20E", "#C72D1B", "#F7F7FF", "#27187E", "#222222", "#89E900", "#FCF6F5", "#990011", "#FFD662", "#422057", "#F0EDE5", "#004643", "#FFD662", "#00539C",
      "#FF4500", "#FFDAB9", "#0000FF", "#00FFFF", "#FFFFFF", "#FFE4E1", "#B0E0E6", "#663399", "#C0C0C0", "#800000", "#000000", "#DCDCDC",
    ]);
  });
  it("palettes graphiques : 8 × 3 couleurs, codes fournis conservés (y compris l'incohérence de la 06)", () => {
    assert.equal(GRAPHIC_PALETTES.length, 8);
    assert.ok(GRAPHIC_PALETTES.every((p) => p.colors.length === 3));
    const p6 = GRAPHIC_PALETTES[5];
    assert.equal(p6.colors[0].name, "Flamboyant Red");
    assert.equal(p6.colors[0].hex, "#36D2FF");
    assert.ok(p6.notes.some((n) => n.includes("Incohérence") && n.includes("#36D2FF")));
  });
  it("dégradés : 9, arrêts exactement ceux fournis", () => {
    assert.deepEqual(GRADIENTS.map((g) => g.stops), [
      ["#AA4B6B", "#3B8D99"], ["#FF0099", "#493240"], ["#8A2387", "#E94057", "#F27121"], ["#1F4037", "#493240"], ["#C6FFDD", "#FBD786", "#F7797D"],
      ["#B993D6", "#8CA6DB"], ["#F9F586", "#A1FFCE"], ["#FF6A00", "#FFD500"], ["#B24592", "#F15F79"],
    ]);
  });
});

describe("système de design : rôles choisis par le contraste", () => {
  for (const p of CAPTION_PALETTES) {
    it(`sous-titres « ${p.name} » : texte ≥ 4,5:1 et mot important ≥ 3:1 sur le contour, mot important distinct`, () => {
      assert.ok(c(p.roles.text, p.roles.stroke) >= 4.5, `texte ${c(p.roles.text, p.roles.stroke)}`);
      assert.ok(c(p.roles.keyword, p.roles.stroke) >= 3, `mot ${c(p.roles.keyword, p.roles.stroke)}`);
      assert.ok(c(p.roles.text, p.roles.box) >= 4.5);
      assert.notEqual(p.roles.keyword.toUpperCase(), p.roles.text.toUpperCase());
      // Une couleur absente de la palette fournie est toujours signalée comme dérivée.
      const given = new Set(p.colors.map((x) => x.hex.toUpperCase()));
      for (const role of Object.keys(p.roles) as (keyof typeof p.roles)[]) if (!given.has(p.roles[role].toUpperCase())) assert.ok(p.derived.includes(role), `${role} non signalé`);
    });
  }
  it("la première couleur n'est pas prise d'office comme fond : Golden Yellow sert d'accent", () => {
    const p = CAPTION_PALETTES.find((x) => x.id === "golden-red")!;
    assert.equal(p.roles.keyword, "#FDD20E");
    assert.equal(p.roles.stroke, "#C72D1B");
  });
  it("Orange Red sur Peach Puff (2,6:1) : contour neutre ajouté et signalé", () => {
    const p = CAPTION_PALETTES.find((x) => x.id === "orangered-peach")!;
    assert.ok(p.derived.includes("stroke"));
    assert.ok(p.notes.some((n) => n.includes("contour neutre")));
  });
  for (const p of GRAPHIC_PALETTES) {
    it(`graphique « ${p.name} » : texte ≥ 4,5:1 et accent ≥ 3:1 sur le fond`, () => {
      assert.ok(c(p.palette.text, p.palette.background) >= 4.5);
      assert.ok(c(p.palette.accent, p.palette.background) >= 3);
    });
  }
  it("texte sur dégradé : la couleur dont le pire contraste est le meilleur", () => {
    assert.equal(textOnGradient(GRADIENTS.find((g) => g.id === "lime-crush")!).color, "#111111");
    assert.equal(textOnGradient(GRADIENTS.find((g) => g.id === "mint-eclipse")!).color, "#FFFFFF");
    assert.ok(textOnGradient(GRADIENTS.find((g) => g.id === "neon-pulse")!).minContrast < 4.5);
  });
  it("palettes graphiques proposées dans l'onglet Scènes", () => {
    for (const p of GRAPHIC_PALETTES) assert.ok(SCENE_PALETTES.some((s) => s.id === p.id));
  });
});

describe("système de design : grilles et zones de sécurité", () => {
  const base = { layout: "titre", items: 0, hasTitle: true, hasMedia: false, durationSec: 3, landscape: false, preset: null, enter: "fondu" };
  it("grille selon le contenu, le nombre d'éléments, la durée et le format", () => {
    assert.equal(pickGrid(base), "hierarchique");
    assert.equal(pickGrid({ ...base, layout: "phrase" }), "baseline");
    assert.equal(pickGrid({ ...base, layout: "motCle", enter: "revelation" }), "axial");
    assert.equal(pickGrid({ ...base, layout: "etapes", items: 2 }), "modulaire");
    assert.equal(pickGrid({ ...base, layout: "etapes", items: 4 }), "radial");
    assert.equal(pickGrid({ ...base, layout: "etapes", items: 4, durationSec: 2 }), "modulaire");
    assert.equal(pickGrid({ ...base, layout: "etapes", items: 4, preset: "chronologie" }), "baseline");
    assert.equal(pickGrid({ ...base, layout: "carte", hasMedia: true, landscape: true }), "colonnes");
    assert.equal(pickGrid({ ...base, layout: "carte", hasMedia: true }), "hierarchique");
    // Trop court pour être lu en détail : hiérarchique.
    assert.equal(pickGrid({ ...base, layout: "etapes", items: 4, durationSec: 1.2 }), "hierarchique");
    assert.equal(GRID_IDS.length, 6);
  });
  it("zones de sécurité : 9:16 réserve le bas (légende) et la droite (boutons)", () => {
    const v = safeAreaFor(1080, 1920);
    assert.equal(v.kind, "vertical");
    assert.ok(v.bottom > v.top && v.right > v.left);
    assert.equal(safeAreaFor(1920, 1080).kind, "horizontal");
    assert.equal(safeAreaFor(1080, 1080).kind, "carre");
  });
});

describe("système de design : application, réinitialisation, validation", () => {
  it("appliquer une palette copie ses couleurs ; la palette du registre reste intacte ; réinitialiser la réapplique", () => {
    const before = JSON.stringify(CAPTION_PALETTES);
    const applied = applyCaptionPalette(defaultSettings().captions, "night-kiwi");
    assert.equal(applied.keywordColor, "#89E900");
    assert.equal(applied.paletteId, "night-kiwi");
    const custom = { ...applied, keywordColor: "#123456" };
    assert.equal(JSON.stringify(CAPTION_PALETTES), before);
    assert.equal(applyCaptionPalette(custom, custom.paletteId).keywordColor, "#89E900");
  });
  it("les 14 palettes appliquées ne déclenchent aucun avertissement de lisibilité", () => {
    for (const p of CAPTION_PALETTES) assert.deepEqual(captionColorProblems(applyCaptionPalette(defaultSettings().captions, p.id)), [], p.id);
    assert.deepEqual(captionColorProblems(defaultSettings().captions), []);
  });
  it("couleurs choisies à la main illisibles : signalées", () => {
    const bad = { ...defaultSettings().captions, textColor: "#FFFFFF", strokeColor: "#EEEEEE", keywordColor: "#F0F0F0", fontSizePx: 30 };
    const pb = captionColorProblems(bad);
    assert.ok(pb.some((x) => x.includes("texte peu lisible")));
    assert.ok(pb.some((x) => x.includes("mot important")));
    assert.ok(pb.some((x) => x.includes("trop petite")));
  });
  it("validation : identifiants inconnus ramenés aux valeurs sûres", () => {
    const s = sanitizeSettings({ captions: { paletteId: "inconnue" }, graphics: { gradient: "rose-fluo", scenes: [{ id: "a", fromWordId: "w0", toWordId: "w1", gradient: "x", grid: "spirale" }, { id: "b", fromWordId: "w0", toWordId: "w1", gradient: "uni", grid: "radial" }] } });
    assert.equal(s.captions.paletteId, "");
    assert.equal(s.graphics.gradient, null);
    assert.equal(s.graphics.scenes[0].gradient, null);
    assert.equal(s.graphics.scenes[0].grid, null);
    assert.equal(s.graphics.scenes[1].gradient, "uni");
    assert.equal(s.graphics.scenes[1].grid, "radial");
  });
  it("registre : 31 presets, identifiants uniques, catégorie et paramètres modifiables renseignés", () => {
    const r = designRegistry();
    assert.equal(r.length, 14 + 8 + 9);
    assert.equal(new Set(r.map((x) => x.id)).size, r.length);
    assert.ok(r.every((x) => x.editable.length > 0 && x.formats.length > 0 && x.contrast));
  });
  it("polices demandées : aucune déclarée installée sans fichier, chacune avec une alternative libre", () => {
    assert.equal(REQUESTED_FONTS.length, 6);
    assert.ok(REQUESTED_FONTS.every((f) => f.status === "non-telechargee" && f.family === null && f.alternative));
  });
});

describe("système de design : dans le plan de montage", () => {
  const words: Word[] = ["Un", "mot", "clé", "très", "important", "ici"].map((text, i) => ({ id: `w${i}`, text, start: 1 + i * 0.4, end: 1.35 + i * 0.4, confidence: 0.9, timing: "whisper" }));
  const transcript: Transcript = { version: 1, language: "fr", source: "manual", model: null, words, segments: [], edited: false, warnings: [], createdAt: "2026-10-13T00:00:00.000Z" };
  const info: MediaInfo = { durationSec: 6, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 48000, channels: 2, sizeBytes: 1, formatName: "mp4", rotation: 0 };
  const scene = (o: Partial<GraphicScene>): GraphicScene => ({ id: "s", proposalId: null, layout: "motCle", preset: null, title: "Mot clé", subtitle: "", items: [], media: null, fromWordId: "w0", toWordId: "w3", keepFace: false, palette: null, enter: "fondu", exit: "fondu", ...o });
  const plan = (g: Partial<ReturnType<typeof defaultSettings>["graphics"]>, format: "vertical" | "horizontal" | "carre" = "vertical") => {
    const s = defaultSettings();
    s.format = format;
    s.graphics = { ...s.graphics, enabled: true, ...g };
    return buildEditPlan({ settings: s, source: { kind: "project", path: "source.mp4" }, info, silences: [], transcript, sfxLibrary: [] });
  };
  it("dégradé du projet : appliqué au mot-clé, pas à la phrase (sobriété)", () => {
    assert.equal(plan({ gradient: "lime-crush", scenes: [scene({})] }).scenes[0].background.kind, "degrade");
    assert.equal(plan({ gradient: "lime-crush", scenes: [scene({ layout: "phrase" })] }).scenes[0].background.kind, "uni");
    assert.equal(plan({ gradient: "lime-crush", scenes: [scene({ gradient: "uni" })] }).scenes[0].background.kind, "uni");
    assert.equal(plan({ gradient: null, scenes: [scene({ layout: "phrase", gradient: "solar-pop" })] }).scenes[0].background.kind, "degrade");
  });
  it("bandeau de nom : jamais de fond dégradé, même demandé (le visage reste visible) ; une carte garde le sien", () => {
    // Cas réel du test E2E du 25/10 : la seule proposition était un bandeau « nom » (fond uni par construction).
    const p = plan({ gradient: "lime-crush", scenes: [scene({ layout: "nom", gradient: "mint-eclipse" }), scene({ id: "c", layout: "carte", gradient: "mint-eclipse", fromWordId: "w4", toWordId: "w5" })] });
    const byId = new Map(p.scenes.map((s) => [s.id, s]));
    assert.equal(byId.get("s")?.background.kind, "uni");
    const bg = byId.get("c")?.background;
    assert.equal(bg?.kind, "degrade");
    assert.equal(bg?.kind === "degrade" ? bg.id : null, "mint-eclipse");
  });
  it("dégradé clair : le texte passe en encre sombre ; dégradé peu contrasté : avertissement", () => {
    assert.equal(plan({ gradient: "lime-crush", scenes: [scene({})] }).scenes[0].style.palette.text, "#111111");
    assert.ok(plan({ gradient: "neon-pulse", scenes: [scene({})] }).warnings.some((w) => w.includes("peu contrasté")));
  });
  it("grille : automatique selon le contenu, ou imposée par la scène ; identique dans les trois formats", () => {
    assert.equal(plan({ scenes: [scene({ layout: "phrase" })] }).scenes[0].grid, "baseline");
    assert.equal(plan({ scenes: [scene({ grid: "radial" })] }).scenes[0].grid, "radial");
    for (const f of ["vertical", "horizontal", "carre"] as const) assert.equal(plan({ scenes: [scene({})] }, f).scenes.length, 1);
  });
  it("changer de palette ou de style ne relance ni l'étalonnage, ni la réduction de bruit, ni Whisper", () => {
    const a = defaultSettings();
    a.color = { enabled: true, lut: { kind: "builtin", path: "assets/luts/a.cube" }, intensity: 1 };
    a.audio.denoise = "moderee";
    const b = structuredClone(a);
    b.captions = applyCaptionPalette(b.captions, "sand-cyprus");
    b.graphics = { ...b.graphics, enabled: true, preset: "typoDynamique", gradient: "solar-pop", palette: GRAPHIC_PALETTES[2].palette };
    const main = { kind: "project" as const, path: "source.mp4" };
    assert.deepEqual(gradingNeeds(b, main), gradingNeeds(a, main));
    assert.deepEqual(denoiseNeed(b, main, true), denoiseNeed(a, main, true));
    // La demande de transcription ne dépend que de la vidéo, du modèle, du mode, de la langue et de l'amorce
    // (TranscriptionRequest, src/editor/transcription-mode.ts) : aucun réglage visuel n'en fait partie.
  });
});

describe("palettes thématiques DR STUDIO", () => {
  const hue = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (d < 0.08) return null; // gris : pas de teinte
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  it("couvre les sept thèmes demandés plus l'identité", () => {
    assert.deepEqual(THEMATIC_PALETTES.map((p) => p.theme), ["Identité", "Éditorial", "Corporate", "Luxe", "Documentaire", "Finance", "Technologie", "Narration"]);
  });
  it("lisibilité : texte ≥ 7:1, accent ≥ 4,5:1, secondaire décoratif ≥ 2:1", () => {
    for (const { id, palette: p } of THEMATIC_PALETTES) {
      assert.ok(contrastRatio(p.text, p.background)! >= 7, `${id} texte`);
      assert.ok(contrastRatio(p.accent, p.background)! >= 4.5, `${id} accent`);
      assert.ok(contrastRatio(p.secondary, p.background)! >= 2, `${id} secondaire`);
    }
  });
  it("aucune teinte rose ou magenta", () => {
    for (const { id, palette } of THEMATIC_PALETTES) for (const c of Object.values(palette)) {
      const h = hue(c);
      assert.ok(h === null || h < 290 || h > 350, `${id} ${c} (${h})`);
    }
  });
  it("proposées dans les palettes de scènes", () => {
    for (const p of THEMATIC_PALETTES) assert.ok(SCENE_PALETTES.some((s) => s.id === p.id));
  });
});
