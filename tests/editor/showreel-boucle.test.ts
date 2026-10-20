import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SHAPE_POINTS, lcsPairs, morphPoints, morphText, unitRadius } from "../../src/motion/fx/morph.ts";
import { encodeWav, synthesize } from "../../src/motion/fx/synth.ts";
import { tmixArgs } from "../../src/motion/fx/tmix.ts";
import { SR_BEAT, SR_FPS, SR_FRAMES, SR_SUBFRAMES, showreelState } from "../../src/motion/presets/showreel-boucle.ts";

test("morphing de formes : même nombre de points, extrémités exactes, intermédiaire continu", () => {
  const m = { from: "cercle", to: "triangle", cx: 0, cy: 0, rx: 100, ry: 100, rot: 0 } as const;
  const a = morphPoints({ ...m, p: 0 });
  const b = morphPoints({ ...m, p: 1 });
  assert.equal(a.length, SHAPE_POINTS);
  assert.equal(b.length, SHAPE_POINTS);
  for (const [x, y] of a) assert.ok(Math.abs(Math.hypot(x, y) - 100) < 1e-9, "p = 0 doit être le cercle");
  const mid = morphPoints({ ...m, p: 0.5 });
  mid.forEach(([x, y], i) => assert.ok(Math.abs(Math.hypot(x, y) - (100 + 100 * unitRadius("triangle", (2 * Math.PI * i) / SHAPE_POINTS)) / 2) < 1e-9));
  // Carré arrondi : rayon 1 sur les axes, plus grand en diagonale (coins), mais < √2 (arrondi).
  assert.ok(Math.abs(unitRadius("carre", 0) - 1) < 1e-9);
  assert.ok(unitRadius("carre", Math.PI / 4) > 1.05 && unitRadius("carre", Math.PI / 4) < Math.SQRT2);
});

test("morphing de texte : lettres communes gardées dans l'ordre, les autres se replient ou se déplient", () => {
  assert.deepEqual(lcsPairs([..."IDÉE"], [..."IMAGE"]), [[0, 0], [3, 4]]);
  const start = morphText("IMAGE", "MOUVEMENT", 0, 960, 600, 200, 180);
  const end = morphText("IMAGE", "MOUVEMENT", 1, 960, 600, 200, 180);
  assert.equal(start.filter((g) => g.scaleY > 0).map((g) => g.char).join(""), "IMAGE");
  assert.deepEqual(end.filter((g) => g.scaleY > 0).map((g) => g.char).sort(), [..."MOUVEMENT"].sort());
  assert.ok(start.every((g) => g.scaleY >= 0 && g.scaleY <= 1));
  assert.deepEqual(morphText("", "DR STUDIO", 0, 960, 600, 170, 170), []);
  assert.equal(morphText("", "DR STUDIO", 1, 960, 600, 170, 170).length, 8, "l'espace n'est pas une lettre");
});

test("bande-son : déterministe, 120 BPM (grosse caisse sur chaque temps), crête à −1 dBFS", () => {
  const score = { bpm: 120, durationSec: 4, sampleRate: 8000, impacts: [2], riser: [3, 4] as [number, number], bassRoots: [55] };
  const a = synthesize(score);
  const b = synthesize(score);
  assert.deepEqual(a, b);
  assert.equal(a.length, 32000);
  const peak = Math.max(...a.map(Math.abs));
  assert.ok(Math.abs(peak - 10 ** (-1 / 20)) < 1e-4);
  // Énergie juste après chaque temps nettement supérieure à celle juste avant (attaque de la grosse caisse).
  const rms = (s0: number, s1: number) => Math.sqrt(a.slice(s0, s1).reduce((x, v) => x + v * v, 0) / (s1 - s0));
  for (let k = 1; k < 8; k++) {
    const s = Math.round(k * SR_BEAT * 8000);
    assert.ok(rms(s, s + 400) > 2 * rms(s - 400, s - 40), `temps ${k} non marqué`);
  }
  const wav = encodeWav(a, 8000);
  assert.equal(new TextDecoder().decode(wav.slice(0, 4)), "RIFF");
  assert.equal(wav.length, 44 + 64000);
});

test("tmix : groupes de sous-images moyennés, une image gardée sur s, audio en AAC FFmpeg ; bornes refusées", () => {
  const args = tmixArgs("in.mp4", "out.mp4", 3, 30);
  const vf = args[args.indexOf("-vf") + 1];
  assert.match(vf, /^tmix=frames=3,/);
  assert.ok(vf.includes("eq(mod(n\\,3)\\,2)"), vf);
  assert.equal(args[args.indexOf("-c:a") + 1], "aac", "audio réencodé par FFmpeg (préambule AAC signalé)");
  assert.throws(() => tmixArgs("a", "b", 1, 30));
  assert.throws(() => tmixArgs("a", "b", 2.5, 30));
});

test("boucle : la dernière image est identique à la première (aussi pour les sous-images du flou)", () => {
  const first = showreelState(0);
  assert.deepEqual(showreelState((SR_FRAMES - 1) / SR_FPS), first);
  const sub = SR_FPS * SR_SUBFRAMES;
  for (let k = 0; k < SR_SUBFRAMES; k++) {
    assert.deepEqual(showreelState(k / sub), first, `sous-image ${k} du début`);
    assert.deepEqual(showreelState((SR_FRAMES * SR_SUBFRAMES - 1 - k) / sub), first, `sous-image ${k} de la fin`);
  }
});

test("rythme : aucune image figée plus de 0,5 s (boucle comprise), chaque plan bouge", () => {
  const states = Array.from({ length: SR_FRAMES }, (_, f) => JSON.stringify(showreelState(f / SR_FPS)));
  let run = 1;
  let worst = 1;
  // Boucle : la fin enchaîne sur le début, la série est donc circulaire.
  for (let f = 1; f < SR_FRAMES * 2; f++) {
    run = states[f % SR_FRAMES] === states[(f - 1) % SR_FRAMES] ? run + 1 : 1;
    worst = Math.max(worst, run);
  }
  assert.ok(worst <= 15, `${worst} images identiques d'affilée (> 0,5 s)`);
});

test("showreel : pas de hasard, palette de trois couleurs + noir et blanc", () => {
  const src = ["../../src/motion/presets/showreel-boucle.ts", "../../src/motion/fx/morph.ts", "../../src/motion/fx/synth.ts", "../../src/remotion/MotionShowreel/ShowreelBoucle.tsx"].map((p) => readFileSync(new URL(p, import.meta.url), "utf8")).join("");
  assert.ok(!src.includes("Math.random("));
  const colors = new Set<string>();
  for (let f = 0; f < SR_FRAMES; f += 3) {
    const s = showreelState(f / SR_FPS);
    colors.add(s.bg);
    s.polys.forEach((p) => colors.add(p.color));
  }
  assert.ok([...colors].every((c) => ["#0A1F44", "#FFD23F", "#2F6BFF", "#FFFFFF", "#05070D"].includes(c)), [...colors].join(" "));
});

test("morphing de texte : aucune lettre presque repliée n'est dessinée (pas de trait d'un pixel)", () => {
  for (const p of [0.985, 0.99, 0.999]) {
    assert.ok(morphText("IDÉE", "IMAGE", p, 960, 600, 200, 200).every((g) => g.scaleY >= 0.02), `p = ${p}`);
  }
});
