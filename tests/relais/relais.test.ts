// Relais local : noyau DOTENDI RÉEL (dossiers temporaires, manager réel), base client SIMULÉE en mémoire, rendu et
// contrôle fabriqués par le test (aucun rendu ici). Prouve : secours de transmission idempotent, synchronisation sans
// doublon ni donnée locale, validations interne puis client, publication des rendus, décisions revérifiées, rejeu,
// indisponibilité, correction client avec nouvelle version, et correction d'une divergence de statut.
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { racinePack } from "../../src/motion-pack/catalogue.ts";
import { existsSync } from "node:fs";

process.env.DOTENDI_MISSIONS_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-missions-"));
process.env.DOTENDI_COMMANDES_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-commandes-"));
delete process.env.N8N_EVENEMENT_URL;
const S = await import("../../src/missions/service.ts");
const { executerCerveau } = await import("../../src/missions/cerveaux.ts");
const { creerRelais, dotendiLocal } = await import("../../src/relais/relais.ts");
const { creerDepotMemoire } = await import("./depot-memoire.ts");

const PACK = existsSync(racinePack());
const ENT_A = "aaaaaaaa-0000-4000-8000-00000000000a";
const ENT_B = "bbbbbbbb-0000-4000-8000-00000000000b";
const ADMIN = "d0000000-0000-4000-8000-000000000001";
const CLIENT_A = "a0000000-0000-4000-8000-000000000001";
const CLIENT_B = "b0000000-0000-4000-8000-000000000001";
const VIDEO = path.join(String(process.env.DOTENDI_MISSIONS_DIR), "rendu-test.mp4");
writeFileSync(VIDEO, "FAUSSE-VIDEO-DE-TEST");

const parametres = { typeVideo: "accroche", styleId: "motion-neon-glow", texte: "LIVE", sousTexte: "SAMEDI 21H", format: "vertical", dureeSec: 6, medias: [], sons: true };
const nouvelEnv = async () => {
  const base = creerDepotMemoire();
  base.admins.add(ADMIN);
  base.membres.set(`${ENT_A}|${CLIENT_A}`, "proprietaire");
  base.membres.set(`${ENT_B}|${CLIENT_B}`, "proprietaire");
  const dotendi = await dotendiLocal();
  const reveils: string[] = [];
  const relais = creerRelais({ depot: base.depot, dotendi: { ...dotendi, reveiller: async (m) => { reveils.push(m); } } });
  return { base, dotendi, relais, reveils };
};
/** Ce que font n8n 09/10 pour une étape ; production et contrôle fabriqués (pas de rendu dans les tests unitaires). */
const executerEtapes = async (missionId: string) => {
  for (let i = 0; i < 6; i++) {
    const { actions } = await S.avancer(missionId);
    const e = actions.find((a) => a.type === "executer_etape") as { etapeId: string } | undefined;
    if (!e) return;
    rmSync(path.join(String(process.env.DOTENDI_MISSIONS_DIR), ".ressources", "rendu.json"), { force: true });
    const { tache, executeur } = await S.reserverEtape(missionId, e.etapeId);
    const r = e.etapeId === "manager" ? await executerCerveau(tache.cerveau, tache, executeur)
      : { contrat: "dotendi.resultat/1", missionId, etapeId: e.etapeId, cerveau: tache.cerveau, tentative: tache.tentative, jeton: tache.jeton, statut: "ok", faits: [], hypotheses: [], recommandations: [], erreurs: [], actionsSensibles: [], simule: false, cout: { dureeMs: 1, appelsLlm: 0, coutUsd: 0, renduSec: 1 },
        sortie: e.etapeId === "motion-design" ? { video: VIDEO, plan: { styleId: "motion-neon-glow", retenus: [], ecartes: [], avertissements: [], reglesDotendi: [] }, reperesSons: [], rendu: { images: 180, erreursPage: [] }, niveau: null }
          : { mode: "motion-design", controles: [{ id: "brief-style", ok: true, message: "ok" }], notes: null, decision: "conforme", corrections: [], blocagesLivraison: ["Visionnage et écoute humains requis avant toute livraison client."] } };
    await S.deposerResultat(missionId, e.etapeId, r);
  }
};

describe("relais local", { skip: !PACK && "pack Motion Design absent" }, () => {
  it("secours : une commande non reçue par 08 est transmise UNE fois (idempotent, même clé que l'envoi direct)", async () => {
    const { base, relais } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Annonce A", brief: "Brief de test de l'entreprise A.", parametres });
    const b1 = await relais.passe();
    assert.equal(b1.transmises, 1);
    const cmd = base.commandes.get(c.id)!;
    assert.match(String(cmd.dotendiCommandeId), /^cmd-/);
    assert.ok(cmd.dotendiMissionId);
    // L'envoi direct par le site (webhook 08) utiliserait la même clé : même commande, même mission.
    const C = await import("../../src/commandes/service.ts");
    const direct = await C.creerCommande({ contrat: "dotendi.commande/1", client: { id: "entreprise-a", nom: "entreprise-a" }, service: "motion-design", objectif: "Annonce A", brief: "Brief de test de l'entreprise A.", parametres, cleIdempotence: `site-${c.id}`, test: true, origine: "site-public" });
    assert.equal(direct.deja, true);
    assert.equal(direct.commande.id, cmd.dotendiCommandeId);
    const b2 = await relais.passe();
    assert.equal(b2.transmises, 0);
  });

  it("envoi direct en échec consigné par le site : reprise IMMÉDIATE (pas d'attente de 60 s) ; sinon attente du délai", async () => {
    const { base, relais } = await nouvelEnv();
    const recente = { creeLe: new Date().toISOString() };
    const echouee = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Envoi direct échoué", brief: "Brief dont l'envoi direct a échoué.", parametres, ...recente });
    const enCours = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Envoi direct en cours", brief: "Brief dont l'envoi direct est en cours.", parametres, ...recente });
    base.envoiEchoue.add(echouee.id);
    const b = await relais.passe();
    assert.equal(b.transmises, 1);
    assert.match(String(base.commandes.get(echouee.id)!.dotendiCommandeId), /^cmd-/);
    assert.equal(base.commandes.get(enCours.id)!.dotendiCommandeId, null, "envoi direct peut-être en cours : le relais attend le délai");
  });

  it("commande refusée par DOTENDI (fichier local en commande publique) : erreur définitive, sans nouvel essai", async () => {
    const { base, relais } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Refus", brief: "Brief avec un fichier local interdit.", parametres: { ...parametres, medias: [{ type: "video", chemin: "workspace/productions/autre/rush.mp4" }] } });
    const b = await relais.passe();
    assert.equal(b.refusees, 1);
    assert.equal(base.commandes.get(c.id)!.statut, "erreur_transmission");
    assert.equal((await relais.passe()).refusees, 0);
  });

  it("parcours : validation interne (admin) → rendu publié → validation client → livraison ; aucun doublon, aucune donnée locale", async () => {
    const { base, relais, reveils } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Parcours A", brief: "Brief du parcours complet A.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    await executerEtapes(missionId);
    const b = await relais.passe();
    assert.equal(base.commandes.get(c.id)!.statut, "attente_validation");
    assert.equal(b.resultatsDeposes, 1);
    const r1 = base.resultats.get(`${c.id}|1`)!;
    assert.equal(r1.visibleClient, false, "invisible du client avant la validation interne");
    assert.match(r1.sha256, /^[0-9a-f]{64}$/);
    const vInterne = [...base.validations.values()].find((v) => v.commandeId === c.id && v.statut === "en_attente")!;
    assert.deepEqual([vInterne.type, vInterne.destinataire], ["resultat", "dotendi"]);
    // Aucun chemin local ni identifiant interne dans ce qui part vers la base client.
    const exporte = JSON.stringify([...base.evenements.values(), ...base.missions.values()]);
    assert.ok(!/[A-Z]:\\|workspace|missionId|decideur|rendu-test\.mp4/.test(exporte), exporte.slice(0, 300));
    // Passe répétée : rien en double.
    const n = base.evenements.size;
    assert.equal((await relais.passe()).evenements, 0);
    assert.equal(base.evenements.size, n);

    // Validation interne par l'administrateur DOTENDI.
    base.deciderSurSite({ validationId: vInterne.id, auteur: ADMIN, choix: "approuver", commentaire: "Rendu conforme au brief.", parametres: null, canal: "site" });
    const b2 = await relais.passe();
    assert.equal(b2.decisions.appliquees, 1);
    assert.deepEqual(reveils, [missionId], "n8n réveillé pour reprendre le workflow");
    assert.equal(base.resultats.get(`${c.id}|1`)!.visibleClient, true, "publié au client après la validation interne");
    // Ce que fait n8n une fois réveillé : avancer la mission (ouvre la porte « livraison »), puis le relais synchronise.
    await S.avancer(missionId);
    await relais.passe();
    const vClient = [...base.validations.values()].find((v) => v.commandeId === c.id && v.statut === "en_attente")!;
    assert.deepEqual([vClient.type, vClient.destinataire, vClient.options], ["livraison", "client", ["livrer", "corriger"]]);

    // Validation finale sans paiement confirmé : rejetée (aucun justificatif ni décision client ne suffit).
    const sansPaiement = base.deciderSurSite({ validationId: vClient.id, auteur: CLIENT_A, choix: "livrer", commentaire: "", parametres: null, canal: "site" });
    await relais.passe();
    assert.equal(base.decisions.get(sansPaiement.id)!.motif, "paiement_non_confirme");
    assert.equal(base.commandes.get(c.id)!.statut, "attente_validation");
    // Paiement confirmé par un administrateur (côté base) : la validation finale du client est alors appliquée.
    base.paiementsConfirmes.add(c.id);
    base.deciderSurSite({ validationId: vClient.id, auteur: CLIENT_A, choix: "livrer", commentaire: "", parametres: null, canal: "site" });
    await relais.passe();
    assert.equal(base.commandes.get(c.id)!.statut, "livree");
    assert.ok(S.lireMission(missionId).livraison, "livraison réellement faite dans DOTENDI");
  });

  it("décisions falsifiées : client sur une validation interne, client d'une autre entreprise → rejetées, DOTENDI inchangé", async () => {
    const { base, relais } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Fraude", brief: "Brief pour tester les fraudes.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    await executerEtapes(missionId);
    await relais.passe();
    const vInterne = [...base.validations.values()].find((v) => v.commandeId === c.id && v.statut === "en_attente")!;
    const d1 = base.deciderSurSite({ validationId: vInterne.id, auteur: CLIENT_A, choix: "approuver", commentaire: "", parametres: null, canal: "site" });
    await relais.passe();
    assert.equal(base.decisions.get(d1.id)!.statut, "rejetee");
    assert.equal(base.decisions.get(d1.id)!.motif, "auteur_non_autorise");
    const d2 = base.deciderSurSite({ validationId: vInterne.id, auteur: CLIENT_B, choix: "approuver", commentaire: "", parametres: null, canal: "site" });
    await relais.passe();
    assert.equal(base.decisions.get(d2.id)!.statut, "rejetee");
    assert.equal(S.lireMission(missionId).portes.find((p) => p.type === "resultat")!.statut, "en_attente_humain", "aucune décision appliquée");
  });

  it("indisponibilité de DOTENDI pendant l'application : décision reportée, appliquée à la passe suivante ; rejeu après interruption reconnu", async () => {
    const { base, dotendi } = await nouvelEnv();
    let panne = true;
    const relais = creerRelais({ depot: base.depot, dotendi: { ...dotendi, reveiller: async () => undefined, decider: async (...a) => { if (panne) throw new Error("ECONNREFUSED"); return dotendi.decider(...a); } } });
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Panne", brief: "Brief pour tester les pannes.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    await executerEtapes(missionId);
    await relais.passe();
    const v = [...base.validations.values()].find((x) => x.commandeId === c.id && x.statut === "en_attente")!;
    const d = base.deciderSurSite({ validationId: v.id, auteur: ADMIN, choix: "approuver", commentaire: "ok", parametres: null, canal: "site" });
    const b1 = await relais.passe();
    assert.equal(b1.decisions.reportees, 1);
    assert.equal(base.decisions.get(d.id)!.statut, "recue");
    panne = false;
    assert.equal((await relais.passe()).decisions.appliquees, 1);
    // Interruption simulée : décision appliquée dans DOTENDI mais restée « recue » côté client → reconnue, pas réappliquée.
    base.decisions.get(d.id)!.statut = "recue";
    const b3 = await relais.passe();
    assert.equal(b3.decisions.appliquees, 1);
    assert.equal(S.lireMission(missionId).validations.filter((x) => x.type === "resultat" && x.statut === "decidee").length, 1);
  });

  it("correction client avec nouveaux paramètres : nouvelle production, version 2 déposée, version 1 conservée", async () => {
    const { base, relais } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Correction", brief: "Brief pour tester les corrections.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    await executerEtapes(missionId);
    await relais.passe();
    const vi = [...base.validations.values()].find((x) => x.commandeId === c.id && x.statut === "en_attente")!;
    base.deciderSurSite({ validationId: vi.id, auteur: ADMIN, choix: "approuver", commentaire: "ok", parametres: null, canal: "site" });
    await relais.passe();
    await S.avancer(missionId); // n8n réveillé
    await relais.passe();
    const vc = [...base.validations.values()].find((x) => x.commandeId === c.id && x.statut === "en_attente" && x.destinataire === "client")!;
    base.deciderSurSite({ validationId: vc.id, auteur: CLIENT_A, choix: "corriger", commentaire: "Le texte doit annoncer la date.", parametres: { texte: "LIVE 21H" }, canal: "site" });
    const b = await relais.passe();
    assert.equal(b.decisions.appliquees, 1);
    assert.equal((S.lireMission(missionId).parametres.production as { texte: string }).texte, "LIVE 21H");
    await executerEtapes(missionId);
    await relais.passe();
    assert.ok(base.resultats.has(`${c.id}|1`) && base.resultats.has(`${c.id}|2`), "versions 1 et 2 conservées");
    assert.equal(base.resultats.get(`${c.id}|2`)!.visibleClient, false, "v2 invisible avant une nouvelle validation interne");
  });

  it("divergence : la base client dit « terminée » alors que DOTENDI attend une validation → corrigé et journalisé", async () => {
    const { base, relais } = await nouvelEnv();
    const c = base.ajouterCommande({ entrepriseId: ENT_B, entrepriseSlug: "entreprise-b", objectif: "Divergence", brief: "Brief pour tester la cohérence.", parametres });
    await relais.passe();
    await executerEtapes(base.commandes.get(c.id)!.dotendiMissionId!);
    await relais.passe();
    base.commandes.get(c.id)!.statut = "livree"; // incohérence volontaire (non terminale pour le filtre : reste synchronisée)
    await relais.passe();
    assert.equal(base.commandes.get(c.id)!.statut, "attente_validation");
  });
});

describe("notifications et contrôle croisé", { skip: !PACK && "pack Motion Design absent" }, () => {
  const ADMIN_MAIL = { userId: ADMIN, email: "admin@dotendi.test", nom: "Admin DOTENDI" };
  const CLIENT_MAIL = { userId: CLIENT_A, email: "client-a@test", nom: "Client A" };

  it("e-mails : validation interne → administrateur ; résultat disponible → client ; jamais en double ; sans fournisseur, rien n'est marqué envoyé", async () => {
    const base = creerDepotMemoire();
    base.admins.add(ADMIN);
    base.membres.set(`${ENT_A}|${CLIENT_A}`, "proprietaire");
    base.contacts.set(ENT_A, [CLIENT_MAIL]);
    const dotendi = await dotendiLocal();
    const relais = creerRelais({ depot: base.depot, dotendi: { ...dotendi, reveiller: async () => undefined }, administrateurs: [ADMIN_MAIL], urlSite: "https://site.test/", expediteur: null });
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Notif A", brief: "Brief pour les notifications.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    await executerEtapes(missionId);
    const b = await relais.passe();
    const n = [...base.notifications.values()];
    assert.equal(b.notifications.creees, 1);
    assert.deepEqual([n[0].modele, n[0].destinataire.email], ["validation_interne", "admin@dotendi.test"]);
    assert.ok(n[0].contenu.includes(`https://site.test/admin/commandes/${c.id}`) && /CMD-[0-9A-F]{8}/.test(n[0].sujet));
    assert.ok(!/[A-Z]:\|workspace|m-d{8}|.mp4/.test(n[0].sujet + n[0].contenu), "ni chemin, ni mission, ni fichier");
    assert.equal(b.notifications.enAttenteSansFournisseur, 1);
    assert.equal(n[0].statut, "a_envoyer", "aucun fournisseur : rien n'est prétendu envoyé");
    assert.equal((await relais.passe()).notifications.creees, 0, "pas de doublon");
    const vi = [...base.validations.values()].find((v) => v.commandeId === c.id && v.statut === "en_attente")!;
    base.deciderSurSite({ validationId: vi.id, auteur: ADMIN, choix: "approuver", commentaire: "ok", parametres: null, canal: "site" });
    await relais.passe();
    await S.avancer(missionId);
    await relais.passe();
    assert.ok([...base.notifications.values()].some((x) => x.modele === "resultat_disponible" && x.destinataire.email === "client-a@test"));
  });

  it("envoi : échecs avec nouvelles tentatives espacées, puis abandon journalisé ; un échec n'approuve rien", async () => {
    const base = creerDepotMemoire();
    const { envoyerEnAttente } = await import("../../src/relais/notifications.ts");
    await base.depot.ajouterNotification({ entrepriseId: ENT_A, validationId: null, canal: "email", destinataire: ADMIN_MAIL, modele: "incident", sujet: "s", contenu: "c", cleDedup: "k1" });
    let t = Date.parse("2026-11-06T12:00:00Z");
    const enPanne = { fournisseur: "test", envoyer: async () => { throw new Error("HTTP 503"); } };
    for (let i = 1; i <= 3; i++) {
      const bilan = await envoyerEnAttente(base.depot, enPanne, t);
      assert.equal(bilan.echecs, 1, `essai ${i}`);
      const n = base.notifications.get("k1")!;
      assert.equal(n.tentatives, i);
      assert.equal((await envoyerEnAttente(base.depot, enPanne, t)).echecs, 0, "pas de nouvel essai avant l'échéance");
      t = Date.parse(n.prochaineTentative) + 1;
    }
    assert.equal((await envoyerEnAttente(base.depot, enPanne, t)).abandonnees, 1);
    assert.equal(base.notifications.get("k1")!.statut, "abandonnee");
    assert.ok(base.journal.some((j) => j.action === "notification_abandonnee"));
    await base.depot.ajouterNotification({ entrepriseId: ENT_A, validationId: null, canal: "email", destinataire: ADMIN_MAIL, modele: "incident", sujet: "s", contenu: "c", cleDedup: "k2" });
    const ok = await envoyerEnAttente(base.depot, { fournisseur: "test", envoyer: async () => ({ id: "msg-1" }) }, t);
    assert.equal(ok.envoyees, 1);
    assert.deepEqual([base.notifications.get("k2")!.statut, base.notifications.get("k2")!.idFournisseur], ["envoyee", "msg-1"]);
  });

  it("contrôle croisé n8n : mission en production sans exécution depuis 15 min → incident journalisé et notifié une fois par heure", async () => {
    const base = creerDepotMemoire();
    base.admins.add(ADMIN);
    const dotendi = await dotendiLocal();
    const silence = async () => ({ executions: 0, erreurs: [], derniere: null });
    const relais = creerRelais({ depot: base.depot, dotendi: { ...dotendi, reveiller: async () => undefined }, administrateurs: [ADMIN_MAIL], urlSite: "https://site.test", lireN8n: silence });
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Silence", brief: "Brief pour le contrôle croisé.", parametres });
    await relais.passe();
    const missionId = base.commandes.get(c.id)!.dotendiMissionId!;
    // Le manager a terminé, la production attend : personne ne l'exécute (n8n arrêté).
    const { actions } = await S.avancer(missionId);
    assert.equal((actions[0] as { etapeId: string }).etapeId, "manager");
    const { tache } = await S.reserverEtape(missionId, "manager");
    await S.deposerResultat(missionId, "manager", await executerCerveau(tache.cerveau, tache, null));
    await S.avancer(missionId);
    const b = await relais.passe();
    assert.equal(b.incidents, 1);
    assert.ok(base.journal.some((j) => j.action === "incident_mission_sans_execution"));
    assert.equal([...base.notifications.values()].filter((n) => n.modele === "incident").length, 1);
    await relais.passe();
    assert.equal([...base.notifications.values()].filter((n) => n.modele === "incident").length, 1, "une alerte par heure, pas à chaque passe");
  });
});

describe("envoi direct par le site", { skip: !PACK && "pack absent" }, () => {
  it("commande transmise par le site sans identifiant de mission : le relais l'enregistre, les décisions deviennent applicables", async () => {
    const { base, relais } = await nouvelEnv();
    const C = await import("../../src/commandes/service.ts");
    const c = base.ajouterCommande({ entrepriseId: ENT_A, entrepriseSlug: "entreprise-a", objectif: "Direct", brief: "Brief envoyé directement par le site.", parametres });
    const direct = await C.creerCommande({ contrat: "dotendi.commande/1", client: { id: "entreprise-a", nom: "A" }, service: "motion-design", objectif: "Direct", brief: "Brief envoyé directement par le site.", parametres, cleIdempotence: `site-${c.id}`, test: true, origine: "site-public" });
    Object.assign(base.commandes.get(c.id)!, { dotendiCommandeId: direct.commande.id, dotendiMissionId: null, statut: "transmise" });
    await relais.passe();
    assert.equal(base.commandes.get(c.id)!.dotendiMissionId, direct.commande.missionId);
  });
});
