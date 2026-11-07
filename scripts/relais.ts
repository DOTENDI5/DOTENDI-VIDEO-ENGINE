// Relais local DOTENDI ↔ Supabase de TEST : une passe toutes les 30 s, une seule instance (verrou), délai maximal par
// passe, bilan journalisé (sans secret). Projet Supabase de TEST uniquement (src/relais/config-test.ts) :
//   env/test/.env.test.local du site (par défaut), ou DOTENDI_SUPABASE_URL + DOTENDI_SUPABASE_CLE_SERVICE +
//   DOTENDI_ENVIRONNEMENT=test ; la production est refusée (URL ou clé).
//   DOTENDI_URL_SITE, DOTENDI_ADMIN_EMAILS (séparés par des virgules)
//   BREVO_CLE_API, BREVO_EXPEDITEUR (facultatifs : sans eux, les e-mails restent en attente)
// Usage : node --no-warnings scripts/relais.ts [--une-passe]
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { configurationRelais } from "../src/relais/config-test.ts";
import { depotSupabase } from "../src/relais/depot-supabase.ts";
import { lecteurN8n } from "../src/relais/n8n.ts";
import { expediteurBrevo } from "../src/relais/notifications.ts";
import { creerRelais, dotendiLocal } from "../src/relais/relais.ts";
import { prendreVerrou } from "../src/relais/verrou.ts";

const DOSSIER = path.join("workspace", "relais");
const VERROU = path.join(DOSSIER, ".verrou");
const JOURNAL = path.join(DOSSIER, "journal.jsonl");
const INTERVALLE_MS = 30_000;
const DELAI_PASSE_MS = 10 * 60_000;
const env = (k: string) => process.env[k]?.trim() || null;

const conf = configurationRelais(process.env);
if (!conf.ok) {
  console.error(`Relais refusé :\n  - ${conf.erreurs.join("\n  - ")}`);
  process.exit(2);
}
console.log(`Relais : projet Supabase de test ${conf.config.refProjet} (source : ${conf.config.source}).`);
mkdirSync(DOSSIER, { recursive: true });
// Une seule instance : verrou exclusif portant le PID ; repris aussitôt si son détenteur n'existe plus (arrêt brutal).
const verrou = prendreVerrou(VERROU);
if (!verrou) {
  console.error(`Un autre relais tourne déjà (${VERROU}).`);
  process.exit(3);
}
const liberer = verrou.liberer;
// Libéré à toute sortie normale ou signalée (Ctrl+C, arrêt, fermeture de la console Windows, erreur fatale).
process.on("exit", liberer);
for (const s of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"] as const) process.on(s, () => process.exit(0));
process.on("uncaughtException", (e) => { console.error(e); process.exit(1); });

const admins = (env("DOTENDI_ADMIN_EMAILS") ?? "").split(",").map((x) => x.trim()).filter(Boolean).map((email) => ({ userId: null, email, nom: "Administrateur HINAYA" }));
const brevo = env("BREVO_CLE_API") && env("BREVO_EXPEDITEUR") ? expediteurBrevo({ cleApi: env("BREVO_CLE_API")!, expediteur: { email: env("BREVO_EXPEDITEUR")!, nom: "HINAYA" } }) : null;
const relais = creerRelais({
  depot: depotSupabase({ url: conf.config.url, cleService: conf.config.cleService }),
  dotendi: await dotendiLocal(),
  administrateurs: admins,
  urlSite: env("DOTENDI_URL_SITE") ?? "",
  lireN8n: existsSync(path.join("workspace", "orchestration", "n8n-test", ".n8n", "database.sqlite")) ? lecteurN8n(path.join("workspace", "orchestration", "n8n-test", ".n8n")) : undefined,
  expediteur: brevo,
});

const unePasse = async () => {
  const debut = Date.now();
  // Le minuteur de délai maximal est TOUJOURS annulé en fin de passe : sinon il garde le processus en vie 10 min après
  // une passe de quelques secondes (constaté le 07/11 : « --une-passe » ne rendait la main qu'au bout de 10 min).
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const delai = new Promise<never>((_, ko) => { minuteur = setTimeout(() => ko(new Error(`passe interrompue après ${DELAI_PASSE_MS / 60_000} min`)), DELAI_PASSE_MS); });
  const bilan = await Promise.race([relais.passe(), delai])
    .catch((e) => ({ erreurs: [(e as Error).message] }))
    .finally(() => clearTimeout(minuteur));
  const ligne = { le: new Date().toISOString(), dureeMs: Date.now() - debut, ...bilan };
  appendFileSync(JOURNAL, `${JSON.stringify(ligne)}\n`, "utf8");
  // Rafraîchit le verrou (preuve de vie) ; le descripteur est refermé (sinon fuite à chaque passe, et verrou
  // non supprimable sous Windows tant qu'il reste ouvert).
  verrou.rafraichir(ligne.le);
  return ligne;
};

if (process.argv.includes("--une-passe")) {
  console.log(JSON.stringify(await unePasse(), null, 1));
  liberer();
} else {
  console.log(`Relais démarré (passe toutes les ${INTERVALLE_MS / 1000} s ; journal ${JOURNAL}).`);
  for (;;) {
    await unePasse();
    await new Promise((r) => setTimeout(r, INTERVALLE_MS));
  }
}
