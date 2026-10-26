// Sound design du 25/10/2026 : catalogue des rôles sonores, placement du transitoire sur l'événement visuel,
// gain, durée utile et fondus, variété, événements de scène (sortie, montée + révélation du logo, ambiance).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { defaultSettings } from "../../src/editor/presets.ts";
import { LOGO_REVEAL_SEC, SFX_LEVELS, buildSfxEvents } from "../../src/editor/sfx.ts";
import type { SfxAsset } from "../../src/editor/types.ts";
import { ROLE_RULES, TARGET_PEAK_DB, buildSoundRoles } from "../../src/library/sfx-roles.ts";
import { makeZoom } from "../../src/editor/zoom.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const asset = (id: string, category: SfxAsset["category"], o: Partial<SfxAsset> = {}): SfxAsset => ({ id, category, label: id, media: { kind: "builtin", path: `assets/${id}.wav` }, durationSec: 2, ...o });
const s = { ...defaultSettings().sfx, volume: 1, maxPerMinute: 60 };

describe("catalogue des rôles sonores", () => {
  const catalog = JSON.parse(readFileSync(path.join(ROOT, "public", "assets", "asset-catalog.json"), "utf8")) as { assets: { type: string }[] };
  const sfx = catalog.assets.filter((a) => a.type === "sfx") as unknown as Parameters<typeof buildSoundRoles>[0];
  const roles = buildSoundRoles(sfx);
  it("chaque SFX du catalogue est classé ou exclu avec une raison ; aucun n'est oublié", () => {
    assert.equal(roles.unclassified.length, 0, roles.unclassified.join(", "));
    assert.equal(roles.entries.length + roles.excluded.length, sfx.length);
    for (const x of roles.excluded) assert.ok(x.reason.length > 10);
  });
  it("les fichiers inaudibles ou hors sujet ne sont jamais choisis (dont la boucle de frappe classée « pop » avant le 25/10)", () => {
    const ex = roles.excluded.map((x) => path.basename(x.path));
    for (const f of ["whoosh.wav", "tick.wav", "mixkit-keyboard-typing-1386.wav", "mixkit-morning-birds-2472.wav"]) assert.ok(ex.includes(f), f);
  });
  it("gain : crête ramenée à −3 dBFS, borné à +26 dB (impact.wav à −32 dB → +26)", () => {
    const imp = roles.entries.find((e) => e.name === "impact.wav")!;
    assert.equal(imp.gainDb, 26);
    for (const e of roles.entries) if (e.peakDb !== null && e.peakDb + e.gainDb < TARGET_PEAK_DB - 0.05) assert.equal(e.gainDb, 26, e.name);
  });
  it("au moins deux fichiers par rôle utilisé en série (impact, transition, pop, zoom) pour varier", () => {
    for (const role of ["impact", "whoosh-court", "pop", "zoom"] as const) {
      const n = roles.entries.filter((e) => e.roles.includes(role) || (role === "impact" && e.roles.includes("accent"))).length;
      assert.ok(n >= 2, `${role} : ${n}`);
    }
  });
  it("le fichier sfx-roles.json du dépôt correspond à la table actuelle", () => {
    const disk = JSON.parse(readFileSync(path.join(ROOT, "public", "assets", "sfx-roles.json"), "utf8")) as ReturnType<typeof buildSoundRoles>;
    assert.deepEqual(disk.entries.map((e) => [e.name, e.roles]), roles.entries.map((e) => [e.name, e.roles]));
    assert.equal(Object.keys(ROLE_RULES).length, sfx.length);
  });
});

describe("placement, niveau et durée des SFX", () => {
  it("le transitoire du fichier tombe sur l'événement visuel (whoosh dont le pic est à 1,07 s)", () => {
    const lib = [asset("whoosh-fin", "transition", { hitSec: 1.07, gainDb: -0.9 })];
    const [e] = buildSfxEvents([], [], [], lib, s, 30, [], [{ start: 10, duration: 5, fullScreen: true }]).events;
    assert.ok(Math.abs(e.time + 1.07 - 10) < 1e-9, `${e.time}`);
  });
  it("gain du catalogue appliqué au volume ; durée utile et fondu transmis au rendu", () => {
    const lib = [asset("faible", "impact", { gainDb: 20, hitSec: 0, maxSec: 1.2, fadeOutSec: 0.4 })];
    const z = makeZoom("punchline", 2, 0.7, { x: 0.5, y: 0.4 }, "auto-mot-cle");
    const [e] = buildSfxEvents([z], [], [], lib, { ...s, onZoom: false }, 30).events;
    assert.ok(Math.abs(e.volume - SFX_LEVELS.impact * 10) < 1e-9);
    assert.equal(e.durationSec, 1.2);
    assert.equal(e.fadeOutSec, 0.4);
  });
  it("deux impacts successifs n'utilisent pas le même fichier", () => {
    const lib = [asset("impact-a", "impact", { hitSec: 0 }), asset("impact-b", "impact", { hitSec: 0 })];
    const zs = [2, 12, 22].map((t) => makeZoom("punchline", t, 0.7, { x: 0.5, y: 0.4 }, "auto-mot-cle"));
    const ev = buildSfxEvents(zs, [], [], lib, { ...s, onZoom: false }, 40).events;
    assert.deepEqual(ev.map((e) => e.assetId), ["impact-a", "impact-b", "impact-a"]);
  });
  it("carte finale : la montée aboutit sur la révélation du logo, puis l'accent de révélation", () => {
    const lib = [asset("riser", "riser", { hitSec: 2.52 }), asset("reveal", "revelation", { hitSec: 0.08 })];
    const ev = buildSfxEvents([], [], [], lib, s, 50, [], [{ start: 44.6, duration: 3.2, fullScreen: true, layout: "logoFin" }]).events;
    const r = ev.find((e) => e.category === "riser")!;
    const v = ev.find((e) => e.category === "revelation")!;
    assert.ok(Math.abs(r.time + 2.52 - (44.6 + LOGO_REVEAL_SEC)) < 1e-9);
    assert.ok(Math.abs(v.time + 0.08 - (44.6 + LOGO_REVEAL_SEC)) < 1e-9);
    assert.ok(!ev.some((e) => e.category === "whoosh"), "pas de whoosh de retour après la carte finale");
  });
  it("ambiance sous une scène : seulement si activée, durée de la scène, fondus, hors plafond", () => {
    const lib = [asset("nappe", "ambiance", { hitSec: 0, durationSec: 23.5 })];
    const sc = [{ start: 5, duration: 6, fullScreen: true }];
    assert.equal(buildSfxEvents([], [], [], lib, s, 30, [], sc).events.filter((e) => e.category === "ambiance").length, 0);
    const [a] = buildSfxEvents([], [], [], lib, { ...s, ambianceUnderScenes: true }, 30, [], sc).events.filter((e) => e.category === "ambiance");
    assert.equal(a.durationSec, 6);
    assert.ok(a.fadeInSec! > 0 && a.fadeOutSec! > 0);
  });
});

describe("scène « depart » (temps 1 : la dépendance à une personne)", async () => {
  const { departureAt } = await import("../../src/editor/departure.ts");
  const tt = [1.43, 2.55, 3.84, 5.55]; // visage, voix, vidéos, quitte (VIDEO 24, relatifs à la scène)
  it("chaque attribut s'accroche sur son mot, rien ne part avant « quitte »", () => {
    const before = departureAt(5.5, tt);
    assert.deepEqual(before.attach.map((a) => Math.round(a)), [1, 1, 1]);
    assert.equal(before.leave, 0);
    assert.equal(departureAt(1.4, tt).attach[0], 0);
  });
  it("après le départ : silhouette sortie, attributs tombés, contour vide affiché", () => {
    const after = departureAt(6.6, tt);
    assert.equal(after.leave, 1);
    assert.equal(Math.round(after.fall), 1);
    assert.equal(Math.round(after.absence), 1);
  });
});
