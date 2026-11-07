// Passerelle d'exposition des webhooks : seules deux routes exactes, en POST, avec le secret propre à chaque route,
// atteignent l'amont ; tout le reste est refusé SANS contacter l'amont. Amont simulé (aucun n8n ni réseau externe).
import { strict as assert } from "node:assert";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { creerPasserelle, LIMITES } from "../../scripts/passerelle-webhooks.mjs";

const SECRETS = { commande: "c".repeat(48), statut: "s".repeat(48) };
const recus: { url: string; methode: string; entetes: http.IncomingHttpHeaders; corps: string }[] = [];
let reponseAmont = { code: 201, corps: '{"commandeId":"cmd-x","deja":false,"statut":"transmise"}' };
const amont = http.createServer((req, res) => {
  let c = "";
  req.on("data", (m) => (c += m)).on("end", () => {
    recus.push({ url: req.url ?? "", methode: req.method ?? "", entetes: req.headers, corps: c });
    res.writeHead(reponseAmont.code, { "content-type": "application/json", "x-powered-by": "n8n", "set-cookie": "n8n-auth=secret" });
    res.end(reponseAmont.corps);
  });
});
const journal: Record<string, unknown>[] = [];
let horloge = 1_800_000_000_000;
let passerelle: http.Server;
let base = "";

before(async () => {
  await new Promise<void>((r) => amont.listen(0, "127.0.0.1", r));
  passerelle = creerPasserelle({ secrets: SECRETS, cible: { host: "127.0.0.1", port: (amont.address() as AddressInfo).port }, journal: (e: Record<string, unknown>) => journal.push(e), maintenant: () => horloge });
  await new Promise<void>((r) => passerelle.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(passerelle.address() as AddressInfo).port}`;
});
after(() => { passerelle.closeAllConnections(); passerelle.close(); amont.closeAllConnections(); amont.close(); });

/** Requête brute (chemin envoyé tel quel, sans normalisation par le client). */
const brut = (chemin: string, o: { methode?: string; entetes?: Record<string, string | number>; corps?: string; ip?: string } = {}) =>
  new Promise<{ code: number; entetes: http.IncomingHttpHeaders; corps: string }>((ok, ko) => {
    const sansCorps = o.methode === "GET" || o.methode === "HEAD";
    const corps = o.corps ?? '{"x":1}';
    // Une connexion par requête (agent: false) : une requête n'influence jamais la suivante.
    const r = http.request(`${base}/`, { agent: false, method: o.methode ?? "POST", path: chemin, headers: { "content-type": "application/json", ...(sansCorps ? {} : { "content-length": Buffer.byteLength(corps) }), "cf-connecting-ip": o.ip ?? `10.0.0.${Math.floor(Math.random() * 250)}`, ...(o.entetes ?? {}) } }, (res) => {
      let c = "";
      res.on("data", (m) => (c += m)).on("end", () => ok({ code: res.statusCode ?? 0, entetes: res.headers, corps: c }));
    });
    r.on("error", ko);
    r.end(sansCorps ? undefined : corps);
  });
const CMD = "/webhook/dotendi/commande";
const STAT = "/webhook/dotendi/commande-statut";
const avec = (secret: string, extra: Record<string, string> = {}) => ({ "x-dotendi-webhook-cle": secret, ...extra });

describe("routes et méthodes", () => {
  it("toute autre route, y compris les variantes des deux routes, est refusée (404) sans contacter l'amont", async () => {
    const n = recus.length;
    const chemins = ["/", "/signin", "/home/workflows", "/rest/login", "/rest/workflows", "/api/v1/workflows", "/healthz", "/metrics",
      "/webhook/dotendi/brief", "/webhook/dotendi/evenement", "/webhook-test/dotendi/commande", "/webhook-waiting/x", "/form/x",
      `${CMD}/`, `${CMD}?x=1`, `${CMD}#x`, "/WEBHOOK/dotendi/commande", "/webhook/dotendi/Commande", "/webhook%2Fdotendi%2Fcommande",
      "//webhook/dotendi/commande", "/webhook/dotendi/commande/../brief", "/webhook/dotendi/./commande", "/webhook\\dotendi\\commande",
      `${CMD};x`, `${CMD}%00`, `${STAT}/x`, "http://127.0.0.1:5678/webhook/dotendi/commande"];
    for (const c of chemins) {
      const r = await brut(c, { entetes: avec(SECRETS.commande) });
      assert.equal(r.code, 404, c);
      assert.equal(r.corps, '{"erreur":"introuvable"}', c);
    }
    assert.equal(recus.length, n, "aucune requête n'a atteint l'amont");
  });

  it("méthodes autres que POST : 405, sans contacter l'amont", async () => {
    const n = recus.length;
    for (const m of ["GET", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"]) {
      const r = await brut(CMD, { methode: m, entetes: avec(SECRETS.commande) });
      assert.equal(r.code, 405, m);
      assert.equal(r.entetes.allow, "POST");
    }
    assert.equal(recus.length, n);
  });
});

describe("authentification", () => {
  it("sans secret, mauvais secret, ou secret de l'autre route : 403 sans contacter l'amont", async () => {
    const n = recus.length;
    for (const [route, entetes] of [[CMD, {}], [CMD, avec("faux")], [CMD, avec(SECRETS.statut)], [CMD, avec(`${SECRETS.commande}x`)], [STAT, {}], [STAT, avec(SECRETS.commande)]] as const) {
      const r = await brut(route, { entetes });
      assert.equal(r.code, 403, `${route} ${JSON.stringify(entetes)}`);
      assert.equal(r.corps, '{"erreur":"accès refusé"}');
    }
    assert.equal(recus.length, n);
  });

  it("type de contenu et taille : 415 et 413 sans contacter l'amont", async () => {
    const n = recus.length;
    assert.equal((await brut(CMD, { entetes: avec(SECRETS.commande, { "content-type": "text/plain" }) })).code, 415);
    assert.equal((await brut(CMD, { entetes: avec(SECRETS.commande), corps: JSON.stringify({ x: "a".repeat(LIMITES.corpsOctets) }) })).code, 413);
    assert.equal(recus.length, n);
  });
});

describe("transmission", () => {
  it("requête valide : transmise avec les seuls en-têtes autorisés ; réponse débarrassée des en-têtes de l'amont", async () => {
    const r = await brut(CMD, { entetes: avec(SECRETS.commande, { cookie: "session=x", authorization: "Bearer y", "x-forwarded-for": "1.2.3.4", "x-n8n-api-key": "z" }), corps: '{"contrat":"dotendi.commande/1"}' });
    assert.equal(r.code, 201);
    assert.equal(r.corps, reponseAmont.corps);
    const a = recus.at(-1)!;
    assert.equal(a.url, CMD);
    assert.equal(a.methode, "POST");
    assert.equal(a.corps, '{"contrat":"dotendi.commande/1"}');
    assert.deepEqual(Object.keys(a.entetes).sort(), ["connection", "content-length", "content-type", "host", "x-dotendi-webhook-cle"]);
    assert.equal(r.entetes["set-cookie"], undefined);
    assert.equal(r.entetes["x-powered-by"], undefined);
    assert.equal(r.entetes["cache-control"], "no-store");
    assert.equal(r.entetes["x-content-type-options"], "nosniff");
  });

  it("code de l'amont transmis (ex. 404 du suivi)", async () => {
    reponseAmont = { code: 404, corps: '{"erreur":"commande introuvable"}' };
    const r = await brut(STAT, { entetes: avec(SECRETS.statut) });
    assert.deepEqual([r.code, r.corps], [404, '{"erreur":"commande introuvable"}']);
    reponseAmont = { code: 201, corps: '{"commandeId":"cmd-x","deja":false,"statut":"transmise"}' };
  });

  it("débit : 6e commande de la même IP dans la minute → 429 ; nouvelle minute → acceptée", async () => {
    const ip = "203.0.113.7";
    for (let i = 0; i < 5; i++) assert.equal((await brut(CMD, { ip, entetes: avec(SECRETS.commande) })).code, 201);
    assert.equal((await brut(CMD, { ip, entetes: avec(SECRETS.commande) })).code, 429);
    // Les essais de secret sont aussi comptés (limite avant authentification).
    assert.equal((await brut(CMD, { ip, entetes: avec("faux") })).code, 429);
    horloge += 61_000;
    assert.equal((await brut(CMD, { ip, entetes: avec(SECRETS.commande) })).code, 201);
  });

  it("journal : aucune valeur d'en-tête, aucun secret, aucun corps", () => {
    const t = JSON.stringify(journal);
    assert.ok(journal.length > 20);
    for (const interdit of [SECRETS.commande, SECRETS.statut, "Bearer", "session=x", "dotendi.commande/1", "203.0.113.7"]) assert.ok(!t.includes(interdit), interdit);
  });
});

describe("garde-fous de configuration", () => {
  it("refuse la production (5678), une cible non locale et des secrets identiques ou absents", () => {
    assert.throws(() => creerPasserelle({ secrets: SECRETS, cible: { host: "127.0.0.1", port: 5678 } }), /5678/);
    assert.throws(() => creerPasserelle({ secrets: SECRETS, cible: { host: "192.168.1.10", port: 5690 } }), /locale/);
    assert.throws(() => creerPasserelle({ secrets: { commande: "a", statut: "a" } }), /distincts/);
    assert.throws(() => creerPasserelle({ secrets: { commande: "a" } as unknown as { commande: string; statut: string } }), /distincts/);
  });

  it("amont injoignable : 502 générique", async () => {
    const p = creerPasserelle({ secrets: SECRETS, cible: { host: "127.0.0.1", port: 1 } });
    await new Promise<void>((r) => p.listen(0, "127.0.0.1", r));
    const r = await new Promise<{ code: number; corps: string }>((ok) => {
      const q = http.request({ host: "127.0.0.1", port: (p.address() as AddressInfo).port, method: "POST", path: CMD, headers: { "content-type": "application/json", "x-dotendi-webhook-cle": SECRETS.commande } }, (res) => {
        let c = ""; res.on("data", (m) => (c += m)).on("end", () => ok({ code: res.statusCode ?? 0, corps: c }));
      });
      q.end("{}");
    });
    p.close();
    assert.deepEqual(r, { code: 502, corps: '{"erreur":"service indisponible"}' });
  });
});
