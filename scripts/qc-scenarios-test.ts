// Scénarios du contrôle qualité des versions, EXÉCUTÉS SUR SUPABASE TEST (API REST, déclencheurs, stockage réels) avec
// l'adaptateur réel du relais. DOTENDI est un noyau TEMPORAIRE (dossiers jetables, rendus et contrôles fabriqués) :
// aucune production réelle, aucun n8n. Le relais de ce script ne voit QUE les commandes qu'il crée. À lancer relais
// d'arrière-plan ARRÊTÉ. Séquentiel. Les commandes de test sont annulées à la fin (aucune suppression).
// Usage : node --use-system-ca --no-warnings scripts/qc-scenarios-test.ts
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { configurationRelais, FICHIER_ENV_SITE, lireFichierEnv } from "../src/relais/config-test.ts";

const conf = configurationRelais(process.env);
if (!conf.ok) { console.error(conf.erreurs.join("\n")); process.exit(1); }
const { url, cleService, refProjet } = conf.config;
process.env.DOTENDI_MISSIONS_DIR = mkdtempSync(path.join(os.tmpdir(), "qc-scen-missions-"));
process.env.DOTENDI_COMMANDES_DIR = mkdtempSync(path.join(os.tmpdir(), "qc-scen-commandes-"));
delete process.env.N8N_EVENEMENT_URL;
const S = await import("../src/missions/service.ts");
const { executerCerveau } = await import("../src/missions/cerveaux.ts");
const { creerRelais, dotendiLocal } = await import("../src/relais/relais.ts");
const { depotSupabase } = await import("../src/relais/depot-supabase.ts");

const cle = lireFichierEnv(FICHIER_ENV_SITE).SUPABASE_PUBLISHABLE_KEY;
const comptes = JSON.parse(readFileSync(path.join(path.dirname(FICHIER_ENV_SITE), "comptes-demo.local.json"), "utf8")) as Record<"client" | "admin", { email: string; motDePasse: string }>;
const authService: Record<string, string> = cleService.startsWith("sb_") ? { apikey: cleService } : { apikey: cleService, Authorization: `Bearer ${cleService}` };
const rest = async (methode: string, chemin: string, corps?: unknown, entetes: Record<string, string> = authService, prefer = "return=representation") => {
  const r = await fetch(`${url}/rest/v1/${chemin}`, { method: methode, headers: { ...entetes, "Content-Type": "application/json", Prefer: prefer }, body: corps === undefined ? undefined : JSON.stringify(corps) });
  const t = await r.text();
  return { ok: r.ok, statut: r.status, corps: t ? JSON.parse(t) : null, texte: t };
};
const connecter = async (c: { email: string; motDePasse: string }) => {
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: cle, "Content-Type": "application/json" }, body: JSON.stringify({ email: c.email, password: c.motDePasse }) });
  const j = (await r.json()) as { access_token?: string; user?: { id: string } };
  if (!j.access_token || !j.user) throw new Error(`connexion impossible (${c.email})`);
  return { id: j.user.id, entetes: { apikey: cle, Authorization: `Bearer ${j.access_token}` } };
};
const admin = await connecter(comptes.admin);
const client = await connecter(comptes.client);
const entreprise = (await rest("GET", `membres?select=entreprise_id,entreprises(slug,nom)&user_id=eq.${client.id}&role=eq.proprietaire&limit=1`)).corps[0];
assert.ok(entreprise, "entreprise du compte client de démonstration");

// Relais de ce script : adaptateur Supabase réel, restreint aux commandes du scénario.
const miennes = new Set<string>();
const base = depotSupabase({ url, cleService });
const depot = {
  ...base,
  commandesATransmettre: async () => (await base.commandesATransmettre(new Date(Date.now() + 60_000).toISOString())).filter((c) => miennes.has(c.id)),
  commandesActives: async () => (await base.commandesActives()).filter((c) => miennes.has(c.id)),
  commandesAvecControleEnAttente: async () => (await base.commandesAvecControleEnAttente()).filter((c) => miennes.has(c.id)),
  decisionsRecues: async () => (await base.decisionsRecues()).filter((d) => miennes.has(d.commandeId)),
};
const noyau = { ...(await dotendiLocal()), reveiller: async () => undefined };
const relais = creerRelais({ depot, dotendi: noyau });

const parametres = { typeVideo: "accroche", styleId: "motion-neon-glow", texte: "TEST QC", sousTexte: "SCENARIO", format: "vertical", dureeSec: 6, medias: [], sons: true };
const nouvelleCommande = async (nom: string) => {
  const r = await rest("POST", "commandes", { entreprise_id: entreprise.entreprise_id, cree_par: client.id, service_id: "motion-design", objectif: `Scénario QC — ${nom}`, brief: `Commande de test automatique du contrôle qualité (${nom}). Aucune diffusion.`, parametres, cle_idempotence: `qc-scenario-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, test: true });
  assert.ok(r.ok, r.texte);
  const id = r.corps[0].id as string;
  miennes.add(id);
  await relais.passe();
  const c = (await rest("GET", `commandes?select=dotendi_mission_id&id=eq.${id}`)).corps[0];
  assert.ok(c.dotendi_mission_id, "commande transmise au noyau temporaire");
  return { id, missionId: c.dotendi_mission_id as string };
};
type Qc = { decision: string; echecs?: string[] };
const executerJusqua = async (missionId: string, jusqua: "motion-design" | "controle-motion", qc: Qc = { decision: "conforme" }) => {
  for (let i = 0; i < 6; i++) {
    const { actions } = await S.avancer(missionId);
    const e = actions.find((a) => a.type === "executer_etape") as { etapeId: string } | undefined;
    if (!e) return;
    rmSync(path.join(String(process.env.DOTENDI_MISSIONS_DIR), ".ressources", "rendu.json"), { force: true });
    const { tache } = await S.reserverEtape(missionId, e.etapeId);
    let sortie: Record<string, unknown> | null = null;
    if (e.etapeId === "motion-design") {
      const video = path.join(S.espaceEtape(missionId, "motion-design", tache.tentative), "rendu.mp4");
      writeFileSync(video, `RENDU-${missionId}-T${tache.tentative}-${Date.now()}`);
      sortie = { video, plan: { styleId: "motion-neon-glow", retenus: [], ecartes: [], avertissements: [], reglesDotendi: [] }, reperesSons: [], rendu: { images: 180, erreursPage: [] }, niveau: null };
    } else if (e.etapeId === "controle-motion") {
      sortie = { mode: "motion-design", controles: [{ id: "brief-style", ok: true, message: "ok" }, ...(qc.echecs ?? []).map((id) => ({ id, ok: false, message: `${id} en échec` }))], notes: null, decision: qc.decision, corrections: [], blocagesLivraison: ["Visionnage et écoute humains requis avant toute livraison client."] };
    }
    const r = sortie === null ? await executerCerveau(tache.cerveau, tache, null)
      : { contrat: "dotendi.resultat/1", missionId, etapeId: e.etapeId, cerveau: tache.cerveau, tentative: tache.tentative, jeton: tache.jeton, statut: "ok", faits: [], hypotheses: [], recommandations: [], erreurs: [], actionsSensibles: [], simule: false, cout: { dureeMs: 1, appelsLlm: 0, coutUsd: 0, renduSec: 1 }, sortie };
    await S.deposerResultat(missionId, e.etapeId, r);
    if (e.etapeId === jusqua) { await S.avancer(missionId); return; }
  }
};
const versions = async (id: string) => (await rest("GET", `resultats?select=id,version,qc_statut,qc_le,qc_derogation,controle,sha256,cree_le&commande_id=eq.${id}&order=version`)).corps as { id: string; version: number; qc_statut: string; qc_le: string | null; qc_derogation: Record<string, unknown> | null; controle: Record<string, unknown>; sha256: string; cree_le: string }[];
const validationOuverte = async (id: string, destinataire: string) => (await rest("GET", `validations?select=id,type,resultat_id&commande_id=eq.${id}&destinataire=eq.${destinataire}&statut=eq.en_attente`)).corps[0] as { id: string; type: string; resultat_id: string | null } | undefined;
const decider = (u: { entetes: Record<string, string> }, corps: Record<string, unknown>) => rest("POST", "decisions", corps, u.entetes, "return=minimal");
const statutDecision = async (validationId: string) => (await rest("GET", `decisions?select=statut,motif_rejet&validation_id=eq.${validationId}&order=cree_le.desc&limit=1`)).corps[0];
const journal = async (objet: string, action: string) => (await rest("GET", `journal_audit?select=action,details&objet_id=eq.${objet}&action=eq.${action}`)).corps as unknown[];
const resume = (v: Awaited<ReturnType<typeof versions>>[number]) => `v${v.version} QC ${v.qc_statut}${v.qc_le ? ` (le ${v.qc_le.slice(11, 19)})` : ""} · ${v.controle.decision ?? "—"} · rendu t${v.controle.tentativeRendu ?? "-"}/contrôle t${v.controle.tentativeControle ?? "-"} · sha ${v.sha256.slice(0, 8)}${v.qc_derogation ? " · dérogation" : ""}`;

const bilan: { cas: string; ok: boolean; preuve: string }[] = [];
const cas = async (nom: string, f: () => Promise<string>) => {
  try { const preuve = await f(); bilan.push({ cas: nom, ok: true, preuve }); console.log(`OK    ${nom}\n      ${preuve}`); }
  catch (e) { bilan.push({ cas: nom, ok: false, preuve: (e as Error).message }); console.log(`ÉCHEC ${nom}\n      ${(e as Error).message}`); }
};
console.log(`Supabase TEST ${refProjet} · entreprise ${entreprise.entreprises.slug} · noyau DOTENDI temporaire\n`);

await cas("1. QC réussi", async () => {
  const c = await nouvelleCommande("réussi");
  await executerJusqua(c.missionId, "controle-motion", { decision: "conforme" });
  await relais.passe();
  const [v1] = await versions(c.id);
  assert.deepEqual([v1.qc_statut, v1.controle.decision, v1.controle.tentativeRendu], ["termine", "conforme", 1]);
  const vi = await validationOuverte(c.id, "dotendi");
  assert.equal(vi?.resultat_id, v1.id, "validation interne liée à la version");
  return `${resume(v1)} · validation interne liée à v1`;
});

await cas("2. QC échoué (à corriger)", async () => {
  const c = await nouvelleCommande("échoué");
  await executerJusqua(c.missionId, "controle-motion", { decision: "a_corriger", echecs: ["lisibilite", "lisibilite-contraste"] });
  await relais.passe();
  const [v1] = await versions(c.id);
  assert.deepEqual([v1.qc_statut, v1.controle.decision, v1.controle.echecs], ["termine", "a_corriger", ["lisibilite", "lisibilite-contraste"]]);
  return `${resume(v1)} · échecs ${JSON.stringify(v1.controle.echecs)}`;
});

await cas("3. QC retardé (passe entre rendu et QC : défaut du 07/11)", async () => {
  const c = await nouvelleCommande("retardé");
  await executerJusqua(c.missionId, "motion-design");
  await relais.passe();
  let [v1] = await versions(c.id);
  assert.deepEqual([v1.qc_statut, v1.controle], ["en_attente", {}]);
  const avant = resume(v1);
  await executerJusqua(c.missionId, "controle-motion", { decision: "a_corriger", echecs: ["lisibilite"] });
  const b = await relais.passe();
  [v1] = await versions(c.id);
  assert.equal(b.controlesCompletes, 1);
  assert.deepEqual([v1.qc_statut, v1.controle.decision], ["termine", "a_corriger"]);
  assert.ok(Date.parse(v1.qc_le!) > Date.parse(v1.cree_le), "QC horodaté après le dépôt");
  assert.equal((await journal(c.id, "controle_qualite_complete")).length, 1);
  return `avant : ${avant} → après : ${resume(v1)} · journal controle_qualite_complete`;
});

await cas("4. QC absent (contrôle en échec définitif)", async () => {
  const c = await nouvelleCommande("absent");
  await executerJusqua(c.missionId, "motion-design");
  for (let i = 0; i < 10; i++) {
    if (S.lireMission(c.missionId).etapes.find((e) => e.id === "controle-motion")!.statut === "echouee") break;
    const { actions } = await S.avancer(c.missionId);
    if (!actions.some((a) => a.type === "executer_etape")) break;
    const { tache } = await S.reserverEtape(c.missionId, "controle-motion");
    await S.signalerEchec(c.missionId, "controle-motion", { jeton: tache.jeton, code: "E_CONTROLE", message: "contrôle impossible (scénario)" });
  }
  await relais.passe();
  const [v1] = await versions(c.id);
  assert.deepEqual([v1.qc_statut, v1.controle], ["erreur", {}]);
  const resultat = (await rest("GET", `validations?select=id&commande_id=eq.${c.id}&type=eq.resultat`)).corps;
  assert.equal(resultat.length, 0, "aucune validation interne normale ouverte sans QC");
  return `${resume(v1)} · aucune validation « résultat » ouverte (blocage soumis à l'humain)`;
});

await cas("5. Doublon de notification (passes répétées, QC rejoué ou forcé)", async () => {
  const c = await nouvelleCommande("doublon");
  await executerJusqua(c.missionId, "motion-design");
  await relais.passe();
  await executerJusqua(c.missionId, "controle-motion", { decision: "conforme" });
  const n = [(await relais.passe()).controlesCompletes, (await relais.passe()).controlesCompletes, (await relais.passe()).controlesCompletes];
  assert.deepEqual(n, [1, 0, 0]);
  const [v1] = await versions(c.id);
  assert.equal(await base.completerControle(c.id, 1, v1.sha256, { qcStatut: "termine", controle: { decision: "a_corriger", echecs: ["x"] } }), false);
  const force = await rest("PATCH", `resultats?id=eq.${v1.id}`, { controle: { decision: "a_corriger" } });
  assert.ok(!force.ok && /controle_qualite_immuable/.test(force.texte), force.texte);
  assert.equal((await versions(c.id))[0].controle.decision, "conforme");
  assert.equal((await journal(c.id, "controle_qualite_complete")).length, 1);
  return `complétions par passe ${JSON.stringify(n)} · rejeu conditionnel : 0 ligne · réécriture forcée refusée (controle_qualite_immuable)`;
});

await cas("6. Reprise après panne (écriture du QC échoue, relais redémarré)", async () => {
  const c = await nouvelleCommande("panne");
  let panne = true;
  const fragile = { ...depot, completerControle: async (...a: Parameters<typeof base.completerControle>) => { if (panne) throw new Error("fetch failed (ECONNRESET simulé)"); return base.completerControle(...a); } };
  const r1 = creerRelais({ depot: fragile, dotendi: noyau });
  await executerJusqua(c.missionId, "motion-design");
  await r1.passe();
  await executerJusqua(c.missionId, "controle-motion", { decision: "a_corriger", echecs: ["lisibilite"] });
  const b1 = await r1.passe();
  assert.equal(b1.controlesCompletes, 0);
  assert.ok(b1.erreurs.some((e) => e.includes("ECONNRESET")));
  assert.equal((await versions(c.id))[0].qc_statut, "en_attente");
  panne = false;
  const r2 = creerRelais({ depot, dotendi: noyau });
  assert.equal((await r2.passe()).controlesCompletes, 1);
  const [v1] = await versions(c.id);
  assert.equal(v1.qc_statut, "termine");
  return `passe en panne : QC non écrit, erreur consignée · relais redémarré : ${resume(v1)}`;
});

await cas("7. Deux versions successives (V1 ≠ V2) + garde sur Supabase", async () => {
  const c = await nouvelleCommande("deux versions");
  await executerJusqua(c.missionId, "controle-motion", { decision: "a_corriger", echecs: ["lisibilite", "lisibilite-contraste"] });
  await relais.passe();
  const vi1 = (await validationOuverte(c.id, "dotendi"))!;
  const d = await decider(admin, { validation_id: vi1.id, choix: "approuver", commentaire: "Version 1 visionnée." });
  assert.ok(d.ok, d.texte);
  await relais.passe();
  await S.avancer(c.missionId);
  await relais.passe();
  const vc = (await validationOuverte(c.id, "client"))!;
  const corr = await decider(client, { validation_id: vc.id, choix: "corriger", commentaire: "Le texte doit annoncer la date.", parametres: { texte: "TEST QC 21H" } });
  assert.ok(corr.ok, corr.texte);
  await relais.passe();
  await executerJusqua(c.missionId, "motion-design");
  await relais.passe();
  let [v1, v2] = await versions(c.id);
  assert.deepEqual([v2.qc_statut, v2.controle], ["en_attente", {}], "le QC de V1 n'est pas attribué à V2");
  const pendant = resume(v2);
  await executerJusqua(c.missionId, "controle-motion", { decision: "conforme" });
  await relais.passe();
  [v1, v2] = await versions(c.id);
  assert.deepEqual([v1.controle.decision, v1.controle.tentativeRendu, v2.controle.decision, v2.controle.tentativeRendu], ["a_corriger", 1, "conforme", 2]);
  assert.notEqual(v1.sha256, v2.sha256);
  const vi2 = (await validationOuverte(c.id, "dotendi"))!;
  assert.equal(vi2.resultat_id, v2.id, "la validation interne de V2 désigne V2");
  return `pendant le QC de V2 : ${pendant} · après : ${resume(v1)} | ${resume(v2)}`;
});

await cas("8. Garde : approbation interne sans QC terminé refusée par la base ; dérogation explicite journalisée", async () => {
  const c = await nouvelleCommande("garde");
  // Le relais ne « voit » pas encore le QC (situation d'un QC perdu) : la version est déposée « en_attente » alors que
  // DOTENDI ouvre la validation interne.
  const aveugle = creerRelais({ depot, dotendi: { ...noyau, controleDeVersion: () => ({ etat: "en_attente" as const, video: null, raison: "scenario" }) } });
  await executerJusqua(c.missionId, "controle-motion", { decision: "conforme" });
  await aveugle.passe();
  const [v1] = await versions(c.id);
  assert.equal(v1.qc_statut, "en_attente");
  const vi = (await validationOuverte(c.id, "dotendi"))!;
  const normal = await decider(admin, { validation_id: vi.id, choix: "approuver", commentaire: "ok" });
  assert.ok(!normal.ok && /controle_qualite_non_termine/.test(normal.texte), normal.texte);
  const court = await decider(admin, { validation_id: vi.id, choix: "approuver", commentaire: "vu", derogation_qc: true });
  assert.ok(!court.ok && /motif_derogation_requis/.test(court.texte), court.texte);
  const parClient = await decider(client, { validation_id: vi.id, choix: "approuver", commentaire: "Je valide moi-même ce rendu.", derogation_qc: true });
  assert.ok(!parClient.ok, parClient.texte);
  const motif = "Version visionnée en entier ; contrôle automatique indisponible (scénario de test).";
  const derog = await decider(admin, { validation_id: vi.id, choix: "approuver", commentaire: motif, derogation_qc: true });
  assert.ok(derog.ok, derog.texte);
  await aveugle.passe();
  const st = await statutDecision(vi.id);
  assert.equal(st.statut, "appliquee", JSON.stringify(st));
  const [apres] = await versions(c.id);
  assert.equal(apres.qc_derogation?.motif, motif);
  assert.equal((await journal(c.id, "derogation_controle_qualite")).length, 1, "journal de la base");
  // Le relais normal complète ensuite le vrai QC sans toucher à la dérogation.
  await relais.passe();
  const [fin] = await versions(c.id);
  assert.deepEqual([fin.qc_statut, fin.qc_derogation?.motif], ["termine", motif]);
  return `approbation normale refusée (controle_qualite_non_termine) · motif court refusé · client refusé · dérogation admin acceptée, appliquée, journalisée · puis ${resume(fin)}`;
});

// Fin : commandes de test annulées (ignorées du relais d'arrière-plan), rien n'est supprimé.
for (const id of miennes) await rest("PATCH", `commandes?id=eq.${id}`, { statut: "annulee" });
const restants = (await base.commandesAvecControleEnAttente()).filter((c) => miennes.has(c.id));
console.log(`\n${bilan.filter((b) => b.ok).length}/${bilan.length} scénarios réussis · ${miennes.size} commandes de test annulées · versions encore en attente : ${restants.length}`);
writeFileSync(path.join("workspace", "relais", `qc-scenarios-${new Date().toISOString().slice(0, 19).replace(/:/g, "")}.json`), JSON.stringify({ projet: refProjet, le: new Date().toISOString(), bilan, commandes: [...miennes] }, null, 1));
process.exit(bilan.every((b) => b.ok) ? 0 : 1);
