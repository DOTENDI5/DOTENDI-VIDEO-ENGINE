// Noyau des missions sans n8n : machine à états, portes humaines, corrections, reprises, pannes et idempotence.
// Dossier de missions temporaire : aucune donnée réelle touchée ; production et contrôle vidéo rejoués (pas de rendu).
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, before } from "node:test";

const RACINE = mkdtempSync(path.join(os.tmpdir(), "dotendi-missions-"));
process.env.DOTENDI_MISSIONS_DIR = RACINE;
delete process.env.DOTENDI_LLM;
process.env.DOTENDI_REJEU = "1";
const FIX = path.resolve("tests/missions/fixtures/unitaire");

const S = await import("../../src/missions/service.ts");
const { executerCerveau } = await import("../../src/missions/cerveaux.ts");
const { ETATS, TRANSITIONS, transitionPermise, PLANS } = await import("../../src/missions/modele.ts");
const { verifierResultat } = await import("../../src/missions/contrats.ts");
const { exiger, cles } = await import("../../src/missions/acces.ts");

const fixtures = (...cerveaux: string[]) => Object.fromEntries(cerveaux.map((c) => [c, { type: "fixture" as const, source: FIX }]));
const LLM = ["cr-stratege", "cr-scenariste", "cr-directeur-motion"];
let n = 0;
const creer = (extra: Partial<Parameters<typeof S.creerMission>[0]> = {}) =>
  S.creerMission({ typeProduction: "motion-preset", objectif: "Recette bissap", demande: `Vidéo recette bissap (test ${++n})`, executeurs: fixtures(...LLM, "cr-production", "cr-controle-creatif"), ...extra });

/** Ce que fait n8n pour une étape : réserver → exécuter le cerveau → déposer le résultat. */
const executer = async (id: string, etapeId: string) => {
  const { tache, executeur } = await S.reserverEtape(id, etapeId);
  const r = await executerCerveau(tache.cerveau, tache, executeur);
  return { r, depot: await S.deposerResultat(id, etapeId, r) };
};
/** Boucle d'orchestration : exécute toutes les étapes prêtes jusqu'à une attente humaine ou la fin. */
const derouler = async (id: string) => {
  for (let i = 0; i < 20; i++) {
    const { actions } = await S.avancer(id);
    const etapes = actions.filter((a) => a.type === "executer_etape");
    if (!etapes.length) return actions;
    await Promise.all(etapes.map((a) => executer(id, (a as { etapeId: string }).etapeId)));
  }
  throw new Error("boucle d'orchestration sans fin");
};
const attente = (id: string) => S.lireMission(id).validations.find((v) => v.statut === "en_attente" && v.type !== "action_sensible")!;

describe("machine à états et plan", () => {
  it("toute transition déclarée vise un état connu ; archivée est terminale ; le plan est sans cycle", () => {
    for (const e of ETATS) for (const v of TRANSITIONS[e]) assert.ok(ETATS.includes(v), `${e} → ${v}`);
    assert.deepEqual(TRANSITIONS.archivee, []);
    assert.ok(!transitionPermise("recue", "livree"));
    assert.ok(!transitionPermise("approuvee", "en_production"));
    const ids = PLANS["motion-preset"].noeuds.map((x) => x.id);
    PLANS["motion-preset"].noeuds.forEach((x, i) => x.dependances.forEach((d) => assert.ok(ids.indexOf(d) < i, `${x.id} dépend de ${d} déclaré après`)));
  });
});

describe("mission complète (rejeu, sans rendu)", () => {
  let id = "";
  before(async () => (id = (await creer()).mission.id));

  it("enregistre, analyse, puis demande la confirmation du brief incomplet (2 manquants)", async () => {
    const actions = await derouler(id);
    assert.equal(S.lireMission(id).statut, "a_clarifier");
    assert.ok(actions.some((a) => a.type === "demander_validation"));
    assert.equal(attente(id).type, "brief");
    // L'orchestrateur ne peut pas avancer au-delà : aucune étape prête ; la validation n'est pas renotifiée.
    const encore = await S.avancer(id);
    assert.ok(!encore.actions.some((a) => a.type === "executer_etape"));
    assert.ok(!encore.actions.some((a) => a.type === "demander_validation"));
  });

  it("après approbation humaine : scénario, puis direction motion ET contrôle du script en parallèle", async () => {
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "test" });
    const a1 = await S.avancer(id);
    assert.deepEqual(a1.actions.filter((a) => a.type === "executer_etape").map((a) => (a as { etapeId: string }).etapeId), ["scenario"]);
    assert.equal(S.lireMission(id).statut, "planifiee");
    await executer(id, "scenario");
    const a2 = await S.avancer(id);
    assert.deepEqual(a2.actions.filter((a) => a.type === "executer_etape").map((a) => (a as { etapeId: string }).etapeId).sort(), ["controle-script", "direction-motion"]);
    await derouler(id);
    const m = S.lireMission(id);
    assert.equal(attente(id).type, "orientation");
    // Le contrôle du script a tourné sur le moteur réel (pas de fichier rejoué pour cette étape).
    assert.equal(m.etapes.find((e) => e.id === "controle-script")!.simule, false);
    assert.equal(m.etapes.find((e) => e.id === "scenario")!.simule, true);
  });

  it("orientation approuvée → production → contrôle → validation du résultat demandée", async () => {
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "test" });
    await derouler(id);
    assert.equal(S.lireMission(id).statut, "attente_validation");
    assert.equal(attente(id).type, "resultat");
  });

  it("correction humaine : seule la direction motion et l'aval repartent ; l'amont n'est pas refait", async () => {
    await S.decider(id, attente(id).id, { choix: "corriger", cible: "direction-motion", commentaire: "Rythme plus posé.", decideur: "test" });
    assert.equal(S.lireMission(id).statut, "en_correction");
    await derouler(id);
    const m = S.lireMission(id);
    const ex = Object.fromEntries(m.etapes.map((e) => [e.id, e.executions]));
    // L'aval (production, contrôle vidéo) attend la nouvelle orientation : pas encore refait.
    assert.deepEqual(ex, { strategie: 1, scenario: 1, "direction-motion": 2, "controle-script": 1, production: 1, "controle-video": 1 });
    assert.equal((m.etapes.find((e) => e.id === "direction-motion")!.sortie as { params: { tempo: number } }).params.tempo, 0.9);
    // Après correction, l'orientation est redemandée (nouvelle orientation créative).
    assert.equal(attente(id).type, "orientation");
  });

  it("livraison bloquée par les droits : seule l'option « archiver sans livrer » est proposée ; puis clôture", async () => {
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "test" });
    await derouler(id);
    assert.equal(S.lireMission(id).etapes.find((e) => e.id === "production")!.executions, 2);
    assert.equal(S.lireMission(id).etapes.find((e) => e.id === "strategie")!.executions, 1);
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "test" });
    await S.avancer(id);
    const v = attente(id);
    assert.equal(v.type, "livraison");
    assert.deepEqual(v.options, ["archiver_sans_livrer"]);
    await assert.rejects(S.decider(id, v.id, { choix: "livrer", decideur: "test" }), /impossible/);
    await S.decider(id, v.id, { choix: "archiver_sans_livrer", decideur: "test" });
    const { actions } = await S.avancer(id);
    assert.deepEqual(actions.map((a) => a.type), ["cloturer"]);
    const { synthese } = await S.cloturer(id);
    assert.equal(synthese.issue, "archivee_sans_livraison");
    assert.equal(S.lireMission(id).statut, "archivee");
    await assert.rejects(S.avancer(id), /archivée/);
    const types = S.evenementsMission(id).map((e) => e.type);
    for (const t of ["mission_creee", "validation_demandee", "decision_humaine", "correction_appliquee", "etape_terminee", "mission_archivee"]) assert.ok(types.includes(t), t);
  });
});

describe("garde-fous", () => {
  it("double déclenchement : même demande → même mission ; double réservation → refus", async () => {
    const a = await S.creerMission({ typeProduction: "motion-preset", objectif: "Double", demande: "Même demande exacte", executeurs: fixtures(...LLM) });
    const b = await S.creerMission({ typeProduction: "motion-preset", objectif: "Double", demande: "Même demande exacte", executeurs: fixtures(...LLM) });
    assert.equal(b.mission.id, a.mission.id);
    assert.ok(b.deja);
    await S.avancer(a.mission.id);
    await S.reserverEtape(a.mission.id, "strategie");
    await assert.rejects(S.reserverEtape(a.mission.id, "strategie"), /déjà en cours/);
  });

  it("résultat en double accepté une fois ; résultat d'un autre jeton refusé", async () => {
    const { mission } = await creer();
    await S.avancer(mission.id);
    const { tache, executeur } = await S.reserverEtape(mission.id, "strategie");
    const r = await executerCerveau(tache.cerveau, tache, executeur);
    assert.equal((await S.deposerResultat(mission.id, "strategie", r)).accepte, true);
    assert.equal((await S.deposerResultat(mission.id, "strategie", r)).deja, true);
    await assert.rejects(S.deposerResultat(mission.id, "strategie", { ...r, jeton: "x".repeat(32) }), /refusé/);
  });

  it("réponse invalide → nouvelle tentative ; 3 échecs → étape échouée, mission bloquée, relance humaine", async () => {
    const { mission } = await creer();
    const id = mission.id;
    await S.avancer(id);
    for (let i = 1; i <= 3; i++) {
      const { tache } = await S.reserverEtape(id, "strategie");
      const r = await executerCerveau(tache.cerveau, tache, { type: "fixture", source: FIX });
      const brief = (r.sortie as { brief: Record<string, unknown> }).brief;
      delete brief.objectif; // sortie incomplète
      const d = await S.deposerResultat(id, "strategie", r);
      assert.equal(d.accepte, false);
      assert.match(d.problemes!.join(" "), /objectif/);
    }
    assert.equal(S.lireMission(id).statut, "bloquee");
    const v = attente(id);
    assert.equal(v.type, "blocage");
    await S.decider(id, v.id, { choix: "relancer", commentaire: "Remplir l'objectif.", decideur: "test" });
    await derouler(id);
    assert.equal(S.lireMission(id).etapes[0].statut, "terminee");
  });

  it("cerveau indisponible (moteur LLM non autorisé) → échec E_CERVEAU_INDISPONIBLE, sans planter", async () => {
    const { mission } = await creer({ executeurs: {} });
    await S.avancer(mission.id);
    const { tache } = await S.reserverEtape(mission.id, "strategie");
    const r = await executerCerveau("cr-stratege", tache, null);
    assert.equal(r.statut, "echec");
    assert.equal(r.erreurs[0].code, "E_CERVEAU_INDISPONIBLE");
    assert.equal((await S.deposerResultat(mission.id, "strategie", r)).etape, "en_attente");
  });

  it("délai dépassé : bail expiré → échec E_DELAI par la surveillance, puis nouvelle tentative possible", async () => {
    const { mission } = await creer();
    await S.avancer(mission.id);
    await S.reserverEtape(mission.id, "strategie");
    const f = path.join(RACINE, mission.id, "mission.json");
    const m = JSON.parse(readFileSync(f, "utf8"));
    m.etapes[0].bail.jusqua = new Date(Date.now() - 1000).toISOString();
    writeFileSync(f, JSON.stringify(m));
    const rapport = await S.maintenance();
    assert.ok(rapport.bauxExpires.includes(`${mission.id}/strategie`));
    const e = S.lireMission(mission.id).etapes[0];
    assert.equal(e.statut, "en_attente");
    assert.equal(e.erreurs.at(-1)!.code, "E_DELAI");
  });

  it("validation refusée (abandon) → mission annulée puis clôturable ; validation expirée → jamais approuvée", async () => {
    const { mission } = await creer();
    await derouler(mission.id);
    const f = path.join(RACINE, mission.id, "mission.json");
    const m = JSON.parse(readFileSync(f, "utf8"));
    m.validations[0].echeance = new Date(Date.now() - 1000).toISOString();
    writeFileSync(f, JSON.stringify(m));
    await S.maintenance();
    const v = S.lireMission(mission.id).validations[0];
    assert.equal(v.statut, "expiree");
    assert.equal(S.lireMission(mission.id).statut, "bloquee");
    await S.decider(mission.id, v.id, { choix: "abandonner", decideur: "test" });
    assert.equal(S.lireMission(mission.id).statut, "annulee");
    assert.deepEqual((await S.avancer(mission.id)).actions.map((a) => a.type), ["cloturer"]);
    assert.equal((await S.cloturer(mission.id)).synthese.issue, "annulee");
  });

  it("rejeu (fixture) refusé tant qu'il n'est pas autorisé explicitement", async () => {
    delete process.env.DOTENDI_REJEU;
    await assert.rejects(S.creerMission({ typeProduction: "motion-preset", objectif: "Rejeu", demande: "Rejeu interdit", executeurs: fixtures("cr-stratege") }), /non autorisé/);
    process.env.DOTENDI_REJEU = "1";
  });

  it("livraison sans blocage : « livrer » copie le fichier, la mission passe à livrée puis archivée", async () => {
    const { mission } = await creer();
    const id = mission.id;
    const f = path.join(RACINE, id, "mission.json");
    await derouler(id);
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "t" });
    await derouler(id);
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "t" });
    await derouler(id);
    // Résultat sans blocage de livraison (aucun son ni musique sous licence inconnue) et fichier final présent.
    const m = JSON.parse(readFileSync(f, "utf8"));
    const qc = m.etapes.find((e: { id: string }) => e.id === "controle-video");
    qc.sortie.blocagesLivraison = ["Visionnage et écoute humains requis avant toute livraison client."];
    const video = path.join(RACINE, id, "final.mp4");
    writeFileSync(video, "x");
    m.resultatFinal = { fichier: video, etape: "production" };
    writeFileSync(f, JSON.stringify(m));
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "t" });
    await S.avancer(id);
    const v = attente(id);
    assert.deepEqual(v.options, ["livrer", "archiver_sans_livrer"]);
    await S.decider(id, v.id, { choix: "livrer", decideur: "t" });
    assert.equal(S.lireMission(id).statut, "livree");
    await S.cloturer(id);
    assert.equal(S.lireMission(id).statut, "archivee");
    assert.equal(S.lireMission(id).erreurs.filter((e) => e.code === "E_TRANSITION").length, 0);
  });

  it("type de production sans cerveau disponible (affiche) → bloquée, aucune étape lancée", async () => {
    const { mission } = await S.creerMission({ typeProduction: "affiche", objectif: "Affiche", demande: "Une affiche" });
    const { actions } = await S.avancer(mission.id);
    assert.ok(!actions.some((a) => a.type === "executer_etape"));
    assert.equal(S.lireMission(mission.id).statut, "bloquee");
  });

  it("boucle de corrections limitée : au-delà de 3 cycles, la correction humaine est refusée", async () => {
    const { mission } = await creer();
    const id = mission.id;
    await derouler(id);
    await S.decider(id, attente(id).id, { choix: "approuver", decideur: "t" });
    await derouler(id);
    for (let i = 0; i < 3; i++) {
      await S.decider(id, attente(id).id, { choix: "corriger", cible: "scenario", commentaire: `essai ${i}`, decideur: "t" });
      await derouler(id);
    }
    await assert.rejects(S.decider(id, attente(id).id, { choix: "corriger", cible: "scenario", commentaire: "encore", decideur: "t" }), /Limite/);
  });

  it("contrat : un brief sans objectif est refusé ; la clé de l'orchestrateur ne peut pas décider", () => {
    assert.ok(verifierResultat({}).length > 0);
    const c = cles();
    const req = (cle: string) => new Request("http://x", { headers: { "x-dotendi-cle": cle } });
    assert.throws(() => exiger(req(c.orchestrateur), "humain"), /humain/);
    assert.doesNotThrow(() => exiger(req(c.humain), "humain"));
    assert.throws(() => exiger(req(""), "orchestrateur"), /Clé/);
  });
});
