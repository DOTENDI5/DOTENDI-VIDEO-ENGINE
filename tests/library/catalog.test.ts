import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { buildCatalog, readCatalog, saveUserMetadata } from "../../src/library/catalog-build.ts";
import { brollPacks, fontPacks, musicPacks } from "../../src/library/packs.ts";

const tmpPublic = () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "bibliothèque é "));
  return { publicDir: dir, cacheDir: path.join(dir, "assets", ".cache"), systemFontsDir: null };
};
const tone = (file: string, args: string) => {
  mkdirSync(path.dirname(file), { recursive: true });
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args.split(" "), file], { windowsHide: true });
  assert.equal(r.status, 0, String(r.stderr));
};

describe("catalogue", () => {
  it("catalogue vide : aucune ressource, aucun pack rempli, rien d'inventé", async () => {
    const o = tmpPublic();
    const c = await buildCatalog(o);
    assert.equal(c.assets.length, 0);
    assert.ok(musicPacks(c.assets).every((p) => p.coverage === "vide" && p.searchKeywords.length > 0));
    assert.ok(brollPacks(c.assets).every((p) => p.assetIds.length === 0));
    assert.ok(fontPacks(c.assets).every((p) => p.assetIds.length === 0));
  });

  it("formats non pris en charge, fichiers hors dossier, doublons, licence inconnue, fichiers absents", async () => {
    const o = tmpPublic();
    const sfx = path.join(o.publicDir, "assets", "sound-effects");
    tone(path.join(sfx, "impact grave.wav"), "-f lavfi -i sine=frequency=60:duration=0.4");
    copyFileSync(path.join(sfx, "impact grave.wav"), path.join(sfx, "copie impact.wav"));
    writeFileSync(path.join(sfx, "notes.txt"), "pas un son");
    writeFileSync(path.join(o.publicDir, "assets", "perdu.mp3"), "x");
    mkdirSync(path.join(o.publicDir, "assets", "lottie"), { recursive: true });
    writeFileSync(path.join(o.publicDir, "assets", "lottie", "config.json"), JSON.stringify({ name: "pas un lottie" }));
    await saveUserMetadata(o.publicDir, "assets/music/morceau supprimé.mp3", { mood: ["calme"] });
    await saveUserMetadata(o.publicDir, "assets/../../hors-projet.mp3", { mood: ["x"] });

    const c = await buildCatalog(o);
    assert.equal(c.assets.filter((a) => a.type === "sfx").length, 2);
    assert.ok(c.report.unsupported.some((u) => u.path.endsWith("notes.txt")));
    assert.ok(c.report.unsupported.some((u) => u.path.endsWith("perdu.mp3") && u.reason.includes("Hors des dossiers")));
    assert.equal(c.report.duplicates.length, 1);
    assert.equal(new Set(c.assets.map((a) => a.id)).size, c.assets.length, "identifiants uniques malgré le doublon");
    assert.ok(c.report.errors.some((e) => e.path.endsWith("config.json") && e.error.includes("pas une animation Lottie")));
    // Chemins décrits mais absents (y compris un chemin invalide) : signalés, jamais ajoutés.
    assert.deepEqual(c.report.missingFiles.sort(), ["assets/../../hors-projet.mp3", "assets/music/morceau supprimé.mp3"].sort());
    for (const a of c.assets) {
      assert.equal(a.license.status, "inconnue");
      assert.ok(a.validation.missing.includes("licence non documentée"));
    }
  });

  it("métadonnées utilisateur : appliquées, puis retirées proprement sans réanalyse", async () => {
    const o = tmpPublic();
    tone(path.join(o.publicDir, "assets", "music", "piano doux.mp3"), "-f lavfi -i sine=frequency=440:duration=3");
    const first = await buildCatalog(o);
    const music = first.assets[0];
    assert.equal(music.type, "music");
    assert.ok(music.audio?.integratedLufs !== null, "sonie mesurée");
    await saveUserMetadata(o.publicDir, music.path, { mood: ["triste"], tags: ["piano"], license: { name: "Licence de test", source: "créé pour le test" } });
    const second = await buildCatalog(o);
    const m2 = second.assets[0];
    assert.equal(m2.id, music.id, "identifiant stable");
    assert.equal(m2.license.status, "documentee");
    assert.deepEqual(m2.mood, ["triste"]);
    assert.ok(musicPacks(second.assets).find((p) => p.id === "musique-emotion")!.assetIds.includes(m2.id));
    await saveUserMetadata(o.publicDir, music.path, {});
    const third = await buildCatalog(o);
    assert.equal(third.assets[0].license.status, "inconnue", "une licence retirée disparaît du catalogue");
    assert.deepEqual(third.assets[0].mood, []);
    assert.ok((await readCatalog(o.publicDir))!.assets.length === 1);
  });

  it("un mot du nom de fichier seul ne fait qu'une hypothèse dans un pack", async () => {
    const o = tmpPublic();
    tone(path.join(o.publicDir, "assets", "videos", "b-roll", "bureau reunion.mp4"), "-f lavfi -i testsrc2=size=320x240:rate=25:duration=2 -pix_fmt yuv420p");
    const c = await buildCatalog(o);
    const clip = c.assets[0];
    assert.equal(clip.width, 320);
    assert.equal(clip.video?.thumbnails.length, 3);
    assert.ok(clip.validation.missing.includes("sujets visibles vérifiés"));
    const business = brollPacks(c.assets).find((p) => p.id === "broll-business")!;
    assert.ok(business.reasons[clip.id].startsWith("hypothèse"));
  });
});
