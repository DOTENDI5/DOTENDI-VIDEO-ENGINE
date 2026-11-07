// Régression du 05/11 : FFmpeg arrêté au démarrage (fond média illisible) laissait le rendu attendre « drain » pour
// toujours. L'écriture doit échouer dès que le processus est terminé, avec le message de l'outil.
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { it } from "node:test";
import { ecrireDansProcessus } from "../../src/motion-pack/rendu.ts";

it("processus terminé sans lire son entrée : l'écriture échoue au lieu de bloquer", { timeout: 10_000 }, async () => {
  const p = spawn(process.execPath, ["-e", "process.stderr.write('entrée illisible'); process.exit(1)"], { stdio: ["pipe", "ignore", "pipe"] });
  let err = "";
  p.stderr.on("data", (x: Buffer) => (err += x.toString()));
  p.stdin.on("error", () => {});
  const fin = new Promise<number>((r) => p.on("close", (c) => r(c ?? 1)));
  const image = Buffer.alloc(4 * 1024 * 1024, 7);
  await assert.rejects(async () => {
    for (let i = 0; i < 50; i++) await ecrireDansProcessus(p.stdin, image, fin, () => `arrêté : ${err}`);
  }, /arrêté : entrée illisible/);
});

it("processus qui lit son entrée : toutes les écritures passent", { timeout: 10_000 }, async () => {
  const p = spawn(process.execPath, ["-e", "let n = 0; process.stdin.on('data', (d) => (n += d.length)); process.stdin.on('end', () => process.exit(n > 0 ? 0 : 1))"], { stdio: ["pipe", "ignore", "ignore"] });
  const fin = new Promise<number>((r) => p.on("close", (c) => r(c ?? 1)));
  for (let i = 0; i < 5; i++) await ecrireDansProcessus(p.stdin, Buffer.alloc(2 * 1024 * 1024, 1), fin, () => "arrêté");
  p.stdin.end();
  assert.equal(await fin, 0);
});
