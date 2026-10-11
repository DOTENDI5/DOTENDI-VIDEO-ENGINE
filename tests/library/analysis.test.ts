import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { analyzePcm } from "../../src/library/audio-analysis.ts";
import { inferSfxRoles } from "../../src/library/classify.ts";
import { FRENCH_TEST_CHARS, mobileLegibility, parseFont } from "../../src/library/font-parse.ts";
import { parseLottie } from "../../src/library/lottie-parse.ts";

const SR = 22050;
// Bruit pseudo-aléatoire déterministe (pas de Math.random : tests reproductibles).
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
const synth = (sec: number, f: (t: number, i: number) => number) => {
  const n = Math.round(sec * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = f(i / SR, i);
  return out;
};

describe("analyse audio sur des signaux de forme connue", () => {
  it("montée : pente positive, maximum vers la fin → rôle « rise » par la mesure seule", () => {
    const a = { ...analyzePcm(synth(1.5, (t, i) => noise(i) * (t / 1.5) ** 2 * 0.8), SR), integratedLufs: null };
    assert.ok(a.slopeDbPerSec > 6, `pente ${a.slopeDbPerSec}`);
    assert.ok(a.peakPosition > 0.8);
    const roles = inferSfxRoles("son-sans-nom-01.wav", a, 1.5);
    assert.equal(roles[0].role, "rise");
    assert.ok(roles[0].confidence <= 0.45, "un seul indice (la mesure) : confiance limitée");
  });
  it("impact : attaque immédiate, chute rapide, grave → « impact »", () => {
    const a = { ...analyzePcm(synth(0.4, (t) => Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t * 14)), SR), integratedLufs: null };
    assert.ok(a.attackSec <= 0.03 && a.slopeDbPerSec < -30, JSON.stringify(a));
    assert.equal(inferSfxRoles("x.wav", a, 0.4)[0].role, "impact");
  });
  it("souffle en cloche (bruit) → « whoosh » ; son tonal décroissant → pas « whoosh »", () => {
    const w = { ...analyzePcm(synth(0.6, (t, i) => noise(i) * Math.sin((Math.PI * t) / 0.6) * 0.7), SR), integratedLufs: null };
    assert.ok(w.periodicity < 0.5, `périodicité du bruit ${w.periodicity}`);
    assert.equal(inferSfxRoles("x.wav", w, 0.6)[0].role, "whoosh");
    const bell = { ...analyzePcm(synth(0.8, (t) => Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 3)), SR), integratedLufs: null };
    assert.ok(bell.periodicity > 0.7);
    assert.ok(!inferSfxRoles("x.wav", bell, 0.8).some((r) => r.role === "whoosh"));
  });
  it("nom et mesure concordants → confiance > 0,6 ; nom seul → ≤ 0,45 ; rôle confirmé → 1", () => {
    const a = { ...analyzePcm(synth(1.5, (t, i) => noise(i) * (t / 1.5) ** 2), SR), integratedLufs: null };
    assert.ok(inferSfxRoles("riser long.wav", a, 1.5)[0].confidence > 0.6);
    assert.ok(inferSfxRoles("whoosh.wav", null, null)[0].confidence <= 0.45);
    assert.deepEqual(inferSfxRoles("x.wav", null, null, "pop")[0], { role: "pop", confidence: 1, reasons: ["rôle confirmé par l'utilisateur"] });
  });
  it("silence complet : aucune erreur", () => {
    assert.equal(analyzePcm(new Float32Array(1000), SR).peakDb, -180);
    assert.equal(analyzePcm(new Float32Array(0), SR).analyzedSec, 0);
  });
});

describe("lecture des polices", () => {
  const win = (f: string) => `C:/Windows/Fonts/${f}`;
  const onWindows = process.platform === "win32" && existsSync(win("arial.ttf"));
  it("lit famille, graisse et couverture française d'une vraie police", { skip: !onWindows }, () => {
    const f = parseFont(new Uint8Array(readFileSync(win("ariblk.ttf"))));
    assert.equal(f.family, "Arial");
    assert.equal(f.weight, 900);
    assert.deepEqual(f.missingFrenchChars, []);
    assert.equal(f.serif, false);
    assert.equal(parseFont(new Uint8Array(readFileSync(win("georgia.ttf")))).serif, true);
  });
  it("détecte une police sans accents français (Webdings)", { skip: !onWindows || !existsSync(win("webdings.ttf")) }, () => {
    const f = parseFont(new Uint8Array(readFileSync(win("webdings.ttf"))));
    assert.ok(f.missingFrenchChars.length > 0);
    assert.ok(mobileLegibility(f).score < 40);
  });
  it("refuse WOFF2 et un fichier qui n'est pas une police", () => {
    assert.throws(() => parseFont(new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0, 0, 0, 0, 0, 0, 0, 0])), /WOFF/);
    assert.throws(() => parseFont(new Uint8Array(64)), /illisible/);
  });
  it("la liste de test couvre les caractères français courants", () => {
    for (const c of "éèàçœÉ«»’") assert.ok(FRENCH_TEST_CHARS.includes(c));
  });
});

describe("Lottie", () => {
  const ok = { v: "5.7.4", fr: 30, ip: 0, op: 60, w: 512, h: 512, layers: [{}], assets: [] };
  it("extrait durée et dimensions", () => {
    assert.deepEqual(parseLottie(ok), { version: "5.7.4", fps: 30, frames: 60, durationSec: 2, width: 512, height: 512, layers: 1, hasImages: false });
  });
  it("refuse un JSON qui n'est pas un Lottie", () => {
    assert.throws(() => parseLottie({ name: "config" }), /pas une animation Lottie/);
    assert.throws(() => parseLottie({ ...ok, op: 0 }), /incohérente/);
  });
  it("signale les images externes", () => {
    assert.equal(parseLottie({ ...ok, assets: [{ id: "i", p: "img_0.png" }] }).hasImages, true);
    assert.equal(parseLottie({ ...ok, assets: [{ id: "i", p: "data:image/png;base64,AAA" }] }).hasImages, false);
  });
});
