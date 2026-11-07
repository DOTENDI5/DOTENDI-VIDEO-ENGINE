// Test d'intégration RÉEL de la chaîne Motion Design complète, via n8n (instance de test, port 5690) :
// commande → 08 ORCHESTRATOR → 09 Manager Motion Design → 10 Exécution (manager, worker cr-motion-design, contrôle)
// → validation humaine → livraison → clôture. Rendus réels (Chromium + FFmpeg locaux), aucune dépense, aucun appel payant.
// Données de test : client fictif « test-socle » (studio/clients/test-socle), fichiers dans workspace/productions/test-socle.
// Les décisions humaines de ce test sont prises par le script avec la clé humaine, au nom « test-e2e » (commandes de test
// uniquement) ; deux validations sont volontairement laissées en attente pour être décidées par une personne.
// Usage : node --no-warnings scripts/commandes-chaine-e2e.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { racineCommandes } from "../src/commandes/service.ts";
import { cles } from "../src/missions/acces.ts";
import { racineMissions } from "../src/missions/service.ts";

const N8N = process.env.N8N_URL ?? "http://127.0.0.1:5690";
const DOTENDI = process.env.DOTENDI_URL ?? "http://127.0.0.1:3000";
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const DECIDEUR = "test-e2e (script, commande de test)";
const debut = Date.now();
/** Scénarios à exécuter (ex. SCENARIOS=5,4) ; tous par défaut. */
const choisis = (process.env.SCENARIOS ?? "1,2,6,5,4").split(",").map((x) => x.trim());
const actif = (n: string) => choisis.includes(n);

type Verif = { scenario: string; id: string; ok: boolean; detail: string };
const verifs: Verif[] = [];
const preuves: Record<string, Record<string, unknown>> = {};
const verifier = (scenario: string, id: string, ok: boolean, detail: string) => {
  verifs.push({ scenario, id, ok, detail });
  console.log(`${ok ? "OK   " : "ÉCHEC"} [${scenario}] ${id} — ${detail}`);
};
const SECRETS = JSON.parse(readFileSync(path.join("workspace", "orchestration", "n8n-test", "secrets-webhooks.json"), "utf8")) as { entete: string; commande: string; statut: string };
/** En-tête d'authentification des webhooks du 08 (secret lu hors Git, jamais affiché). */
const authWebhook = (url: string): Record<string, string> => (url.endsWith("/webhook/dotendi/commande") ? { [SECRETS.entete]: SECRETS.commande } : url.endsWith("/webhook/dotendi/commande-statut") ? { [SECRETS.entete]: SECRETS.statut } : {});
const post = async (url: string, corps: unknown, entetes: Record<string, string> = {}) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...authWebhook(url), ...entetes }, body: JSON.stringify(corps) });
  return { status: r.status, json: (await r.json().catch(() => null)) as Record<string, unknown> | null };
};
type Suivi = { commandeId: string; statut: string; missionId: string | null; resultatManager: { decision: string; verifications: { id: string; ok: boolean; message: string }[]; manquants: string[]; capacite: { occupee: boolean; occupant: string | null } } | null; resultatProduction: { video: string | null; simule: boolean; tentatives: number; erreurs: { code: string; message: string }[]; controle: { decision: string; echecs: string[] } | null; validationEnAttente: { id: string; type: string; options: string[] } | null; decisions: { type: string; choix: string }[]; livraison: { fichier: string } | null } | null; evenements: string[] };
/**
 * Suivi : le webhook public (réponse réduite, M3) est appelé pour être exercé ; les vérifications détaillées du test
 * lisent la vue interne par l'API DOTENDI (clé de lecture, jamais exposée), au même instant.
 */
const suivi = async (id: string): Promise<Suivi> => {
  const pub = await post(`${N8N}/webhook/dotendi/commande-statut`, { commandeId: id });
  if (pub.status !== 200) throw new Error(`suivi public : HTTP ${pub.status}`);
  const r = await fetch(`${DOTENDI}/api/commandes/${id}`, { headers: { "x-dotendi-cle": cles().orchestrateur } });
  const d = ((await r.json()) as { data: { commande: Omit<Suivi, "commandeId" | "evenements"> & { id: string }; evenements: { type: string }[] } }).data;
  return { ...d.commande, commandeId: d.commande.id, evenements: d.evenements.map((e) => e.type) };
};
const attendre = async (id: string, condition: (s: Suivi) => boolean, delaiMs: number) => {
  const fin = Date.now() + delaiMs;
  let s = await suivi(id);
  while (!condition(s) && Date.now() < fin) {
    await new Promise((r) => setTimeout(r, 2000));
    s = await suivi(id);
  }
  return s;
};
const mission = (id: string) => JSON.parse(readFileSync(path.join(racineMissions(), id, "mission.json"), "utf8")) as { statut: string; etapes: { id: string; statut: string; tentatives: number; simule: boolean; erreurs: { code: string }[] }[]; validations: { id: string; type: string; statut: string; options: string[] }[]; livraison: { fichier: string } | null; archiveeLe: string | null };
const etape = (missionId: string, etapeId: string) => mission(missionId).etapes.find((e) => e.id === etapeId)!;
const decider = (missionId: string, validationId: string, choix: string, commentaire: string) =>
  post(`${DOTENDI}/api/missions/${missionId}/validations/${validationId}/decision`, { choix, commentaire, decideur: DECIDEUR }, { "x-dotendi-cle": cles().humain });
const commande = (cas: string, parametres: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
  contrat: "dotendi.commande/1", client: { id: "test-socle", nom: "Client de test du socle" }, service: "motion-design",
  objectif: `[TEST CHAINE ${RUN}] ${cas}`, brief: "Commande de test : soirée live au Café Oasis ce samedi, pour Instagram.",
  parametres: { typeVideo: "annonce d'événement", styleId: "motion-neon-glow", dureeSec: 6, format: "vertical", texte: "LIVE", sousTexte: "SAMEDI 21H", medias: [], sons: true, ...parametres },
  cleIdempotence: `test-chaine-${RUN}-${cas}`, test: true, origine: "e2e-chaine-n8n", ...extra,
});
const envoyer = async (scenario: string, corps: unknown) => {
  const r = await post(`${N8N}/webhook/dotendi/commande`, corps);
  const c = r.json as { commandeId: string; missionId: string; statut: string; deja: boolean };
  // La réponse publique ne donne plus l'identifiant de mission (M4) : le test le lit dans la commande enregistrée.
  const f = path.join(racineCommandes(), String(c?.commandeId), "commande.json");
  if (c?.commandeId && existsSync(f)) c.missionId = (JSON.parse(readFileSync(f, "utf8")) as { missionId: string }).missionId;
  preuves[scenario] = { commandeId: c?.commandeId, missionId: c?.missionId, reponseHttp: r.status };
  return { r, c };
};
const prouver = (scenario: string, s: Suivi) => Object.assign(preuves[scenario], { statut: s.statut, decisionManager: s.resultatManager?.decision ?? null, controle: s.resultatProduction?.controle ?? null, erreurs: s.resultatProduction?.erreurs ?? [], video: s.resultatProduction?.video ?? null, evenements: s.evenements });

for (const [nom, url] of [["DOTENDI", `${DOTENDI}/api/cerveaux`], ["n8n", `${N8N}/healthz`]]) if (!(await fetch(url).catch(() => null))) throw new Error(`${nom} injoignable (${url})`);

if (actif("1")) // ---------- 1. Commande valide → production réelle → contrôle → validation humaine → livraison → terminée ----------
{
  const S = "1-valide";
  const { r, c } = await envoyer(S, commande("valide", {}));
  verifier(S, "reception", r.status === 201 && c.statut === "transmise", `HTTP ${r.status}, ${c.commandeId}, statut ${c.statut}`);
  const s = await attendre(c.commandeId, (x) => ["attente_validation", "bloquee", "a_completer", "refusee_par_manager"].includes(x.statut), 300_000);
  const rm = s.resultatManager!;
  const profil = rm?.verifications.find((v) => v.id === "profil-client");
  verifier(S, "profil-client-applique", Boolean(profil?.ok && /appliqué : couleur fond = #0b0614.*typographie = Archivo/.test(profil.message)), profil?.message ?? "-");
  verifier(S, "manager-pret", rm?.decision === "pret", `décision ${rm?.decision}`);
  const p = s.resultatProduction;
  const prod = etape(c.missionId, "motion-design");
  verifier(S, "worker-declenche", prod.statut === "terminee" && prod.tentatives === 1 && prod.simule === false, `cr-motion-design : ${prod.statut}, ${prod.tentatives} tentative(s), simulé ${prod.simule}`);
  verifier(S, "rendu-recupere", Boolean(p?.video && existsSync(p.video) && p.simule === false), String(p?.video));
  verifier(S, "controle-qualite", p?.controle?.decision === "conforme", `décision ${p?.controle?.decision}, échecs ${JSON.stringify(p?.controle?.echecs)}`);
  verifier(S, "transmis-validation-humaine", s.statut === "attente_validation" && p?.validationEnAttente?.type === "resultat", `statut ${s.statut}, validation ${p?.validationEnAttente?.type} ${p?.validationEnAttente?.id}`);
  prouver(S, s);

  // 3. Même commande renvoyée : même commande, aucune seconde production.
  const S3 = "3-deja-envoyee";
  const b = await envoyer(S3, commande("valide", {}));
  verifier(S3, "idempotence", b.r.status === 200 && b.c.deja === true && b.c.commandeId === c.commandeId && b.c.missionId === c.missionId, `HTTP ${b.r.status}, deja=${b.c.deja}, ${b.c.commandeId}`);
  await new Promise((x) => setTimeout(x, 3000));
  verifier(S3, "aucune-double-production", etape(c.missionId, "motion-design").tentatives === 1 && !existsSync(path.join(racineMissions(), c.missionId, "etapes", "motion-design", "t2")), "1 seule tentative de production, aucun dossier t2");
  Object.assign(preuves[S3], { statut: (await suivi(c.commandeId)).statut });

  // 7. Validation humaine (décision prise par le script de test, clé humaine) puis livraison et clôture.
  const S7 = "7-validation-humaine";
  const n8nTente = await post(`${DOTENDI}/api/missions/${c.missionId}/validations/${p!.validationEnAttente!.id}/decision`, { choix: "approuver", commentaire: "tentative avec la clé de l'orchestrateur", decideur: "n8n" }, { "x-dotendi-cle": cles().orchestrateur });
  verifier(S7, "orchestrateur-ne-peut-pas-decider", n8nTente.status === 403, `HTTP ${n8nTente.status}`);
  const d1 = await decider(c.missionId, p!.validationEnAttente!.id, "approuver", "Commande de test : rendu visionné par le script de test.");
  verifier(S7, "decision-resultat", d1.status === 200, `approuver → HTTP ${d1.status}`);
  const s2 = await attendre(c.commandeId, (x) => x.resultatProduction?.validationEnAttente?.type === "livraison", 60_000);
  const vLiv = s2.resultatProduction?.validationEnAttente;
  verifier(S7, "validation-livraison-proposee", vLiv?.type === "livraison" && vLiv.options.includes("livrer"), `options ${JSON.stringify(vLiv?.options)}`);
  const d2 = await decider(c.missionId, vLiv!.id, "livrer", "Commande de test : livraison locale.");
  verifier(S7, "decision-livraison", d2.status === 200, `livrer → HTTP ${d2.status}`);
  preuves[S7] = { commandeId: c.commandeId, missionId: c.missionId, decisions: ["approuver", "livrer"], decideur: DECIDEUR, refusOrchestrateur: n8nTente.status };

  // 8. Commande terminée : livrée, clôturée et archivée par n8n (02 → 05) après la décision.
  const S8 = "8-terminee";
  const s3 = await attendre(c.commandeId, (x) => x.statut === "terminee", 90_000);
  const m = mission(c.missionId);
  verifier(S8, "commande-terminee", s3.statut === "terminee", `statut ${s3.statut}`);
  verifier(S8, "livraison-fichier", Boolean(m.livraison && existsSync(m.livraison.fichier)), String(m.livraison?.fichier));
  verifier(S8, "mission-archivee", Boolean(m.archiveeLe) && existsSync(path.join(racineMissions(), c.missionId, "synthese.json")), `archivée le ${m.archiveeLe}`);
  preuves[S8] = { commandeId: c.commandeId, missionId: c.missionId, statut: s3.statut, livraison: m.livraison?.fichier, evenements: s3.evenements };
}

if (actif("2")) // ---------- 2. Commande incomplète : aucune production, blocage humain ----------
{
  const S = "2-incomplete";
  const { c } = await envoyer(S, commande("incomplete", { texte: undefined }));
  const s = await attendre(c.commandeId, (x) => x.statut === "a_completer", 60_000);
  const m = mission(c.missionId);
  const v = m.validations.find((x) => x.statut === "en_attente");
  verifier(S, "a-completer", s.statut === "a_completer" && /Texte principal absent/.test(s.resultatManager?.manquants.join(" ") ?? ""), `statut ${s.statut}, manquants ${JSON.stringify(s.resultatManager?.manquants)}`);
  verifier(S, "aucune-production", etape(c.missionId, "motion-design").tentatives === 0, "worker jamais déclenché (0 tentative)");
  verifier(S, "blocage-humain", m.statut === "bloquee" && v?.type === "blocage" && JSON.stringify(v.options) === '["abandonner"]', `mission ${m.statut}, validation ${v?.type} ${JSON.stringify(v?.options)}`);
  prouver(S, s);
}

if (actif("6")) // ---------- 6. Échec du contrôle qualité : texte trop long pour le style → validation humaine avec l'échec ----------
{
  const S = "6-echec-controle";
  const { c } = await envoyer(S, commande("echec-controle", { texte: "LIVE CE SAMEDI AU CAFE OASIS AVEC TOUS NOS ARTISTES INVITES" }));
  const s = await attendre(c.commandeId, (x) => ["attente_validation", "bloquee"].includes(x.statut), 300_000);
  const q = s.resultatProduction?.controle;
  verifier(S, "controle-a-corriger", q?.decision === "a_corriger" && q.echecs.includes("lisibilite"), `décision ${q?.decision}, échecs ${JSON.stringify(q?.echecs)}`);
  verifier(S, "pas-de-relance-inutile", etape(c.missionId, "motion-design").tentatives === 1, "cerveau déterministe : correction automatique écartée, 1 seul rendu");
  verifier(S, "decision-humaine-demandee", s.statut === "attente_validation" && s.resultatProduction?.validationEnAttente?.type === "resultat", `statut ${s.statut} (laissée en attente pour une personne)`);
  prouver(S, s);
}

if (actif("5")) // ---------- 5. Fichier local dans une commande publique : refusé à la réception (sécurité M5) ----------
{
  // L'erreur de production réelle (fond vidéo corrompu, 3 tentatives) est prouvée par la passe du 05/11 à 02:08 ; depuis la
  // sécurisation, une commande reçue par le webhook ne peut plus désigner un fichier local : elle est refusée avant tout traitement.
  const S = "5-fichier-local-refuse";
  const r = await post(`${N8N}/webhook/dotendi/commande`, commande("fichier-local", { medias: [{ type: "video", chemin: "workspace/productions/test-socle/fond-corrompu.mp4" }] }));
  verifier(S, "refus-a-la-reception", r.status === 400 && /fichier local/.test(String(r.json?.erreur)), `HTTP ${r.status} « ${String(r.json?.erreur).slice(0, 100)} »`);
  preuves[S] = { reponseHttp: r.status, erreur: r.json?.erreur };
}

if (actif("4")) // ---------- 4. Worker indisponible : ressource « rendu » occupée → réservation refusée, reprise par la surveillance ----------
{
  const S = "4-worker-indisponible";
  const f = path.join(racineMissions(), ".ressources", "rendu.json");
  const actuel = existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as { jusqua: string }) : null;
  if (actuel && Date.parse(actuel.jusqua) > Date.now()) throw new Error("Ressource « rendu » réellement occupée : test reporté.");
  mkdirSync(path.dirname(f), { recursive: true });
  const jusqua = new Date(Date.now() + 45_000).toISOString();
  writeFileSync(f, JSON.stringify({ missionId: "test-occupation-rendu", etapeId: "occupation", jeton: `test-socle-occupation-${RUN}`, jusqua }));
  const { c } = await envoyer(S, commande("worker-occupe", {}));
  const s = await attendre(c.commandeId, (x) => x.resultatManager !== null, 60_000);
  verifier(S, "manager-voit-occupation", s.resultatManager?.capacite.occupee === true && s.resultatManager.capacite.occupant === "test-occupation-rendu/occupation", `capacité : ${JSON.stringify(s.resultatManager?.capacite)}`);
  await new Promise((x) => setTimeout(x, 8000));
  verifier(S, "production-refusee-pendant-occupation", etape(c.missionId, "motion-design").tentatives === 0, "réservation refusée (409) : 0 tentative, aucune double exécution");
  const fin = await attendre(c.commandeId, (x) => ["attente_validation", "bloquee"].includes(x.statut), 420_000);
  verifier(S, "reprise-automatique", fin.statut === "attente_validation" && etape(c.missionId, "motion-design").tentatives === 1, `après libération, reprise par la surveillance (06) : statut ${fin.statut}`);
  Object.assign(prouver(S, fin), { occupationJusqua: jusqua });
}

const reussis = verifs.filter((v) => v.ok).length;
const rapport = { le: new Date().toISOString(), run: RUN, dureeSec: Math.round((Date.now() - debut) / 1000), reussis, total: verifs.length, couts: "0 $ (rendus locaux, aucun appel payant)", preuves, verifs };
mkdirSync(path.join("workspace", "orchestration"), { recursive: true });
const fichier = path.join("workspace", "orchestration", `rapport-chaine-${RUN}-s${choisis.join("")}.json`);
writeFileSync(fichier, JSON.stringify(rapport, null, 1));
console.log(`\n${reussis}/${verifs.length} vérifications en ${rapport.dureeSec} s → ${fichier}`);
if (reussis !== verifs.length) process.exitCode = 1;
void racineCommandes;
