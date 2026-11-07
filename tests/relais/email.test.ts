// Décisions par e-mail : rien n'est approuvé sans commande structurée, bon code, expéditeur autorisé et message authentifié.
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { analyserReponse, composerEmailValidation, hacherCode, nouveauCode, nouvelleReference, verifierReponse, type CodeEnregistre, type ReponseEmail } from "../../src/relais/email.ts";

const REF = nouvelleReference();
const CODE = nouveauCode();
const ADMIN = "admin@dotendi.example";
const maintenant = new Date("2026-11-06T12:00:00Z");
const enregistre = (x: Partial<CodeEnregistre> = {}): CodeEnregistre => ({ reference: REF, destinataire: ADMIN, codeHash: hacherCode(REF, CODE), expireLe: "2026-11-07T12:00:00Z", tentatives: 0, utiliseLe: null, revoqueLe: null, options: ["approuver", "corriger", "abandonner"], ...x });
const reponse = (texte: string, x: Partial<ReponseEmail> = {}): ReponseEmail => ({ de: `Admin DOTENDI <${ADMIN}>`, sujet: `RE: [HINAYA ${REF}] Rendu à valider — Entreprise A`, texte, authentification: { dkim: "pass", dmarc: "pass" }, ...x });
const verifier = (r: ReponseEmail, c: CodeEnregistre | null = enregistre()) => verifierReponse(r, analyserReponse(r), c, { expediteursAutorises: [ADMIN], maintenant });

describe("composition", () => {
  it("références et codes au bon format, sans caractère ambigu ; le code n'est jamais stocké en clair", () => {
    assert.match(REF, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    assert.match(CODE, /^[A-HJKMNP-Z2-9]{6}$/);
    assert.match(hacherCode(REF, CODE), /^[0-9a-f]{64}$/);
    assert.notEqual(hacherCode(REF, CODE), hacherCode("AAAA-AAAA", CODE), "un code ne vaut que pour sa référence");
  });

  it("e-mail : référence dans le sujet, lien (pas de pièce jointe), commandes possibles, aucune donnée de mission interne", () => {
    const m = composerEmailValidation({ reference: REF, code: CODE, client: "Entreprise A", objectif: "Annonce", brief: "Brief", controle: { decision: "conforme", echecs: [] }, lienResultat: "https://site.example/admin/validations/x", options: ["approuver", "corriger", "abandonner"], echeance: "07/11/2026 12:00" });
    assert.ok(m.sujet.includes(`[HINAYA ${REF}]`));
    assert.ok(m.texte.includes(`DECISION APPROUVER ${CODE}`) && m.texte.includes(`DECISION CORRIGER ${CODE}`) && !m.texte.includes("DECISION LIVRER"));
    assert.ok(!/C:\\|workspace|m-\d{8}/.test(m.texte));
  });
});

describe("vérification d'une réponse", () => {
  it("réponse correcte : approuvée", () => {
    assert.deepEqual(verifier(reponse(`DECISION APPROUVER ${CODE}\nMerci\n\nLe 6 nov. 2026, DOTENDI a écrit :\n> DECISION ABANDONNER ${CODE}`)), { ok: true, choix: "approuver", commentaire: "Merci", parametres: null });
  });

  it("un simple « oui » ou « APPROUVER » sans code : rien n'est fait", () => {
    assert.deepEqual(verifier(reponse("Oui c'est bon, j'approuve")), { ok: false, motif: "commande_absente", compterEssai: false });
    assert.equal((verifier(reponse("APPROUVER")) as { motif: string }).motif, "commande_absente");
  });

  it("la citation de l'e-mail d'origine n'est jamais lue comme une commande", () => {
    assert.equal((verifier(reponse(`Je regarde demain.\n\n> DECISION APPROUVER ${CODE}`)) as { motif: string }).motif, "commande_absente");
  });

  it("mauvais code : refus qui consomme un essai ; trop d'essais : bloqué", () => {
    assert.deepEqual(verifier(reponse("DECISION APPROUVER ZZZZZZ")), { ok: false, motif: "code_invalide", compterEssai: true });
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`), enregistre({ tentatives: 3 })) as { motif: string }).motif, "trop_de_tentatives");
  });

  it("rejeu, expiration, révocation : refusés", () => {
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`), enregistre({ utiliseLe: "2026-11-06T11:00:00Z" })) as { motif: string }).motif, "code_deja_utilise");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`), enregistre({ expireLe: "2026-11-06T11:59:00Z" })) as { motif: string }).motif, "code_expire");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`), enregistre({ revoqueLe: "2026-11-06T10:00:00Z" })) as { motif: string }).motif, "code_revoque");
  });

  it("expéditeur non autorisé, usurpé (DKIM/DMARC en échec) ou autre que le destinataire : refusé", () => {
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`, { de: "pirate@exemple.com" })) as { motif: string }).motif, "expediteur_non_autorise");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`, { authentification: { dkim: "fail", dmarc: "pass" } })) as { motif: string }).motif, "authentification_email_echouee");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`, { authentification: { dkim: "pass", dmarc: null } })) as { motif: string }).motif, "authentification_email_echouee");
    const autre = "associe@dotendi.example";
    const r = reponse(`DECISION APPROUVER ${CODE}`, { de: autre });
    assert.equal((verifierReponse(r, analyserReponse(r), enregistre(), { expediteursAutorises: [ADMIN, autre], maintenant }) as { motif: string }).motif, "expediteur_different_du_destinataire");
  });

  it("référence absente ou d'une autre validation, commande ambiguë, choix non permis : refusés", () => {
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`, { sujet: "RE: rendu" })) as { motif: string }).motif, "reference_absente");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}`), enregistre({ reference: "AAAA-BBBB" })) as { motif: string }).motif, "reference_inconnue");
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}\nDECISION ABANDONNER ${CODE}`)) as { motif: string }).motif, "commande_ambigue");
    assert.equal((verifier(reponse(`DECISION LIVRER ${CODE}`)) as { motif: string }).motif, "choix_non_permis");
  });

  it("correction : paramètres et commentaire obligatoires, paramètres lus et typés", () => {
    assert.equal((verifier(reponse(`DECISION CORRIGER ${CODE} trop long`)) as { motif: string }).motif, "correction_incomplete");
    assert.deepEqual(verifier(reponse(`DECISION CORRIGER ${CODE} texte trop long\nPARAM TEXTE = LIVE 21H\nPARAM DUREE = 7,5`)), { ok: true, choix: "corriger", commentaire: "texte trop long", parametres: { texte: "LIVE 21H", dureeSec: 7.5 } });
    assert.equal((verifier(reponse(`DECISION APPROUVER ${CODE}\nPARAM TEXTE = X`)) as { motif: string }).motif, "parametres_hors_correction");
  });
});
