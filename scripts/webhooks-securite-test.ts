// Preuves de protection des webhooks du workflow 08 (instance n8n de TEST, en local) : authentification par en-tête,
// refus AVANT toute exécution, secrets distincts par webhook, réponses sans données internes, origine imposée.
// Les secrets sont lus dans workspace/orchestration/n8n-test/secrets-webhooks.json (hors Git) et JAMAIS affichés.
// Usage : node --no-warnings scripts/webhooks-securite-test.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { listeCommandes } from "../src/commandes/service.ts";

const N8N = process.env.N8N_URL ?? "http://127.0.0.1:5690";
const DOSSIER_N8N = "workspace/orchestration/n8n-test";
const S = JSON.parse(readFileSync(path.join(DOSSIER_N8N, "secrets-webhooks.json"), "utf8")) as { entete: string; commande: string; statut: string };
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const verifs: { id: string; ok: boolean; detail: string }[] = [];
const verifier = (id: string, ok: boolean, detail: string) => {
  verifs.push({ id, ok, detail });
  console.log(`${ok ? "OK   " : "ÉCHEC"} ${id} — ${detail}`);
};

/** Nombre d'exécutions enregistrées par n8n pour le workflow 08 (lecture seule de sa base). */
const req = createRequire(path.join(process.env.APPDATA ?? "", "npm", "node_modules", "n8n", "package.json"));
const sqlite3 = req("sqlite3") as { Database: new (f: string, mode: number) => { get: (q: string, p: unknown[], cb: (e: Error | null, r: { n: number }) => void) => void; close: () => void }; OPEN_READONLY: number };
const executions08 = () => new Promise<number>((ok, ko) => {
  const db = new sqlite3.Database(path.join(DOSSIER_N8N, ".n8n", "database.sqlite"), sqlite3.OPEN_READONLY);
  db.get("SELECT count(*) n FROM execution_entity WHERE workflowId = ?", ["DtdCommandes0001"], (e, r) => { db.close(); if (e) ko(e); else ok(r.n); });
});
const appel = async (chemin: string, corps: unknown, cle?: string) => {
  const r = await fetch(`${N8N}${chemin}`, { method: "POST", headers: { "Content-Type": "application/json", ...(cle === undefined ? {} : { [S.entete]: cle }) }, body: JSON.stringify(corps) });
  const texte = await r.text();
  return { status: r.status, texte, json: (() => { try { return JSON.parse(texte) as Record<string, unknown>; } catch { return null; } })() };
};
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const commande = (extra: Record<string, unknown> = {}) => ({
  contrat: "dotendi.commande/1", client: { id: "test-socle", nom: "Client de test du socle" }, service: "motion-design",
  objectif: `[TEST SECURITE ${RUN}] Webhook protégé`, brief: "Commande de TEST de sécurité des webhooks (aucun client réel).",
  parametres: { typeVideo: "accroche", styleId: "motion-kinetic-type", dureeSec: 5, format: "portrait", texte: "PAYE EN UN CLIC", sousTexte: "MOBILE MONEY", medias: [], sons: true },
  cleIdempotence: `test-securite-${RUN}`, test: true, origine: "test-securite", ...extra,
});
/** Motifs qui ne doivent jamais sortir d'une réponse publique. */
const FUITES = [/[A-Z]:\\/i, /\\\\/, /Users/i, /missionId/, /\bm-\d{8}-/, /\bv-(resultat|livraison|blocage)-/, /jeton/i, /decideur/i, /occupant/i, /workspace/i, new RegExp(S.commande), new RegExp(S.statut)];
const fuites = (t: string) => FUITES.filter((m) => m.test(t)).map(String);

const CMD = "/webhook/dotendi/commande";
const STAT = "/webhook/dotendi/commande-statut";
const faux = "0".repeat(48);

// 1–4. Refus sans ou avec mauvais secret, et secret de l'autre webhook : 403, aucune exécution, aucune commande.
const avantExec = await executions08();
const avantCmd = listeCommandes().length;
const refus = [
  ["commande-sans-entete", await appel(CMD, commande())],
  ["commande-mauvais-secret", await appel(CMD, commande(), faux)],
  ["commande-avec-secret-du-statut", await appel(CMD, commande(), S.statut)],
  ["statut-sans-entete", await appel(STAT, { commandeId: "cmd-inexistante" })],
  ["statut-mauvais-secret", await appel(STAT, { commandeId: "cmd-inexistante" }, faux)],
  ["statut-avec-secret-commande", await appel(STAT, { commandeId: "cmd-inexistante" }, S.commande)],
] as const;
for (const [id, r] of refus) verifier(id, r.status === 403 && !fuites(r.texte).length, `HTTP ${r.status} « ${r.texte.slice(0, 60)} »`);
await pause(2000);
verifier("refus-sans-execution", (await executions08()) === avantExec, `exécutions du 08 : ${avantExec} avant, ${await executions08()} après les 6 refus`);
verifier("refus-sans-commande", listeCommandes().length === avantCmd, `commandes enregistrées : ${avantCmd} avant, ${listeCommandes().length} après`);

// 5. Fichier local dans une commande publique : refusé (400), sans commande créée.
const media = await appel(CMD, commande({ cleIdempotence: `test-securite-${RUN}-media`, parametres: { ...commande().parametres, medias: [{ type: "video", chemin: "workspace/productions/test-socle/fond-corrompu.mp4" }] } }), S.commande);
verifier("media-local-refuse", media.status === 400 && /fichier local/.test(String(media.json?.erreur)) && listeCommandes().length === avantCmd && !fuites(media.texte).length, `HTTP ${media.status} « ${String(media.json?.erreur).slice(0, 90)} »`);

// 6. Commande authentifiée : acceptée, réponse réduite, origine imposée à « site-public ».
const ok = await appel(CMD, commande(), S.commande);
const cles = Object.keys(ok.json ?? {}).sort().join(",");
verifier("commande-authentifiee", ok.status === 201 && cles === "commandeId,deja,statut" && !fuites(ok.texte).length, `HTTP ${ok.status}, champs ${cles}`);
const id = String(ok.json?.commandeId);
const enregistree = JSON.parse(readFileSync(path.join("workspace", "commandes", id, "commande.json"), "utf8")) as { origine: string; test: boolean };
verifier("origine-imposee", enregistree.origine === "site-public" && enregistree.test === true, `origine envoyée « test-securite », enregistrée « ${enregistree.origine} »`);

// 7. Suivi authentifié : liste blanche, aucune donnée interne, même quand le rendu existe.
let suivi = await appel(STAT, { commandeId: id }, S.statut);
for (let i = 0; i < 90 && !["attente_validation", "bloquee", "a_completer", "refusee_par_manager"].includes(String(suivi.json?.statut)); i++) {
  await pause(2000);
  suivi = await appel(STAT, { commandeId: id }, S.statut);
}
const champs = Object.keys(suivi.json ?? {}).sort().join(",");
verifier("statut-authentifie", suivi.status === 200 && champs === "commandeId,creeLe,evenements,majLe,manager,production,service,statut,test", `HTTP ${suivi.status}, statut ${suivi.json?.statut}, champs ${champs}`);
verifier("statut-sans-donnee-interne", !fuites(suivi.texte).length, fuites(suivi.texte).length ? `fuites : ${fuites(suivi.texte).join(" ")}` : `aucun chemin, identifiant interne, décideur ni secret dans ${suivi.texte.length} caractères`);
const inconnue = await appel(STAT, { commandeId: "cmd-inexistante" }, S.statut);
verifier("statut-inconnu", inconnue.status === 404 && !fuites(inconnue.texte).length, `HTTP ${inconnue.status} « ${inconnue.texte} »`);

const reussis = verifs.filter((v) => v.ok).length;
mkdirSync(path.join("workspace", "orchestration"), { recursive: true });
const f = path.join("workspace", "orchestration", `rapport-securite-webhooks-${RUN}.json`);
writeFileSync(f, JSON.stringify({ le: new Date().toISOString(), run: RUN, reussis, total: verifs.length, commandeTest: id, suivi: suivi.json, verifs }, null, 1));
console.log(`\n${reussis}/${verifs.length} vérifications → ${f}`);
if (reussis !== verifs.length) process.exitCode = 1;
void existsSync;
