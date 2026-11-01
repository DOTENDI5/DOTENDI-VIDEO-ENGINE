// Test d'intégration RÉEL : n8n (workflows importés et publiés) + API DOTENDI en marche. Le script joue le client
// (brief au webhook n8n) et l'humain (décisions avec la clé humaine) ; tout le reste est fait par n8n et les cerveaux.
// Les cerveaux LLM sont rejoués (fixtures) faute de moteur LLM autorisé ; production et contrôle vidéo sont réels.
// Usage : N8N_URL=http://127.0.0.1:5690 node --no-warnings scripts/missions-e2e.ts [nominal,pannes,indisponible,delai,double]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cles } from "../src/missions/acces.ts";
import { verifierResultat } from "../src/missions/contrats.ts";
import { racineMissions } from "../src/missions/service.ts";
import type { Mission } from "../src/missions/modele.ts";

const URL_DOTENDI = process.env.DOTENDI_URL ?? "http://127.0.0.1:3000";
const URL_N8N = process.env.N8N_URL ?? "http://127.0.0.1:5678";
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const FIX = path.resolve("tests/missions/fixtures");
const choix = (process.argv[2] ?? "nominal,pannes,indisponible,delai,double").split(",");

type Verif = { scenario: string; point: string; ok: boolean; preuve: string };
const verifs: Verif[] = [];
const verifier = (scenario: string, point: string, ok: boolean, preuve: string) => {
  verifs.push({ scenario, point, ok, preuve });
  console.log(`${ok ? "OK  " : "ÉCHEC"} [${scenario}] ${point} — ${preuve}`);
};

const api = async (method: string, chemin: string, role: "orchestrateur" | "humain", body?: unknown) => {
  const r = await fetch(`${URL_DOTENDI}${chemin}`, { method, headers: { "Content-Type": "application/json", "x-dotendi-cle": cles()[role] }, body: body === undefined ? undefined : JSON.stringify(body) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- réponses JSON de l'API inspectées librement par le test
  return { status: r.status, j: (await r.json()) as { ok: boolean; data?: any; error?: string } };
};
const mission = async (id: string) => (await api("GET", `/api/missions/${id}`, "orchestrateur")).j.data.mission as Mission;
const evenements = async (id: string) => (await api("GET", `/api/missions/${id}/evenements`, "orchestrateur")).j.data as { le: string; type: string; acteur: string; details: Record<string, string> }[];
const attendre = async (id: string, cond: (m: Mission) => boolean, quoi: string, maxSec = 300) => {
  const debut = Date.now();
  for (;;) {
    const m = await mission(id);
    if (cond(m)) return m;
    if (Date.now() - debut > maxSec * 1000) throw new Error(`Délai dépassé en attendant « ${quoi} » (statut ${m.statut})`);
    await new Promise((r) => setTimeout(r, 3000));
  }
};
const enAttente = (m: Mission, type: string) => m.validations.find((v) => v.statut === "en_attente" && v.type === type);
const decider = (id: string, vid: string, choixH: string, commentaire = "", cible: string | null = null, role: "humain" | "orchestrateur" = "humain") =>
  api("POST", `/api/missions/${id}/validations/${vid}/decision`, role, { choix: choixH, commentaire, cible, decideur: "test-e2e" });
const brief = (nom: string, source: string | null, extra: Record<string, unknown> = {}) => ({
  typeProduction: "motion-preset", objectif: `E2E ${nom}`, cleIdempotence: `e2e-${RUN}-${nom}`,
  demande: "Une vidéo courte de recette pour notre page Facebook : le bissap glacé à la maison, avec notre nom à la fin.",
  references: ["workspace/creatif/test-e2e-yaar-bissap"],
  executeurs: source ? Object.fromEntries(["cr-stratege", "cr-scenariste", "cr-directeur-motion"].map((c) => [c, { type: "fixture", source }])) : {},
  ...extra,
});
const envoyer = async (b: unknown) => {
  const r = await fetch(`${URL_N8N}/webhook/dotendi/brief`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  return { status: r.status, j: (await r.json()) as { missionId: string; deja: boolean; statut: string } };
};
const tentatives = (m: Mission) => Object.fromEntries(m.etapes.map((e) => [e.id, e.tentatives]));

// ---------- Scénario nominal : les 11 points ----------
const nominal = async () => {
  const S = "nominal";
  const r = await envoyer(brief(S, path.join(FIX, "yaar-bissap")));
  const id = r.j.missionId;
  verifier(S, "1. mission enregistrée", r.status === 201 && Boolean(id), `HTTP ${r.status}, ${id}`);
  let m = await attendre(id, (x) => Boolean(enAttente(x, "brief")), "porte brief");
  verifier(S, "2. brief analysé", m.etapes[0].statut === "terminee", `stratégie ${m.etapes[0].statut}, sortie : brief + ${(m.etapes[0].sortie as { ambiguites: string[] }).ambiguites.length} ambiguïté(s)`);
  verifier(S, "3. cerveaux sélectionnés selon le plan", m.etapes.map((e) => e.cerveau).join(",") === "cr-stratege,cr-scenariste,cr-directeur-motion,cr-controle-creatif,cr-production,cr-controle-creatif", m.etapes.map((e) => `${e.id}→${e.cerveau}`).join(" "));
  verifier(S, "8a. validation humaine demandée au bon moment (brief incomplet)", m.statut === "a_clarifier" && m.etapes.slice(1).every((e) => e.tentatives === 0), `statut ${m.statut}, éléments : ${enAttente(m, "brief")!.elements.join(" ; ")}`);
  const refus = await decider(id, enAttente(m, "brief")!.id, "approuver", "", null, "orchestrateur");
  verifier(S, "garde-fou : l'orchestrateur ne peut pas valider", refus.status === 403, `HTTP ${refus.status} : ${refus.j.error}`);
  await decider(id, enAttente(m, "brief")!.id, "approuver", "Manquants connus, test.");
  m = await attendre(id, (x) => Boolean(enAttente(x, "orientation")), "porte orientation");
  const ev = await evenements(id);
  const reserve = (e: string) => ev.find((x) => x.type === "etape_reservee" && x.details.etapeId === e)!;
  const fin = (e: string) => ev.find((x) => x.type === "etape_terminee" && x.details.etapeId === e)!;
  verifier(S, "4. tâches distribuées par n8n", ev.filter((x) => x.type === "etape_reservee" && x.acteur === "n8n").length >= 4, `${ev.filter((x) => x.type === "etape_reservee").length} réservations`);
  const parallele = reserve("direction-motion").le < fin("controle-script").le && reserve("controle-script").le < fin("direction-motion").le;
  const tache = (e: string) => JSON.parse(readFileSync(path.join(racineMissions(), id, "etapes", e, "t1", "tache.json"), "utf8"));
  verifier(S, "5. cerveaux indépendants (entrées minimales, exécution parallèle)", parallele && Object.keys(tache("scenario").entree).join() === "brief", `scénario reçoit {${Object.keys(tache("scenario").entree)}} ; direction-motion et contrôle-script se chevauchent : ${parallele}`);
  await decider(id, enAttente(m, "orientation")!.id, "approuver", "Orientation validée (test).");
  m = await attendre(id, (x) => Boolean(enAttente(x, "resultat")), "porte résultat (rendu réel)", 600);
  const qc = m.etapes.find((e) => e.id === "controle-video")!.sortie as { controles: { id: string; ok: boolean; message: string }[] };
  verifier(S, "7. contrôle qualité exécuté (mesures indépendantes)", qc.controles.length >= 5 && qc.controles.every((c) => c.ok), qc.controles.map((c) => `${c.id}:${c.message}`).join(" | "));
  await decider(id, enAttente(m, "resultat")!.id, "corriger", "Rythme plus posé.", "direction-motion");
  m = await attendre(id, (x) => Boolean(enAttente(x, "orientation")) && x.etapes.find((e) => e.id === "direction-motion")!.executions === 2, "orientation après correction");
  verifier(S, "9. correction renvoyée au cerveau concerné", (m.etapes.find((e) => e.id === "direction-motion")!.sortie as { params: { tempo: number } }).params.tempo === 0.9, `direction-motion exécutée 2 fois, tempo ${(m.etapes.find((e) => e.id === "direction-motion")!.sortie as { params: { tempo: number } }).params.tempo}`);
  await decider(id, enAttente(m, "orientation")!.id, "approuver", "Correction acceptée.");
  m = await attendre(id, (x) => Boolean(enAttente(x, "resultat")), "nouveau résultat", 600);
  const t = tentatives(m);
  verifier(S, "10. reprise sans refaire les étapes validées", t.strategie === 1 && t.scenario === 1 && t["controle-script"] === 1 && t.production === 2, JSON.stringify(t));
  await decider(id, enAttente(m, "resultat")!.id, "approuver", "Approuvé (test).");
  m = await attendre(id, (x) => Boolean(enAttente(x, "livraison")), "porte livraison");
  const liv = enAttente(m, "livraison")!;
  const livrer = await decider(id, liv.id, "livrer");
  verifier(S, "8b. livraison refusée tant que les droits ne sont pas vérifiés", livrer.status === 400 && liv.options.join() === "archiver_sans_livrer", `options ${liv.options} ; « livrer » → HTTP ${livrer.status}`);
  await decider(id, liv.id, "archiver_sans_livrer", "Droits non vérifiés.");
  m = await attendre(id, (x) => x.statut === "archivee", "archivage (workflow 05)");
  const apres = await api("POST", `/api/missions/${id}/avancer`, "orchestrateur");
  verifier(S, "11. clôture et archivage", existsSync(path.join(racineMissions(), id, "synthese.json")) && apres.status === 409, `statut ${m.statut}, synthèse écrite, modification refusée (HTTP ${apres.status})`);
  const resultats = readdirSync(path.join(racineMissions(), id, "etapes"), { recursive: true }).map(String).filter((f) => f.endsWith("resultat.json"));
  const invalides = resultats.filter((f) => verifierResultat(JSON.parse(readFileSync(path.join(racineMissions(), id, "etapes", f), "utf8"))).length);
  verifier(S, "6. résultats transmis au bon format", !invalides.length, `${resultats.length} résultats, ${invalides.length} hors contrat`);
  return id;
};

// ---------- Pannes : réponse invalide, résultat incomplet, validation refusée ----------
const pannes = async () => {
  const S = "pannes";
  const { j } = await envoyer(brief(S, path.join(FIX, "pannes")));
  const m = await attendre(j.missionId, (x) => Boolean(enAttente(x, "orientation")), "orientation");
  const e = (id: string) => m.etapes.find((x) => x.id === id)!;
  verifier(S, "réponse invalide → nouvelle tentative réussie", e("strategie").tentatives === 2 && e("strategie").erreurs[0]?.code === "E_SORTIE_INVALIDE", e("strategie").erreurs.map((x) => `${x.code}: ${x.message.slice(0, 120)}`).join(" | "));
  verifier(S, "résultat incomplet → refusé puis refait", e("scenario").tentatives === 2 && e("scenario").erreurs[0]?.code === "E_SORTIE_INVALIDE", e("scenario").erreurs.map((x) => x.message.slice(0, 120)).join(" | "));
  verifier(S, "brief complet → porte franchie sans humain", Boolean(m.portes[0].auto), String(m.portes[0].auto));
  const r = await decider(j.missionId, enAttente(m, "orientation")!.id, "abandonner", "Refus du test.");
  const fin = await attendre(j.missionId, (x) => x.statut === "archivee", "clôture après refus");
  verifier(S, "validation refusée → mission annulée puis clôturée", r.status === 200 && fin.statut === "archivee", `décision HTTP ${r.status}, statut final ${fin.statut}`);
};

// ---------- Cerveau indisponible (moteur LLM non autorisé) ----------
const indisponible = async () => {
  const S = "indisponible";
  const { j } = await envoyer(brief(S, null));
  const m = await attendre(j.missionId, (x) => Boolean(enAttente(x, "blocage")), "blocage");
  const e = m.etapes[0];
  verifier(S, "agent indisponible → 3 essais puis blocage et appel humain", e.tentatives === 3 && e.statut === "echouee" && m.statut === "bloquee" && e.erreurs.every((x) => x.code === "E_CERVEAU_INDISPONIBLE"), `${e.tentatives} tentatives, ${e.erreurs[0]?.message.slice(0, 120)}`);
  await decider(j.missionId, enAttente(m, "blocage")!.id, "abandonner", "Moteur LLM non autorisé.");
  await attendre(j.missionId, (x) => x.statut === "archivee", "clôture");
};

// ---------- Délai dépassé : n8n « tombe » après la réservation ; la surveillance reprend ----------
const delai = async () => {
  const S = "delai";
  const c = await api("POST", "/api/missions", "orchestrateur", brief(S, path.join(FIX, "yaar-bissap")));
  const id = c.j.data.mission.id;
  await api("POST", `/api/missions/${id}/avancer`, "orchestrateur");
  await api("POST", `/api/missions/${id}/etapes/strategie/reserver`, "orchestrateur");
  // Le temps est simulé : le bail est reculé dans le passé (au lieu d'attendre 300 s), sous le même format que le noyau.
  const f = path.join(racineMissions(), id, "mission.json");
  const m0 = JSON.parse(readFileSync(f, "utf8")) as Mission;
  m0.etapes[0].bail!.jusqua = new Date(Date.now() - 1000).toISOString();
  writeFileSync(f, JSON.stringify(m0, null, 1));
  const m = await attendre(id, (x) => x.etapes[0].statut === "terminee", "reprise par la surveillance (≤ 2 min)", 240);
  verifier(S, "délai dépassé → E_DELAI puis reprise automatique par la surveillance", m.etapes[0].erreurs[0]?.code === "E_DELAI" && m.etapes[0].tentatives === 2, `${m.etapes[0].erreurs[0]?.code} puis tentative ${m.etapes[0].tentatives} terminée`);
  await decider(id, enAttente(await attendre(id, (x) => Boolean(enAttente(x, "brief")), "brief"), "brief")!.id, "abandonner", "Fin du test.");
};

// ---------- Double déclenchement ----------
const double = async () => {
  const S = "double";
  const b = brief(S, path.join(FIX, "yaar-bissap"));
  const [a, z] = await Promise.all([envoyer(b), envoyer(b)]);
  verifier(S, "même brief envoyé deux fois → une seule mission", a.j.missionId === z.j.missionId && [a.j.deja, z.j.deja].filter(Boolean).length === 1, `${a.j.missionId} / ${z.j.missionId}, déjà : ${a.j.deja}/${z.j.deja}`);
  await Promise.all([1, 2, 3].map(() => fetch(`${URL_N8N}/webhook/dotendi/evenement`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ missionId: a.j.missionId }) })));
  const m = await attendre(a.j.missionId, (x) => Boolean(enAttente(x, "brief")), "brief");
  const reservations = (await evenements(a.j.missionId)).filter((x) => x.type === "etape_reservee").length;
  verifier(S, "réveils concurrents → aucune double exécution", m.etapes[0].tentatives === 1 && reservations === 1 && m.validations.filter((v) => v.type === "brief").length === 1, `stratégie : ${m.etapes[0].tentatives} tentative, ${reservations} réservation, ${m.validations.length} validation`);
  await decider(a.j.missionId, enAttente(m, "brief")!.id, "abandonner", "Fin du test.");
};

const SCENARIOS: Record<string, () => Promise<unknown>> = { nominal, pannes, indisponible, delai, double };
const debut = Date.now();
for (const s of choix) {
  try {
    await SCENARIOS[s]();
  } catch (e) {
    verifier(s, "scénario terminé sans erreur", false, (e as Error).message);
  }
}
const sortie = path.join("workspace", "orchestration", `rapport-e2e-${RUN}.json`);
mkdirSync(path.dirname(sortie), { recursive: true });
writeFileSync(sortie, JSON.stringify({ le: new Date().toISOString(), dureeSec: Math.round((Date.now() - debut) / 1000), n8n: URL_N8N, dotendi: URL_DOTENDI, reussis: verifs.filter((v) => v.ok).length, total: verifs.length, verifs }, null, 1));
console.log(`\n${verifs.filter((v) => v.ok).length}/${verifs.length} vérifications réussies en ${Math.round((Date.now() - debut) / 1000)} s → ${sortie}`);
process.exitCode = verifs.every((v) => v.ok) ? 0 : 1;
