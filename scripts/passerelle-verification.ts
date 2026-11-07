// Vérification de l'exposition des webhooks À TRAVERS la passerelle : en local (défaut, http://127.0.0.1:5700) ou depuis
// Internet (URL publique du tunnel). Routes bloquées, méthodes, secrets, contournements, puis une commande de test
// authentifiée et son suivi. Secrets lus hors Git, jamais affichés. Aucune commande réelle.
// Usage : node --no-warnings scripts/passerelle-verification.ts [URL de base]   (FONCTIONNEL=1 : commande complète, rendu réel)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const BASE = (process.argv[2] ?? "http://127.0.0.1:5700").replace(/\/$/, "");
const FONCTIONNEL = process.env.FONCTIONNEL === "1";
const S = JSON.parse(readFileSync(path.join("workspace", "orchestration", "n8n-test", "secrets-webhooks.json"), "utf8")) as { entete: string; commande: string; statut: string };
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const verifs: { id: string; ok: boolean; detail: string }[] = [];
const verifier = (id: string, ok: boolean, detail: string) => {
  verifs.push({ id, ok, detail });
  console.log(`${ok ? "OK   " : "ÉCHEC"} ${id} — ${detail}`);
};
const req = createRequire(path.join(process.env.APPDATA ?? "", "npm", "node_modules", "n8n", "package.json"));
const sqlite3 = req("sqlite3") as { Database: new (f: string, mode: number) => { get: (q: string, p: unknown[], cb: (e: Error | null, r: { n: number }) => void) => void; close: () => void }; OPEN_READONLY: number };
const executionsN8n = () => new Promise<number>((ok, ko) => {
  const db = new sqlite3.Database(path.join("workspace", "orchestration", "n8n-test", ".n8n", "database.sqlite"), sqlite3.OPEN_READONLY);
  // Seules les exécutions déclenchées par un webhook comptent : la surveillance (06) s'exécute seule toutes les 2 minutes.
  db.get("SELECT count(*) n FROM execution_entity WHERE mode = 'webhook'", [], (e, r) => { db.close(); if (e) ko(e); else ok(r.n); });
});
const appel = async (chemin: string, o: { methode?: string; cle?: string; corps?: unknown; type?: string } = {}) => {
  const methode = o.methode ?? "POST";
  const r = await fetch(`${BASE}${chemin}`, { method: methode, redirect: "manual", headers: { ...(o.type === undefined ? { "content-type": "application/json" } : { "content-type": o.type }), ...(o.cle ? { [S.entete]: o.cle } : {}) }, body: methode === "GET" || methode === "HEAD" ? undefined : JSON.stringify(o.corps ?? {}) });
  return { code: r.status, texte: await r.text(), entetes: r.headers };
};
const CMD = "/webhook/dotendi/commande";
const STAT = "/webhook/dotendi/commande-statut";
const commande = (parametres: Record<string, unknown>) => ({
  contrat: "dotendi.commande/1", client: { id: "test-socle", nom: "Client de test du socle" }, service: "motion-design",
  objectif: `[TEST EXPOSITION ${RUN}] Passerelle ${BASE.startsWith("http://127.") ? "locale" : "publique"}`, brief: "Commande de TEST de l'exposition des webhooks (aucun client réel).",
  parametres: { typeVideo: "accroche", styleId: "motion-kinetic-type", dureeSec: 5, format: "portrait", sousTexte: "MOBILE MONEY", medias: [], sons: true, ...parametres },
  cleIdempotence: `test-exposition-${RUN}`, test: true,
});

console.log(`Base testée : ${BASE}`);
const avant = await executionsN8n();

// 1. Tout ce qui n'est pas l'une des deux routes exactes : bloqué.
const bloquees = ["/", "/signin", "/home/workflows", "/rest/login", "/rest/settings", "/api/v1/workflows", "/healthz", "/metrics", "/assets/index.js",
  "/webhook/dotendi/brief", "/webhook/dotendi/evenement", "/webhook-test/dotendi/commande", "/webhook-waiting/1", "/form/x", "/mcp-server/http",
  `${CMD}/`, `${CMD}?x=1`, "/WEBHOOK/dotendi/commande", "/webhook%2Fdotendi%2Fcommande", "//webhook/dotendi/commande", "/webhook/dotendi/commande/../brief", "/webhook/dotendi/%2e%2e/brief"];
for (const c of bloquees) {
  const r = await appel(c, { cle: S.commande, corps: commande({ texte: "X" }) });
  verifier(`bloque ${c}`, r.code === 404 && r.texte === '{"erreur":"introuvable"}', `HTTP ${r.code}`);
}
for (const m of ["GET", "PUT", "DELETE", "OPTIONS"]) {
  const r = await appel(CMD, { methode: m, cle: S.commande });
  verifier(`methode ${m}`, r.code === 405, `HTTP ${r.code}`);
}
// 2. Secrets.
for (const [id, chemin, cle] of [["commande sans secret", CMD, undefined], ["commande mauvais secret", CMD, "0".repeat(48)], ["commande secret du statut", CMD, S.statut], ["statut sans secret", STAT, undefined], ["statut secret de commande", STAT, S.commande]] as const) {
  const r = await appel(chemin, { cle, corps: { commandeId: "cmd-inexistante" } });
  verifier(id, r.code === 403 && r.texte === '{"erreur":"accès refusé"}', `HTTP ${r.code}`);
}
verifier("type de contenu", (await appel(CMD, { cle: S.commande, type: "text/plain" })).code === 415, "text/plain refusé");
await new Promise((r) => setTimeout(r, 1500));
const apresRefus = await executionsN8n();
verifier("aucune execution n8n pour les refus", apresRefus === avant, `exécutions n8n déclenchées par webhook : ${avant} avant, ${apresRefus} après ${bloquees.length + 10} requêtes refusées`);

// 3. Commande authentifiée (sans texte : analysée par le manager, aucun rendu ; FONCTIONNEL=1 : commande complète).
const r = await appel(CMD, { cle: S.commande, corps: commande(FONCTIONNEL ? { texte: "PAYE EN UN CLIC" } : {}) });
const c = JSON.parse(r.texte) as { commandeId: string; statut: string };
verifier("commande authentifiee", r.code === 201 && /^cmd-/.test(c.commandeId) && r.entetes.get("cache-control") === "no-store" && !r.entetes.get("x-powered-by"), `HTTP ${r.code}, ${c.commandeId}, en-têtes ${[...r.entetes.keys()].join(",")}`);
const finals = FONCTIONNEL ? ["attente_validation", "bloquee", "a_completer", "refusee_par_manager"] : ["a_completer", "bloquee", "refusee_par_manager"];
let s = await appel(STAT, { cle: S.statut, corps: { commandeId: c.commandeId } });
const debut = Date.now();
while (!finals.includes(String(JSON.parse(s.texte).statut)) && Date.now() - debut < 300_000) {
  await new Promise((x) => setTimeout(x, 2000));
  s = await appel(STAT, { cle: S.statut, corps: { commandeId: c.commandeId } });
}
const suivi = JSON.parse(s.texte) as Record<string, unknown>;
verifier("suivi authentifie", s.code === 200 && finals.includes(String(suivi.statut)), `HTTP ${s.code}, statut ${suivi.statut} en ${Math.round((Date.now() - debut) / 1000)} s`);
verifier("suivi sans donnee interne", !/[A-Z]:\\|missionId|Users|workspace|decideur|occupant|\bm-\d{8}-|\bv-(resultat|livraison|blocage)-/.test(s.texte) && !s.texte.includes(S.commande) && !s.texte.includes(S.statut), `${s.texte.length} caractères, liste blanche`);

const reussis = verifs.filter((v) => v.ok).length;
mkdirSync(path.join("workspace", "orchestration"), { recursive: true });
const f = path.join("workspace", "orchestration", `rapport-passerelle-${BASE.startsWith("http://127.") ? "locale" : "publique"}-${RUN}.json`);
writeFileSync(f, JSON.stringify({ le: new Date().toISOString(), base: BASE, reussis, total: verifs.length, commandeTest: c.commandeId, suivi, verifs }, null, 1));
console.log(`\n${reussis}/${verifs.length} vérifications → ${f}`);
if (reussis !== verifs.length) process.exitCode = 1;
