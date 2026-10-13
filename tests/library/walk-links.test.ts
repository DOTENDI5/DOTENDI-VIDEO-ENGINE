import { strict as assert } from "node:assert";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { listAssetFiles } from "../../src/library/catalog-build.ts";

// Ressources externes (ex. C:\DR_STUDIO_PUB\assets) reliées par une jonction Windows, sans copie.
describe("catalogue : dossiers reliés par lien (jonction)", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "dotendi-liens-"));
  const external = path.join(root, "externe", "MUSIC");
  const assets = path.join(root, "public", "assets", "music");
  mkdirSync(external, { recursive: true });
  mkdirSync(assets, { recursive: true });
  writeFileSync(path.join(external, "piste.mp3"), "x");
  writeFileSync(path.join(assets, "locale.mp3"), "x");
  symlinkSync(external, path.join(assets, "dr-studio"), "junction");
  // Boucle volontaire : un lien qui pointe vers un dossier parent ne doit pas faire tourner sans fin.
  symlinkSync(path.join(root, "public"), path.join(external, "boucle"), "junction");
  after(() => rmSync(root, { recursive: true, force: true }));

  it("trouve les fichiers derrière le lien, une seule fois, sans boucler", async () => {
    const files = (await listAssetFiles(path.join(root, "public", "assets"))).map((f) => path.relative(root, f).split(path.sep).join("/")).sort();
    assert.deepEqual(files, ["public/assets/music/dr-studio/piste.mp3", "public/assets/music/locale.mp3"]);
  });
});
