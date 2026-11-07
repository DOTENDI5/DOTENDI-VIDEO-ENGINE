// Socle de l'orchestrateur central sans n8n : validation des commandes, idempotence, routage vers le manager, mission de
// pilotage, analyse du manager Motion Design (aucun rendu) et statut final. Dossiers temporaires : aucune donnée réelle.
import { strict as assert } from "node:assert";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { racinePack } from "../../src/motion-pack/catalogue.ts";

process.env.DOTENDI_MISSIONS_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-missions-"));
process.env.DOTENDI_COMMANDES_DIR = mkdtempSync(path.join(os.tmpdir(), "dotendi-commandes-"));
const C = await import("../../src/commandes/service.ts");
const S = await import("../../src/missions/service.ts");
const { executerCerveau } = await import("../../src/missions/cerveaux.ts");
const { verifierResultat } = await import("../../src/missions/contrats.ts");

const PACK = existsSync(racinePack());
let n = 0;
const commande = (extra: Record<string, unknown> = {}) => ({
  contrat: "dotendi.commande/1", client: { id: "test-socle", nom: "Client de test" }, service: "motion-design",
  objectif: `[TEST] Annonce produit ${++n}`, brief: "Annonce courte d'un nouveau jus de bissap pour Facebook.",
  parametres: { styleId: "motion-neon-glow", texte: "Nouveau bissap", sousTexte: "Dès lundi", format: "vertical", dureeSec: 6 },
  test: true, origine: "test-unitaire", ...extra,
});
/** Ce que font les workflows 02 et 03 : avancer, réserver, exécuter le manager, déposer le résultat. */
const executerManager = async (missionId: string) => {
  const { actions } = await S.avancer(missionId);
  assert.deepEqual(actions.map((a) => a.type), ["executer_etape"]);
  const { tache, executeur } = await S.reserverEtape(missionId, "manager");
  const r = await executerCerveau(tache.cerveau, tache, executeur);
  assert.deepEqual(verifierResultat(r), [], "résultat du manager conforme au contrat");
  await S.deposerResultat(missionId, "manager", r);
  return { r, suite: await S.avancer(missionId) };
};

describe("réception et validation", () => {
  it("refuse une commande invalide, consigne le refus et ne crée rien", async () => {
    await assert.rejects(C.creerCommande({ contrat: "dotendi.commande/1", service: "inconnu", test: true }), (e: Error & { status?: number }) => /client.*objectif|service/s.test(e.message));
    await assert.rejects(C.creerCommande(null), /Commande invalide/);
    const refus = readFileSync(path.join(C.racineCommandes(), "refus.jsonl"), "utf8").trim().split("\n");
    assert.equal(refus.length, 2);
    assert.equal(C.listeCommandes().length, 0);
  });

  it("commande inconnue ou identifiant mal formé : 404, sans fuite de chemin", async () => {
    for (const id of ["cmd-inexistante", "../etc"]) {
      await assert.rejects(C.synchroniser(id), (e: Error & { status?: number }) => e.status === 404 && !/[\\/]/.test(e.message.replace(id, "")));
    }
  });

  it("mission inconnue : 404 (vérifiée avant le verrou), sans fuite de chemin", async () => {
    await assert.rejects(S.avancer("m-inexistante-0000"), (e: Error & { status?: number }) => e.status === 404 && !/ENOENT|[\\/]/.test(e.message));
  });

  it("origine site-public : fichier local refusé (400, consigné), musique « auto » acceptée", async () => {
    const avant = C.listeCommandes().length;
    await assert.rejects(C.creerCommande(commande({ origine: "site-public", parametres: { ...commande().parametres, medias: [{ type: "video", chemin: "workspace/productions/autre-client/rush.mp4" }] } })), (e: Error & { status?: number }) => e.status === 400 && /fichier local/.test(e.message));
    assert.equal(C.listeCommandes().length, avant);
    const ok = await C.creerCommande(commande({ origine: "site-public", service: "montage-video", parametres: { ...commande().parametres, medias: [{ type: "musique", chemin: "auto" }] } }));
    assert.equal(ok.commande.origine, "site-public");
    // Origine interne : comportement inchangé (le manager vérifie les fichiers).
    await C.creerCommande(commande({ service: "montage-video", parametres: { ...commande().parametres, medias: [{ type: "video", chemin: "workspace/productions/x.mp4" }] } }));
  });

  it("service sans manager construit : enregistrée, « service indisponible », aucune mission", async () => {
    const { commande: c } = await C.creerCommande(commande({ service: "montage-video" }));
    assert.equal(c.statut, "service_indisponible");
    assert.equal(c.missionId, null);
    assert.equal(c.manager, "mg-montage-video");
    assert.match(c.raison ?? "", /indisponible/);
  });
});

describe("chaîne commande → manager → résultat", { skip: !PACK && "pack Motion Design absent" }, () => {
  it("commande complète : manager « pret », porte de distribution franchie, production confiée au worker avec les paramètres du manager", async () => {
    const { commande: c, deja } = await C.creerCommande(commande());
    assert.equal(deja, false);
    assert.match(c.id, /^cmd-\d{8}-test-socle-[0-9a-f]{6}$/);
    assert.equal(c.statut, "transmise");
    const m = S.lireMission(c.missionId!);
    assert.equal(m.typeProduction, "commande-motion-design");
    assert.equal(m.parametres.commandeId, c.id);

    const { r, suite } = await executerManager(c.missionId!);
    assert.equal(r.statut, "ok");
    assert.equal(r.simule, false);
    const s = r.sortie as { decision: string; distribution: { worker: string; parametres: Record<string, unknown> }[]; capacite: { places: number }; verifications: { id: string; ok: boolean }[] };
    assert.equal(s.decision, "pret");
    assert.deepEqual(s.distribution.map((x) => x.worker), ["cr-motion-design"]);
    assert.equal(s.capacite.places, 1);
    assert.ok(s.verifications.every((x) => x.ok), JSON.stringify(s.verifications));
    // Porte « distribution » franchie automatiquement : la production est demandée, rien d'autre.
    assert.deepEqual(suite.actions.map((a) => [a.type, (a as { etapeId?: string }).etapeId]), [["executer_etape", "motion-design"]]);
    const mm = S.lireMission(c.missionId!);
    assert.equal(mm.portes.find((p) => p.id === "porte-distribution")!.statut, "franchie");
    // Le worker reçoit les paramètres normalisés du manager.
    const { tache } = await S.reserverEtape(c.missionId!, "motion-design");
    assert.equal(tache.cerveau, "cr-motion-design");
    assert.equal(tache.entree.styleId, "motion-neon-glow");
    assert.equal(tache.entree.texte, "Nouveau bissap");
    assert.equal(tache.entree.format, "vertical");

    const fin = await C.synchroniser(c.id);
    assert.equal(fin.statut, "en_production");
    assert.equal(fin.resultatManager?.decision, "pret");
    const types = C.evenementsCommande(c.id).map((e) => e.type);
    assert.deepEqual(types.slice(0, 3), ["commande_validee", "service_determine", "transmise_au_manager"]);
    assert.ok(types.includes("resultat_manager_enregistre"));
    assert.equal(types.filter((t) => t === "resultat_manager_enregistre").length, 1);
    // Statut synchronisé automatiquement à chaque modification de la mission ; relire ne réécrit rien.
    const n0 = C.evenementsCommande(c.id).length;
    await C.synchroniser(c.id);
    assert.equal(C.evenementsCommande(c.id).length, n0);
  });

  it("même commande envoyée deux fois : même identifiant, même mission", async () => {
    const x = commande({ cleIdempotence: "test-double-envoi-0001" });
    const a = await C.creerCommande(x);
    const b = await C.creerCommande(x);
    assert.equal(b.deja, true);
    assert.equal(b.commande.id, a.commande.id);
    assert.equal(b.commande.missionId, a.commande.missionId);
  });

  it("texte absent : manager « incomplet », manquant expliqué, aucune distribution", async () => {
    const { commande: c } = await C.creerCommande(commande({ parametres: { styleId: "motion-neon-glow", format: "vertical", dureeSec: 6 } }));
    const { r, suite } = await executerManager(c.missionId!);
    const s = r.sortie as { decision: string; manquants: string[]; distribution: unknown[] };
    assert.equal(s.decision, "incomplet");
    assert.match(s.manquants.join(" "), /Texte principal absent/);
    assert.equal(s.distribution.length, 0);
    assert.equal((await C.synchroniser(c.id)).statut, "a_completer");
    // Porte « distribution » fermée : blocage humain (abandonner seulement), aucune production.
    assert.deepEqual(suite.actions.map((a) => a.type), ["demander_validation"]);
    const mm = S.lireMission(c.missionId!);
    assert.equal(mm.statut, "bloquee");
    assert.equal(mm.etapes.find((e) => e.id === "motion-design")!.tentatives, 0);
    const v = mm.validations.find((x) => x.statut === "en_attente")!;
    assert.deepEqual([v.type, v.options], ["blocage", ["abandonner"]]);
    await S.decider(c.missionId!, v.id, { choix: "abandonner", commentaire: "test : commande incomplète", decideur: "test-unitaire" });
    assert.equal((await C.synchroniser(c.id)).statut, "annulee");
  });

  it("fichier fourni introuvable : manager « incomplet »", async () => {
    const { commande: c } = await C.creerCommande(commande({ parametres: { styleId: "motion-neon-glow", texte: "X", format: "vertical", dureeSec: 6, medias: [{ type: "video", chemin: "workspace/productions/test-socle/absent.mp4" }] } }));
    const { r } = await executerManager(c.missionId!);
    const s = r.sortie as { decision: string; manquants: string[] };
    assert.equal(s.decision, "incomplet");
    assert.match(s.manquants.join(" "), /fichier introuvable/);
  });

  it("style inconnu : manager « refuse »", async () => {
    const { commande: c } = await C.creerCommande(commande({ parametres: { styleId: "motion-inexistant", texte: "X", format: "vertical", dureeSec: 6 } }));
    const { r } = await executerManager(c.missionId!);
    assert.equal((r.sortie as { decision: string }).decision, "refuse");
    assert.equal((await C.synchroniser(c.id)).statut, "refusee_par_manager");
  });

  it("étape du manager déjà réservée : seconde réservation refusée (409)", async () => {
    const { commande: c } = await C.creerCommande(commande());
    await S.avancer(c.missionId!);
    await S.reserverEtape(c.missionId!, "manager");
    assert.equal((await C.synchroniser(c.id)).statut, "chez_le_manager");
    await assert.rejects(S.reserverEtape(c.missionId!, "manager"), (e: Error & { status?: number }) => e.status === 409);
  });
});

describe("manager : profil client, fichiers, worker", () => {
  it("profil client appliqué aux seuls rôles laissés libres par la commande ; police absente non substituée", async () => {
    const { appliquerProfil } = await import("../../src/managers/motion-design.ts");
    const r = appliquerProfil({ couleurs: { accent: "#ff0000" } }, { statut: "brouillon", identite: { palette: { fond: "#101010", texte: "#fafafa", accent: "#00ff00", secondaire: "" }, polices: { titre: "Comic Sans" } }, objectif: { ton: "chaleureux" } });
    assert.deepEqual(r.parametres.couleurs, { accent: "#ff0000", fond: "#101010", principale: "#fafafa" });
    assert.equal(r.parametres.typographie, null);
    assert.equal(r.parametres.directionArtistique, "chaleureux");
    assert.ok(r.ecartes.some((x) => /accent/.test(x)) && r.ecartes.some((x) => /Comic Sans/.test(x)));
    const p = appliquerProfil({}, { identite: { palette: {}, polices: { titre: "Anton" } } });
    assert.equal(p.parametres.typographie, "Anton");
  });

  it("fichiers : introuvable, hors du projet, extension incompatible", async () => {
    const { verifierFichiers } = await import("../../src/managers/motion-design.ts");
    const r = verifierFichiers([{ type: "video", chemin: "workspace/rien.mp4" }, { type: "image", chemin: "C:/Windows/win.ini" }, { type: "image", chemin: "package.json" }, { type: "musique", chemin: "auto" }]);
    assert.equal(r.nombre, 4);
    assert.equal(r.problemes.length, 3);
    assert.match(r.problemes.join(" | "), /introuvable.*hors du projet.*extension incompatible/);
  });

  it("worker indisponible (carte) : manager « refuse », aucune distribution", { skip: !PACK && "pack absent" }, async () => {
    const { analyserCommandeMotion } = await import("../../src/managers/motion-design.ts");
    const a = analyserCommandeMotion({ commandeId: "cmd-test", service: "motion-design", client: null, objectif: "o", brief: "b", parametres: commande().parametres }, { statut: "indisponible", raisonStatut: "maintenance (test)", ressource: "rendu" });
    assert.equal(a.decision, "refuse");
    assert.equal(a.distribution.length, 0);
    assert.equal(a.verifications.find((x) => x.id === "worker")!.ok, false);
  });
});

describe("correction client paramétrée (nouvelle version)", { skip: !PACK && "pack absent" }, () => {
  /** Dépôt d'un résultat fabriqué par le test pour une étape (aucun rendu réel ici). */
  const deposer = async (missionId: string, etapeId: string, sortie: Record<string, unknown>) => {
    // Un test précédent garde la ressource « rendu » (bail non rendu) : on la libère dans ce dossier TEMPORAIRE.
    rmSync(path.join(String(process.env.DOTENDI_MISSIONS_DIR), ".ressources", "rendu.json"), { force: true });
    const { tache } = await S.reserverEtape(missionId, etapeId);
    await S.deposerResultat(missionId, etapeId, { contrat: "dotendi.resultat/1", missionId, etapeId, cerveau: tache.cerveau, tentative: tache.tentative, jeton: tache.jeton, statut: "ok", sortie, faits: ["résultat fabriqué par le test unitaire"], hypotheses: [], recommandations: [], erreurs: [], actionsSensibles: [], simule: true, cout: { dureeMs: 1, appelsLlm: 0, coutUsd: 0, renduSec: 0 } });
    return tache;
  };
  const jusquALivraison = async () => {
    const { commande: c } = await C.creerCommande(commande());
    const id = c.missionId!;
    await executerManager(id);
    await deposer(id, "motion-design", { video: "x.mp4", plan: { styleId: "motion-neon-glow", retenus: [], ecartes: [], avertissements: [], reglesDotendi: [] }, reperesSons: [], rendu: { images: 180, erreursPage: [] }, niveau: null });
    await deposer(id, "controle-motion", { mode: "motion-design", controles: [{ id: "brief-style", ok: true, message: "ok" }], notes: null, decision: "conforme", corrections: [], blocagesLivraison: ["Visionnage et écoute humains requis avant toute livraison client."] });
    const r1 = await S.avancer(id);
    const vRes = S.lireMission(id).validations.find((v) => v.statut === "en_attente")!;
    assert.equal(vRes.type, "resultat");
    await S.decider(id, vRes.id, { choix: "approuver", commentaire: "validation interne (test)", decideur: "admin-test" });
    await S.avancer(id);
    const vLiv = S.lireMission(id).validations.find((v) => v.statut === "en_attente")!;
    void r1;
    return { c, id, vLiv };
  };

  it("validation finale du client : « corriger » proposé en plus de livrer / archiver", async () => {
    const { vLiv } = await jusquALivraison();
    assert.equal(vLiv.type, "livraison");
    assert.deepEqual(vLiv.options, ["livrer", "archiver_sans_livrer", "corriger"]);
  });

  it("correction sans paramètre ou avec des paramètres identiques : refusée (le rendu serait identique)", async () => {
    const { id, vLiv } = await jusquALivraison();
    await assert.rejects(S.decider(id, vLiv.id, { choix: "corriger", commentaire: "plus lisible svp", decideur: "client-test" }), /au moins un paramètre/);
    await assert.rejects(S.decider(id, vLiv.id, { choix: "corriger", commentaire: "plus lisible svp", decideur: "client-test", parametres: { texte: "Nouveau bissap" } }), /identiques/);
    await assert.rejects(S.decider(id, vLiv.id, { choix: "corriger", commentaire: "plus lisible svp", decideur: "client-test", parametres: { medias: [] } }), /non modifiables/);
  });

  it("correction avec nouveau texte : manager relancé avec les nouveaux paramètres, historique conservé, ancienne validation remplacée", async () => {
    const { c, id, vLiv } = await jusquALivraison();
    await S.decider(id, vLiv.id, { choix: "corriger", commentaire: "Texte trop générique", decideur: "client-test", parametres: { texte: "BISSAP 100 % LOCAL", couleurs: { accent: "#ffcc00" } } });
    const m = S.lireMission(id);
    assert.equal(m.cyclesCorrection, 1);
    assert.equal((m.parametres.production as { texte: string }).texte, "BISSAP 100 % LOCAL");
    assert.equal((m.parametres.corrections as { avant: { texte: string } }[])[0].avant.texte, "Nouveau bissap");
    assert.ok(m.etapes.every((e) => e.statut === "en_attente"), "manager, production et contrôle à refaire");
    assert.equal(m.validations.find((v) => v.id === vLiv.id)!.statut, "decidee");
    const { actions } = await S.avancer(id);
    assert.deepEqual(actions.map((a) => (a as { etapeId?: string }).etapeId), ["manager"]);
    const { tache } = await S.reserverEtape(id, "manager");
    assert.equal((tache.entree.parametres as { texte: string }).texte, "BISSAP 100 % LOCAL");
    assert.equal(tache.tentative, 2, "nouvelle tentative : la version précédente reste dans t1");
    assert.equal((await C.synchroniser(c.id)).statut, "chez_le_manager");
  });
});
