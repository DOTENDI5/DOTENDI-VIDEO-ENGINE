// Contrôle qualité des versions : chaque version déposée sur le site porte SON résultat QC (ou un statut explicite
// « en_attente » / « erreur »), complété plus tard s'il arrive après le rendu, jamais celui d'une autre version.
// Noyau DOTENDI RÉEL (dossiers temporaires), base client SIMULÉE en mémoire, rendus et contrôles fabriqués par le test.
// Reproduit le défaut observé le 07/11 sur Supabase TEST : une passe du relais entre la fin du rendu et la fin du QC.
import { strict as assert } from "node:assert";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { racinePack } from "../../src/motion-pack/catalogue.ts";

process.env.DOTENDI_MISSIONS_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-missions-qc-"));
process.env.DOTENDI_COMMANDES_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-commandes-qc-"));
delete process.env.N8N_EVENEMENT_URL;
const S = await import("../../src/missions/service.ts");
const { executerCerveau } = await import("../../src/missions/cerveaux.ts");
const { creerRelais, dotendiLocal } = await import("../../src/relais/relais.ts");
const { controleDeVersion } = await import("../../src/relais/controle-qualite.ts");
const { creerDepotMemoire } = await import("./depot-memoire.ts");

const PACK = existsSync(racinePack());
const ENT = "aaaaaaaa-0000-4000-8000-00000000000a";
const ADMIN = "d0000000-0000-4000-8000-000000000001";
const CLIENT = "a0000000-0000-4000-8000-000000000001";
const parametres = { typeVideo: "accroche", styleId: "motion-neon-glow", texte: "LIVE", sousTexte: "SAMEDI 21H", format: "vertical", dureeSec: 6, medias: [], sons: true };

type Qc = { decision: string; echecs?: string[] };
const QC_CONFORME: Qc = { decision: "conforme" };
const QC_A_CORRIGER: Qc = { decision: "a_corriger", echecs: ["lisibilite", "lisibilite-contraste"] };

const nouvelEnv = async (surcharges: Record<string, unknown> = {}) => {
  const base = creerDepotMemoire();
  base.admins.add(ADMIN);
  base.membres.set(`${ENT}|${CLIENT}`, "proprietaire");
  const dotendi = { ...(await dotendiLocal()), reveiller: async () => undefined, ...surcharges };
  const relais = creerRelais({ depot: base.depot, dotendi: dotendi as Awaited<ReturnType<typeof dotendiLocal>> });
  const c = base.ajouterCommande({ entrepriseId: ENT, entrepriseSlug: "entreprise-a", objectif: "Contrôle qualité", brief: "Brief pour tester le contrôle qualité des versions.", parametres });
  await relais.passe();
  const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
  return { base, relais, dotendi, c, missionId };
};

/** Exécute les étapes prêtes jusqu'à `jusqua` inclus (n8n 09/10), avec un rendu DISTINCT par tentative. */
const executerJusqua = async (missionId: string, jusqua: "motion-design" | "controle-motion", qc: Qc = QC_CONFORME) => {
  for (let i = 0; i < 6; i++) {
    const { actions } = await S.avancer(missionId);
    const e = actions.find((a) => a.type === "executer_etape") as { etapeId: string } | undefined;
    if (!e) return;
    rmSync(path.join(String(process.env.DOTENDI_MISSIONS_DIR), ".ressources", "rendu.json"), { force: true });
    const { tache } = await S.reserverEtape(missionId, e.etapeId);
    let sortie: Record<string, unknown> | null = null;
    if (e.etapeId === "motion-design") {
      const video = path.join(S.espaceEtape(missionId, "motion-design", tache.tentative), "rendu.mp4");
      writeFileSync(video, `RENDU-${missionId}-T${tache.tentative}`);
      sortie = { video, plan: { styleId: "motion-neon-glow", retenus: [], ecartes: [], avertissements: [], reglesDotendi: [] }, reperesSons: [], rendu: { images: 180, erreursPage: [] }, niveau: null };
    } else if (e.etapeId === "controle-motion") {
      const echecs = qc.echecs ?? [];
      sortie = { mode: "motion-design", controles: [{ id: "brief-style", ok: true, message: "ok" }, ...echecs.map((id) => ({ id, ok: false, message: `${id} en échec` }))], notes: null, decision: qc.decision, corrections: [], blocagesLivraison: ["Visionnage et écoute humains requis avant toute livraison client."] };
    }
    const r = sortie === null ? await executerCerveau(tache.cerveau, tache, null)
      : { contrat: "dotendi.resultat/1", missionId, etapeId: e.etapeId, cerveau: tache.cerveau, tentative: tache.tentative, jeton: tache.jeton, statut: "ok", faits: [], hypotheses: [], recommandations: [], erreurs: [], actionsSensibles: [], simule: false, cout: { dureeMs: 1, appelsLlm: 0, coutUsd: 0, renduSec: 1 }, sortie };
    await S.deposerResultat(missionId, e.etapeId, r);
    if (e.etapeId === jusqua) { await S.avancer(missionId); return; } // n8n avance la mission (ouvre la porte suivante)
  }
};
const version = (base: ReturnType<typeof creerDepotMemoire>, commandeId: string, v: number) => base.resultats.get(`${commandeId}|${v}`);
const enAttente = (base: ReturnType<typeof creerDepotMemoire>, commandeId: string, destinataire: "dotendi" | "client") =>
  [...base.validations.values()].find((x) => x.commandeId === commandeId && x.statut === "en_attente" && x.destinataire === destinataire);

describe("contrôle qualité des versions", { skip: !PACK && "pack Motion Design absent" }, () => {
  it("QC réussi : la version est déposée avec son résultat, statut « termine », liée au rendu et à la validation", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "controle-motion", QC_CONFORME);
    const b = await relais.passe();
    assert.equal(b.resultatsDeposes, 1);
    const v1 = version(base, c.id, 1)!;
    assert.equal(v1.qcStatut, "termine");
    assert.deepEqual([v1.controle.decision, v1.controle.echecs, v1.controle.tentativeRendu], ["conforme", [], 1]);
    const vi = enAttente(base, c.id, "dotendi")!;
    assert.equal(vi.resultatVersion, 1, "la validation interne désigne la version contrôlée");
  });

  it("QC échoué (à corriger) : résultat enregistré tel quel, contrôles en échec listés", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "controle-motion", QC_A_CORRIGER);
    await relais.passe();
    const v1 = version(base, c.id, 1)!;
    assert.equal(v1.qcStatut, "termine");
    assert.equal(v1.controle.decision, "a_corriger");
    assert.deepEqual(v1.controle.echecs, ["lisibilite", "lisibilite-contraste"]);
  });

  it("QC retardé (défaut du 07/11) : passe entre rendu et QC → version « en_attente », puis complétée par la passe suivante", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "motion-design");
    const b1 = await relais.passe();
    assert.equal(b1.resultatsDeposes, 1);
    let v1 = version(base, c.id, 1)!;
    assert.equal(v1.qcStatut, "en_attente", "jamais un QC vide présenté comme un résultat");
    assert.deepEqual(v1.controle, {});
    assert.ok(base.journal.some((j) => j.action === "controle_qualite_en_attente"));
    await executerJusqua(missionId, "controle-motion", QC_A_CORRIGER);
    const b2 = await relais.passe();
    assert.equal(b2.controlesCompletes, 1);
    v1 = version(base, c.id, 1)!;
    assert.equal(v1.qcStatut, "termine");
    assert.equal(v1.controle.decision, "a_corriger");
    assert.ok(base.journal.some((j) => j.action === "controle_qualite_complete"));
    assert.equal(enAttente(base, c.id, "dotendi")!.resultatVersion, 1);
  });

  it("QC absent (contrôle en échec définitif) : version « erreur », jamais « termine » ; aucune validation de résultat ouverte", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "motion-design");
    for (let i = 0; i < 10; i++) {
      const m = S.lireMission(missionId);
      if (m.etapes.find((e) => e.id === "controle-motion")!.statut === "echouee") break;
      const { actions } = await S.avancer(missionId);
      if (!actions.some((a) => a.type === "executer_etape")) break;
      const { tache } = await S.reserverEtape(missionId, "controle-motion");
      await S.signalerEchec(missionId, "controle-motion", { jeton: tache.jeton, code: "E_CONTROLE", message: "contrôle impossible" });
    }
    await relais.passe();
    const v1 = version(base, c.id, 1)!;
    assert.equal(v1.qcStatut, "erreur");
    assert.deepEqual(v1.controle, {});
    assert.ok(![...base.validations.values()].some((x) => x.commandeId === c.id && x.type === "resultat"), "pas de validation interne normale sans QC");
  });

  it("garde : approbation interne et livraison refusées si le QC n'est pas terminé ; dérogation explicite appliquée ET journalisée", async () => {
    let qcVisible = false;
    const surcharge: Record<string, unknown> = {};
    const env = await nouvelEnv(surcharge);
    const { base, c, missionId } = env;
    const reel = env.dotendi.controleDeVersion;
    // Le relais voit un QC non terminé (situation d'un QC perdu côté noyau) alors qu'une validation est ouverte.
    const relais = creerRelais({ depot: base.depot, dotendi: { ...env.dotendi, controleDeVersion: (id: string, v: number) => (qcVisible ? reel(id, v) : { etat: "en_attente" as const, video: null, raison: "simulation" }) } });
    await executerJusqua(missionId, "controle-motion", QC_CONFORME);
    await relais.passe();
    const vi = enAttente(base, c.id, "dotendi")!;
    const d1 = base.deciderSurSite({ validationId: vi.id, auteur: ADMIN, choix: "approuver", commentaire: "ok", parametres: null, canal: "site" });
    await relais.passe();
    assert.deepEqual([base.decisions.get(d1.id)!.statut, base.decisions.get(d1.id)!.motif], ["rejetee", "controle_qualite_non_termine"]);
    assert.equal(S.lireMission(missionId).portes.find((p) => p.type === "resultat")!.statut, "en_attente_humain", "rien appliqué");
    const d2 = base.deciderSurSite({ validationId: vi.id, auteur: ADMIN, choix: "approuver", commentaire: "Visionné intégralement, QC indisponible ce jour.", parametres: null, canal: "site", derogationQc: true });
    await relais.passe();
    assert.equal(base.decisions.get(d2.id)!.statut, "appliquee");
    assert.ok(base.journal.some((j) => j.action === "derogation_controle_qualite_appliquee" && j.objetId === d2.id));
    qcVisible = true;
  });

  it("doublon : passes répétées et notification rejouée → une seule complétion, QC terminé jamais réécrit", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "motion-design");
    await relais.passe();
    await executerJusqua(missionId, "controle-motion", QC_CONFORME);
    const bilans = [await relais.passe(), await relais.passe(), await relais.passe()];
    assert.deepEqual(bilans.map((b) => b.controlesCompletes), [1, 0, 0]);
    assert.equal(bilans.reduce((n, b) => n + b.notifications.creees, 0), 0, "aucun destinataire : rien à notifier");
    const v1 = version(base, c.id, 1)!;
    // Notification rejouée avec un autre contenu (ou une autre version) : la base refuse d'écraser un QC terminé.
    assert.equal(await base.depot.completerControle(c.id, 1, v1.sha256, { qcStatut: "termine", controle: { decision: "a_corriger", echecs: ["x"] } }), false);
    assert.equal(version(base, c.id, 1)!.controle.decision, "conforme");
    assert.equal(base.journal.filter((j) => j.action === "controle_qualite_complete").length, 1);
  });

  it("reprise après panne : écriture du QC en échec puis relais redémarré → complété sans doublon", async () => {
    const { base, c, missionId, dotendi } = await nouvelEnv();
    const completer = base.depot.completerControle;
    let panne = true;
    base.depot.completerControle = async (...a) => { if (panne) throw new Error("fetch failed (ECONNRESET)"); return completer(...a); };
    const r1 = creerRelais({ depot: base.depot, dotendi: dotendi as Awaited<ReturnType<typeof dotendiLocal>> });
    await executerJusqua(missionId, "motion-design");
    await r1.passe();
    await executerJusqua(missionId, "controle-motion", QC_A_CORRIGER);
    const b1 = await r1.passe();
    assert.equal(b1.controlesCompletes, 0);
    assert.ok(b1.erreurs.some((e) => e.includes("ECONNRESET")));
    assert.equal(version(base, c.id, 1)!.qcStatut, "en_attente");
    panne = false;
    const r2 = creerRelais({ depot: base.depot, dotendi: dotendi as Awaited<ReturnType<typeof dotendiLocal>> }); // relais redémarré
    assert.equal((await r2.passe()).controlesCompletes, 1);
    assert.equal(version(base, c.id, 1)!.controle.decision, "a_corriger");
    assert.equal((await r2.passe()).controlesCompletes, 0);
  });

  it("deux versions : V2 n'hérite jamais du QC de V1 ; chacune porte le sien (rendu et tentative)", async () => {
    const { base, relais, c, missionId } = await nouvelEnv();
    await executerJusqua(missionId, "controle-motion", QC_A_CORRIGER);
    await relais.passe();
    base.deciderSurSite({ validationId: enAttente(base, c.id, "dotendi")!.id, auteur: ADMIN, choix: "approuver", commentaire: "ok", parametres: null, canal: "site" });
    await relais.passe();
    await S.avancer(missionId);
    await relais.passe();
    base.deciderSurSite({ validationId: enAttente(base, c.id, "client")!.id, auteur: CLIENT, choix: "corriger", commentaire: "Le texte doit annoncer la date.", parametres: { texte: "LIVE 21H" }, canal: "site" });
    await relais.passe();
    // V2 rendue, QC de V2 pas encore fait : la passe tombe dans la fenêtre.
    await executerJusqua(missionId, "motion-design");
    await relais.passe();
    let v2 = version(base, c.id, 2)!;
    assert.equal(v2.qcStatut, "en_attente", "le QC de V1 n'est pas attribué à V2");
    assert.deepEqual(v2.controle, {});
    assert.notEqual(v2.sha256, version(base, c.id, 1)!.sha256);
    await executerJusqua(missionId, "controle-motion", QC_CONFORME);
    await relais.passe();
    v2 = version(base, c.id, 2)!;
    const v1 = version(base, c.id, 1)!;
    assert.deepEqual([v2.qcStatut, v2.controle.decision, v2.controle.tentativeRendu], ["termine", "conforme", 2]);
    assert.deepEqual([v1.qcStatut, v1.controle.decision, v1.controle.tentativeRendu], ["termine", "a_corriger", 1], "V1 inchangée");
    assert.equal(enAttente(base, c.id, "dotendi")!.resultatVersion, 2, "la nouvelle validation interne désigne V2");
  });
});

describe("controleDeVersion (fonction pure)", () => {
  const V1 = "C:/m/etapes/motion-design/t1/r.mp4";
  const V2 = "C:/m/etapes/motion-design/t2/r.mp4";
  const sortieQc = (decision: string) => ({ decision, controles: [{ id: "a", ok: true }, { id: "b", ok: decision === "conforme" }], blocagesLivraison: [] });
  const mission = (ctrlStatut: string, courant = V2) => ({
    etapes: [{ id: "motion-design", statut: "terminee", tentatives: 2 }, { id: "controle-motion", statut: ctrlStatut, tentatives: 2 }],
    portes: [{ type: "resultat", dependances: ["controle-motion"] }],
    resultatFinal: { fichier: courant, etape: "motion-design" },
  });
  // Rendus t1 et t2 acceptés ; contrôle t1 accepté sur V1 (à corriger) ; contrôle t2 selon le cas.
  const traces = (ctrl2: { video: string; sortie: unknown } | null) => ({
    tentativesAcceptees: (e: string) => (e === "motion-design" ? [1, 2] : ctrl2 ? [1, 2] : [1]),
    videoExaminee: (_e: string, t: number) => (t === 1 ? V1 : ctrl2?.video ?? null),
    sortie: (e: string, t: number) => (e === "motion-design" ? { video: t === 1 ? V1 : V2 } : t === 1 ? sortieQc("a_corriger") : ctrl2?.sortie ?? null),
  });
  it("V1 garde son QC après une correction ; V2 sans QC propre → en attente (jamais celui de V1)", () => {
    const v1 = controleDeVersion(mission("en_cours"), 1, traces(null));
    assert.deepEqual(v1.etat === "termine" && [v1.controle.decision, v1.controle.tentativeRendu, v1.controle.tentativeControle], ["a_corriger", 1, 1]);
    const v2 = controleDeVersion(mission("en_cours"), 2, traces(null));
    assert.deepEqual([v2.etat, v2.etat !== "termine" && v2.raison], ["en_attente", "controle_en_cours"]);
  });
  it("V2 avec son QC → terminé, tentatives 2/2", () => {
    const v2 = controleDeVersion(mission("terminee"), 2, traces({ video: V2, sortie: sortieQc("conforme") }));
    assert.deepEqual(v2.etat === "termine" && [v2.controle.decision, v2.controle.echecs, v2.controle.tentativeRendu], ["conforme", [], 2]);
  });
  it("contrôle échoué, sortie illisible, rendu non accepté, version remplacée sans QC", () => {
    assert.equal(controleDeVersion(mission("echouee"), 2, traces(null)).etat, "erreur");
    assert.equal(controleDeVersion(mission("terminee"), 2, traces({ video: V2, sortie: { decision: 3 } })).etat, "erreur");
    assert.equal(controleDeVersion(mission("terminee"), 3, traces(null)).etat, "en_attente");
    const t = traces(null);
    const remplacee = controleDeVersion(mission("en_cours"), 1, { ...t, tentativesAcceptees: (e: string) => (e === "motion-design" ? [1, 2] : []) });
    assert.deepEqual([remplacee.etat, remplacee.etat !== "termine" && remplacee.raison], ["erreur", "controle_jamais_realise"]);
  });
});
