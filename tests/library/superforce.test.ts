// Intégration Superforce du 27/10/2026 : le catalogue est cohérent avec les fichiers du dépôt et avec le catalogue des
// rôles sonores réellement lu par le moteur ; la variété de sons est mesurée (pas supposée).
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { defaultSettings } from "../../src/editor/presets.ts";
import { buildSfxEvents } from "../../src/editor/sfx.ts";
import type { SfxAsset } from "../../src/editor/types.ts";
import type { SoundRoleCatalog } from "../../src/library/sfx-roles.ts";
import { type SuperforceCatalogue, superforceSfxByRole, validateSuperforce } from "../../src/library/superforce.ts";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const PUBLIC = path.join(ROOT, "public");
const cat = JSON.parse(readFileSync(path.join(PUBLIC, "assets", "superforce-catalogue.json"), "utf8")) as SuperforceCatalogue;
const roles = JSON.parse(readFileSync(path.join(PUBLIC, "assets", "sfx-roles.json"), "utf8")) as SoundRoleCatalog;
const sfSounds = roles.entries.filter((e) => e.path.includes("/superforce/"));

describe("catalogue Superforce", () => {
  it("est cohérent : identifiants uniques, usages, tags, licences, fichiers du dépôt présents", () => {
    const problems = validateSuperforce(cat, (e) => existsSync(path.join(PUBLIC, ...e.path.split("/"))));
    assert.deepEqual(problems, []);
  });
  it("chaque son marqué « chargé par le moteur » est dans sfx-roles.json avec les mêmes rôles, et inversement", () => {
    const loaded = cat.entries.filter((e) => e.engine === "charge-par-le-moteur");
    assert.equal(loaded.length, sfSounds.length);
    for (const e of loaded) {
      const r = sfSounds.find((x) => x.path === e.path);
      assert.ok(r, `${e.name} absent de sfx-roles.json`);
      assert.deepEqual(e.roles, r.roles, e.name);
    }
  });
  it("aucune ressource non chargée par un code du dépôt n'est annoncée comme chargée (styles, skill, guides = référence)", () => {
    for (const e of cat.entries.filter((x) => x.kind !== "sfx")) assert.equal(e.engine, "reference", e.id);
  });
  it("les sons exclus du choix automatique portent leur raison et ne sont pas dans sfx-roles.json", () => {
    for (const e of cat.entries.filter((x) => x.kind === "sfx" && x.engine === "reference")) {
      assert.ok(e.constraints[0].startsWith("exclu : "), e.id);
      assert.ok(!sfSounds.some((r) => r.path === e.path), e.id);
    }
  });
  it("honnêteté des licences : « confirmée » n'est admise qu'avec une source citée ; les sons Superforce/EarnEdits ne le sont pas", () => {
    for (const e of cat.entries) {
      assert.ok(["confirmee", "non-confirmee", "licence-mono-utilisateur"].includes(e.licence.status), e.id);
      if (e.licence.status === "confirmee") assert.match(e.licence.note, /https?:\/\/|confirmé par l'utilisateur/, e.id);
    }
    for (const e of cat.entries.filter((x) => x.kind === "sfx")) assert.equal(e.licence.status, "non-confirmee", e.id);
  });
  it("origine : chaque son copié garde l'empreinte SHA-256 de son fichier source", () => {
    for (const e of cat.entries.filter((x) => x.kind === "sfx")) assert.match(e.origin!.sha256, /^[0-9A-F]{64}$/, e.id);
  });
});

describe("variété sonore apportée par Superforce", () => {
  it("couverture : plusieurs fichiers Superforce par rôle utilisé en série", () => {
    const min: Record<string, number> = { "whoosh-court": 4, "whoosh-long": 10, zoom: 4, impact: 4, pop: 5, riser: 5, revelation: 2 };
    for (const [role, n] of Object.entries(min)) assert.ok(superforceSfxByRole(cat, role).length >= n, `${role} : ${superforceSfxByRole(cat, role).length} < ${n}`);
  });
  it("aucun fichier retenu n'est joué plus longtemps que 2,2 s sauf montées et ambiance (pas de traîne parasite)", () => {
    for (const e of sfSounds) if (!e.roles.includes("riser") && !e.roles.includes("ambiance")) assert.ok((e.maxSec ?? e.durationSec ?? 0) <= 2.2, `${e.name} : ${e.maxSec ?? e.durationSec}`);
  });
  it("moteur : sur 30 entrées d'insert, au moins 10 fichiers de transition différents (3 avant Superforce), jamais le même deux fois de suite", () => {
    const lib: SfxAsset[] = roles.entries.flatMap((e) =>
      e.categories.map((category) => ({ id: `${e.name}:${category}`, category, label: e.name, media: { kind: "builtin" as const, path: e.path }, durationSec: e.durationSec ?? 1, hitSec: e.hitSec, gainDb: e.gainDb, ...(e.maxSec ? { maxSec: e.maxSec } : {}), ...(e.fadeOutSec ? { fadeOutSec: e.fadeOutSec } : {}) })),
    );
    const s = { ...defaultSettings().sfx, volume: 1, maxPerMinute: 200 };
    const scenes = Array.from({ length: 30 }, (_, i) => ({ start: 10 + i * 8, duration: 3, fullScreen: true }));
    const { events } = buildSfxEvents([], [], [], lib, s, 10 + 30 * 8 + 10, [], scenes);
    const transitions = events.filter((e) => e.category === "transition");
    assert.ok(transitions.length >= 25, `${transitions.length} transitions`);
    assert.ok(new Set(transitions.map((e) => e.assetId)).size >= 10, `${new Set(transitions.map((e) => e.assetId)).size} fichiers`);
    for (let i = 1; i < transitions.length; i++) assert.notEqual(transitions[i].assetId, transitions[i - 1].assetId);
  });
});
