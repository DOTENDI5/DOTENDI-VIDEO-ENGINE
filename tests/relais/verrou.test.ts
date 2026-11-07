// Verrou du relais : repris immédiatement si son détenteur a disparu (arrêt brutal), respecté s'il est vivant,
// libéré à la sortie, jamais supprimé à la place d'une autre instance. Processus RÉELS (arrêt forcé compris).
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { prendreVerrou, processusVivant, verrouAbandonne } from "../../src/relais/verrou.ts";

const dossier = mkdtempSync(path.join(os.tmpdir(), "verrou-relais-"));
const vivants = (...pids: number[]) => (p: number) => pids.includes(p);

describe("verrou du relais", () => {
  it("règles : PID disparu → abandonné ; vivant et récent → respecté ; vivant mais sans preuve de vie depuis 15 min → repris ; illisible → repris", () => {
    assert.equal(verrouAbandonne("4242 2026-11-07T16:56:07Z", 1000, vivants()), true);
    assert.equal(verrouAbandonne("4242 2026-11-07T16:56:07Z", 1000, vivants(4242)), false);
    assert.equal(verrouAbandonne("4242 x", 16 * 60_000, vivants(4242)), true);
    assert.equal(verrouAbandonne("", 0, vivants()), true);
  });

  it("instance vivante : second relais refusé ; libération : seul le détenteur supprime SON verrou", () => {
    const f = path.join(dossier, "a.verrou");
    const v1 = prendreVerrou(f)!;
    assert.ok(v1);
    assert.equal(prendreVerrou(f), null, "deux relais en même temps : impossible");
    writeFileSync(f, `999999 ${new Date().toISOString()}`); // repris entre-temps par un autre (simulé)
    v1.liberer();
    assert.ok(existsSync(f), "le verrou d'une autre instance n'est pas supprimé");
  });

  it("arrêt BRUTAL d'un processus réel (kill forcé) : le verrou reste, puis est repris immédiatement au redémarrage", async () => {
    const f = path.join(dossier, "b.verrou");
    const code = `import { prendreVerrou } from ${JSON.stringify(pathToFileURL(path.resolve("src/relais/verrou.ts")).href)}; const v = prendreVerrou(${JSON.stringify(f)}); process.on("exit", () => v?.liberer()); console.log(v ? "pris" : "refuse"); setInterval(() => {}, 1000);`;
    const enfant = spawn(process.execPath, ["--no-warnings", "--input-type=module", "-e", code], { stdio: ["ignore", "pipe", "inherit"] });
    const sortie = await new Promise<string>((ok, ko) => {
      enfant.stdout!.once("data", (d: Buffer) => ok(d.toString()));
      enfant.once("exit", (c) => ko(new Error(`processus enfant terminé (code ${c})`)));
      setTimeout(() => ko(new Error("processus enfant muet")), 20_000);
    });
    assert.match(sortie, /pris/);
    assert.ok(existsSync(f));
    assert.ok(readFileSync(f, "utf8").startsWith(`${enfant.pid} `));
    enfant.kill("SIGKILL"); // TerminateProcess sous Windows : aucun gestionnaire n'est exécuté
    await new Promise((ok) => enfant.once("exit", ok));
    assert.ok(existsSync(f), "verrou orphelin (situation du défaut)");
    assert.equal(processusVivant(enfant.pid!), false);
    const v = prendreVerrou(f);
    assert.ok(v, "repris aussitôt, sans attendre 15 min");
    assert.ok(readFileSync(f, "utf8").startsWith(`${process.pid} `));
    v!.liberer();
    assert.equal(existsSync(f), false, "libéré à la sortie");
  });
});
