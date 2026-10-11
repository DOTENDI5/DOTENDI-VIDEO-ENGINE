import { strict as assert } from "node:assert";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { isSafeMediaRef, sanitizeSettings } from "../../src/editor/validate.ts";
import { resolveInside, safeFileName } from "../../src/server/paths.ts";
import { uniqueOutput } from "../../src/server/pipeline.ts";
import { runProcess } from "../../src/server/proc.ts";
import { parseWhisperJson } from "../../src/editor/transcript.ts";

describe("chemins Windows", () => {
  it("garde les accents et les espaces, retire les caractères interdits", () => {
    assert.equal(safeFileName("Présentation été 2026.mp4"), "Présentation été 2026.mp4");
    assert.equal(safeFileName('a<b>c:d"e|f?g*.mp4'), "a_b_c_d_e_f_g_.mp4");
    assert.equal(safeFileName("..\\..\\Windows\\system32.mp4"), "system32.mp4");
  });
  it("remplace les noms réservés de Windows", () => {
    assert.equal(safeFileName("CON.mp4"), "fichier.mp4");
    assert.equal(safeFileName("   "), "fichier");
  });
  it("refuse de sortir du dossier du projet", () => {
    const base = path.join(os.tmpdir(), "projet test");
    assert.throws(() => resolveInside(base, "../autre/secret.txt"));
    assert.throws(() => resolveInside(base, "C:\\Windows\\win.ini"));
    assert.equal(resolveInside(base, "assets/musique/ma musique é.mp3"), path.join(base, "assets", "musique", "ma musique é.mp3"));
  });
  it("n'écrase jamais un export existant", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "export é "));
    const first = uniqueOutput(dir, "Mon montage");
    assert.equal(path.basename(first), "Mon montage.mp4");
    writeFileSync(first, "x");
    assert.equal(path.basename(uniqueOutput(dir, "Mon montage")), "Mon montage (2).mp4");
  });
  it("refuse une référence média qui remonte ou est absolue", () => {
    assert.equal(isSafeMediaRef({ kind: "project", path: "../x.mp4" }), false);
    assert.equal(isSafeMediaRef({ kind: "project", path: "C:/x.mp4" }), false);
    assert.equal(isSafeMediaRef({ kind: "project", path: "assets/broll/plan large.mp4" }), true);
  });
});

describe("appel de processus sans shell", () => {
  it("transmet un argument contenant espaces, accents et guillemets tel quel", async () => {
    const tricky = 'C:\\Dossier d\'essai é\\fichier "test" & calc.mp4';
    const r = await runProcess(process.execPath, ["-e", "process.stdout.write(process.argv[1])", tricky]);
    assert.equal(r.code, 0);
    assert.equal(r.stdout, tricky);
  });
  it("annule un processus en cours", async () => {
    const ctrl = new AbortController();
    const p = runProcess(process.execPath, ["-e", "setTimeout(() => {}, 20000)"], { signal: ctrl.signal });
    setTimeout(() => ctrl.abort(), 200);
    const r = await p;
    assert.equal(r.cancelled, true);
  });
  it("signale clairement un programme introuvable", async () => {
    await assert.rejects(runProcess("programme-qui-n-existe-pas-xyz", []));
  });
});

describe("validation des réglages et erreurs de transcription", () => {
  it("borne les valeurs aberrantes et complète les réglages manquants", () => {
    const s = sanitizeSettings({ silence: { thresholdDb: 50, minSilenceSec: -3 }, zoom: { maxScale: 9 }, captions: { textColor: "javascript:alert(1)" } });
    assert.equal(s.silence.thresholdDb, -10);
    assert.equal(s.silence.minSilenceSec, 0.1);
    assert.equal(s.zoom.maxScale, 2);
    assert.equal(s.captions.textColor, "#FFFFFF");
    assert.ok(s.export.fileName.length > 0);
  });
  it("une sortie Whisper vide donne une transcription vide avec avertissement", () => {
    const t = parseWhisperJson({ transcription: [{ offsets: { from: 0, to: 0 }, text: "[_BEG_]" }] });
    assert.equal(t.words.length, 0);
    assert.ok(t.warnings.some((w) => w.includes("Aucune parole")));
  });
});
