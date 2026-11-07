import { strict as assert } from "node:assert";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { configurationRelais, REF_PRODUCTION } from "../../src/relais/config-test.ts";
import { depotSupabase } from "../../src/relais/depot-supabase.ts";

const REF = "abcdefghijklmnopqrst";
const jwt = (o: object) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(o)).toString("base64url")}.sig`;
const fichier = (contenu: string) => {
  const f = path.join(mkdtempSync(path.join(tmpdir(), "relais-conf-")), ".env.test.local");
  writeFileSync(f, contenu);
  return f;
};
const absent = path.join(tmpdir(), "inexistant-relais", ".env.test.local");

describe("configuration du relais : projet de test uniquement", () => {
  it("lit le fichier de test du site", () => {
    const r = configurationRelais({}, fichier(`# test\nDOTENDI_ENVIRONNEMENT=test\nSUPABASE_URL=https://${REF}.supabase.co\nSUPABASE_SERVICE_ROLE_KEY="sb_secret_x"\n`));
    assert.ok(r.ok);
    assert.equal(r.ok && r.config.refProjet, REF);
    assert.equal(r.ok && r.config.cleService, "sb_secret_x");
  });
  it("refuse sans configuration, sans étiquette test, URL ou clé de production, clé d'un autre projet", () => {
    assert.ok(!configurationRelais({}, absent).ok);
    assert.ok(!configurationRelais({ DOTENDI_SUPABASE_URL: `https://${REF}.supabase.co`, DOTENDI_SUPABASE_CLE_SERVICE: "x" }, absent).ok);
    const base = { DOTENDI_ENVIRONNEMENT: "test", DOTENDI_SUPABASE_CLE_SERVICE: "x" };
    assert.ok(!configurationRelais({ ...base, DOTENDI_SUPABASE_URL: `https://${REF_PRODUCTION}.supabase.co` }, absent).ok);
    assert.ok(!configurationRelais({ ...base, DOTENDI_SUPABASE_URL: `https://${REF}.supabase.co`, DOTENDI_SUPABASE_CLE_SERVICE: jwt({ ref: REF_PRODUCTION, role: "service_role" }) }, absent).ok);
    assert.ok(!configurationRelais({ ...base, DOTENDI_SUPABASE_URL: `https://${REF}.supabase.co`, DOTENDI_SUPABASE_CLE_SERVICE: jwt({ ref: "zzzzzzzzzzzzzzzzzzzz", role: "service_role" }) }, absent).ok);
    const erreurs = configurationRelais({ ...base, DOTENDI_SUPABASE_URL: `https://${REF_PRODUCTION}.supabase.co` }, absent);
    assert.ok(!erreurs.ok && !erreurs.erreurs.join().includes("x"), "aucune valeur de clé dans les messages");
  });
  it("adaptateur : clé opaque en apikey seule, clé JWT en apikey + Bearer", async () => {
    const vus: Headers[] = [];
    const origine = globalThis.fetch;
    globalThis.fetch = (async (_u: string, i: RequestInit) => { vus.push(new Headers(i.headers)); return new Response("[]", { status: 200 }); }) as typeof fetch;
    try {
      await depotSupabase({ url: `https://${REF}.supabase.co`, cleService: "sb_secret_x" }).paiementConfirme("c");
      await depotSupabase({ url: `https://${REF}.supabase.co`, cleService: jwt({ ref: REF, role: "service_role" }) }).paiementConfirme("c");
    } finally {
      globalThis.fetch = origine;
    }
    assert.equal(vus[0].get("apikey"), "sb_secret_x");
    assert.equal(vus[0].get("authorization"), null);
    assert.ok(vus[1].get("authorization")?.startsWith("Bearer eyJ"));
  });
});
