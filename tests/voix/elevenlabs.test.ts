import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { ErreurElevenLabs, abonnement, classerErreur, clePresente, estimer, expurger, listeVoix, modeles, synthetiser } from "../../src/voix/elevenlabs.ts";

// Faux serveur ElevenLabs local : aucune requête ne sort de la machine, aucune clé réelle n'est utilisée.
const FAUSSE_CLE = "sk_faussecle0123456789abcdef";
type Reponse = { status: number; corps: string; attente?: number };
let scenario: Reponse[] = [];
const recues: { methode: string; url: string; cle: string | undefined; corps: string }[] = [];

const serveur = createServer((req: IncomingMessage, res: ServerResponse) => {
  let corps = "";
  req.on("data", (d) => (corps += d));
  req.on("end", () => {
    recues.push({ methode: req.method ?? "", url: req.url ?? "", cle: req.headers["xi-api-key"] as string | undefined, corps });
    const r = scenario.shift() ?? { status: 500, corps: "{}" };
    setTimeout(() => {
      if (res.destroyed) return;
      res.writeHead(r.status, { "Content-Type": "application/json", "request-id": "req-test" });
      res.end(r.corps);
    }, r.attente ?? 0);
  });
});

before(async () => {
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  process.env.ELEVENLABS_BASE_URL = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
  process.env.ELEVENLABS_API_KEY = FAUSSE_CLE;
});
after(() => {
  serveur.closeAllConnections();
  serveur.close();
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_BASE_URL;
});

const prepare = (...r: Reponse[]) => {
  scenario = r;
  recues.length = 0;
};
const echoue = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    assert.ok(e instanceof ErreurElevenLabs, `ErreurElevenLabs attendue, reçu ${String(e)}`);
    return e;
  }
  assert.fail("une erreur était attendue");
};

const ABONNEMENT = JSON.stringify({ tier: "starter", status: "active", character_count: 1000, character_limit: 30000, next_character_count_reset_unix: 1_800_000_000 });

test("clé absente : aucun appel réseau, erreur E_CLE_ABSENTE", async () => {
  prepare();
  delete process.env.ELEVENLABS_API_KEY;
  try {
    assert.equal(clePresente(), false);
    const e = await echoue(abonnement());
    assert.equal(e.code, "E_CLE_ABSENTE");
    assert.equal(recues.length, 0);
  } finally {
    process.env.ELEVENLABS_API_KEY = FAUSSE_CLE;
  }
});

test("lecture réussie : en-tête xi-api-key envoyé, réponse lue", async () => {
  prepare({ status: 200, corps: ABONNEMENT });
  const ab = await abonnement();
  assert.equal(ab.tier, "starter");
  assert.equal(recues[0].url, "/v1/user/subscription");
  assert.equal(recues[0].cle, FAUSSE_CLE);
});

test("401 : E_AUTH sans nouvelle tentative, clé expurgée du message", async () => {
  prepare({ status: 401, corps: JSON.stringify({ detail: { status: "invalid_api_key", message: `Invalid API key ${FAUSSE_CLE}` } }) });
  const e = await echoue(abonnement());
  assert.equal(e.code, "E_AUTH");
  assert.equal(e.http, 401);
  assert.equal(recues.length, 1);
  assert.ok(!e.message.includes(FAUSSE_CLE));
  assert.match(e.message, /\[clé masquée\]/);
});

test("401 avec quota dépassé et 402 : E_QUOTA", async () => {
  prepare({ status: 401, corps: JSON.stringify({ detail: { status: "quota_exceeded", message: "This request exceeds your quota." } }) });
  assert.equal((await echoue(abonnement())).code, "E_QUOTA");
  prepare({ status: 402, corps: "Payment Required" });
  assert.equal((await echoue(abonnement())).code, "E_QUOTA");
});

test("403 : E_PERMISSION", async () => {
  prepare({ status: 403, corps: JSON.stringify({ detail: "missing_permissions" }) });
  const e = await echoue(listeVoix());
  assert.equal(e.code, "E_PERMISSION");
});

test("429 puis 200 : lecture réessayée et réussie", async () => {
  prepare({ status: 429, corps: "{}" }, { status: 200, corps: JSON.stringify({ voices: [{ voice_id: "v1", name: "Voix" }] }) });
  const v = await listeVoix();
  assert.equal(v.length, 1);
  assert.equal(recues.length, 2);
});

test("5xx répétés : E_INDISPONIBLE après 3 tentatives", async () => {
  prepare({ status: 503, corps: "{}" }, { status: 500, corps: "{}" }, { status: 502, corps: "{}" });
  const e = await echoue(modeles());
  assert.equal(e.code, "E_INDISPONIBLE");
  assert.equal(e.reessayable, true);
  assert.equal(recues.length, 3);
});

test("délai dépassé : E_DELAI", async () => {
  prepare({ status: 200, corps: ABONNEMENT, attente: 400 });
  const e = await echoue(abonnement({ delaiMs: 80, tentatives: 1 }));
  assert.equal(e.code, "E_DELAI");
});

test("réseau injoignable : E_RESEAU", async () => {
  const base = process.env.ELEVENLABS_BASE_URL;
  process.env.ELEVENLABS_BASE_URL = "http://127.0.0.1:1";
  try {
    assert.equal((await echoue(abonnement({ tentatives: 1 }))).code, "E_RESEAU");
  } finally {
    process.env.ELEVENLABS_BASE_URL = base;
  }
});

test("réponse non JSON : E_REPONSE", async () => {
  prepare({ status: 200, corps: "<html>proxy</html>" });
  assert.equal((await echoue(abonnement())).code, "E_REPONSE");
});

test("autre 4xx : E_REQUETE", () => {
  assert.equal(classerErreur(422, JSON.stringify({ detail: { status: "invalid", message: "bad text" } })).code, "E_REQUETE");
});

test("expurger : masque toute chaîne sk_… et tronque", () => {
  assert.equal(expurger("clé sk_ABCDEFGH12345678 fin"), "clé [clé masquée] fin");
  assert.equal(expurger("x".repeat(900)).length, 500);
});

test("synthèse : refusée sans autorisation humaine, rien n'est envoyé", async () => {
  prepare();
  const d = { voiceId: "v1", texte: "Bonjour.", modelId: "eleven_v4" };
  assert.equal((await echoue(synthetiser(d, null))).code, "E_NON_AUTORISE");
  assert.equal((await echoue(synthetiser(d, { par: "", le: "2026-11-03", budgetCaracteres: 100 }))).code, "E_NON_AUTORISE");
  assert.equal((await echoue(synthetiser(d, { par: "proprietaire", le: "2026-11-03", budgetCaracteres: 3 }))).code, "E_NON_AUTORISE");
  assert.equal(recues.length, 0);
});

test("synthèse autorisée : une seule tentative même sur 500 (pas de double facturation)", async () => {
  prepare({ status: 500, corps: "{}" }, { status: 200, corps: "{}" });
  const e = await echoue(synthetiser({ voiceId: "v1", texte: "Bonjour.", modelId: "eleven_v4" }, { par: "proprietaire", le: "2026-11-03", budgetCaracteres: 100 }));
  assert.equal(e.code, "E_INDISPONIBLE");
  assert.equal(recues.length, 1);
});

test("synthèse autorisée : audio décodé, alignement et identifiant de requête", async () => {
  const alignment = { characters: ["B"], character_start_times_seconds: [0], character_end_times_seconds: [0.1] };
  prepare({ status: 200, corps: JSON.stringify({ audio_base64: Buffer.from("ID3audio").toString("base64"), alignment }) });
  const r = await synthetiser({ voiceId: "v 1", texte: "Bonjour.", modelId: "eleven_v4", languageCode: "fr", stability: 0.5 }, { par: "proprietaire", le: "2026-11-03", budgetCaracteres: 100 });
  assert.equal(Buffer.from(r.audio).toString(), "ID3audio");
  assert.deepEqual(r.alignement, alignment);
  assert.equal(r.requestId, "req-test");
  assert.equal(recues[0].url, "/v1/text-to-speech/v%201/with-timestamps?output_format=mp3_44100_128");
  assert.deepEqual(JSON.parse(recues[0].corps), { text: "Bonjour.", model_id: "eleven_v4", language_code: "fr", voice_settings: { stability: 0.5 } });
});

test("estimation : caractères × multiplicateur × remise, comparée au solde", () => {
  const m = { model_id: "eleven_v4", model_rates: { character_cost_multiplier: 1, cost_discount_multiplier: 0.5 }, maximum_text_length_per_request: 5000 };
  const ab = { tier: "starter", status: "active", character_count: 29_990, character_limit: 30_000, next_character_count_reset_unix: null };
  const e = estimer("Bonjour, voici ma voix. Est-elle adaptée à votre vidéo ?", m, ab);
  assert.equal(e.caracteres, 56);
  assert.equal(e.creditsEstimes, 28);
  assert.equal(e.soldeRestant, 10);
  assert.equal(e.suffisant, false);
  assert.equal(estimer("x", undefined).creditsEstimes, null);
});
