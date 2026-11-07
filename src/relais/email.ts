// Décisions par e-mail (mode pilote) : composition de l'e-mail à l'administrateur, code à usage unique, lecture et
// vérification de la réponse. Logique pure, indépendante du fournisseur (Brevo ou autre) : l'envoi et la réception sont
// des adaptateurs séparés. Une réponse n'approuve RIEN par sa seule présence : il faut une ligne de commande structurée,
// la bonne référence, le bon code (haché, à usage unique, court, essais limités), un expéditeur autorisé, et un message
// authentifié par le fournisseur (DKIM et DMARC « pass »).
import { createHash, randomInt } from "node:crypto";

/** Alphabet sans caractères ambigus (pas de 0/O, 1/I/L). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const tirer = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export const nouvelleReference = () => `${tirer(4)}-${tirer(4)}`;
export const nouveauCode = () => tirer(6);
/** Empreinte stockée (jamais le code) ; liée à la référence pour qu'un code ne vaille que pour sa validation. */
export const hacherCode = (reference: string, code: string) => createHash("sha256").update(`${reference}:${code.toUpperCase()}`).digest("hex");

export const LIMITES_EMAIL = { validiteH: 24, essais: 3 };

/** Mots de commande → choix du noyau DOTENDI. */
const CHOIX: Record<string, string> = { APPROUVER: "approuver", CORRIGER: "corriger", ABANDONNER: "abandonner", RELANCER: "relancer", LIVRER: "livrer", ARCHIVER: "archiver_sans_livrer" };
/** Paramètres qu'une correction par e-mail peut changer (mêmes que sur le site). */
const PARAMETRES: Record<string, string> = { TEXTE: "texte", "SOUS-TEXTE": "sousTexte", STYLE: "styleId", DUREE: "dureeSec", FORMAT: "format", TYPOGRAPHIE: "typographie", DIRECTION: "directionArtistique" };

export type EmailValidation = { reference: string; code: string; client: string; objectif: string; brief: string; controle: { decision: string; echecs: string[] }; lienResultat: string; options: string[]; echeance: string };

export const composerEmailValidation = (e: EmailValidation) => {
  const mots = Object.entries(CHOIX).filter(([, c]) => e.options.includes(c)).map(([m]) => m);
  const sujet = `[HINAYA ${e.reference}] Rendu à valider — ${e.client}`;
  const texte = [
    `Un rendu attend votre décision (référence ${e.reference}).`,
    "",
    `Client : ${e.client}`,
    `Objectif : ${e.objectif}`,
    `Brief : ${e.brief.slice(0, 600)}`,
    `Contrôle qualité : ${e.controle.decision}${e.controle.echecs.length ? ` (en échec : ${e.controle.echecs.join(", ")})` : ""}`,
    "",
    `Voir le résultat (connexion requise, lien temporaire) : ${e.lienResultat}`,
    "",
    "Pour décider, répondez à cet e-mail en écrivant sur la PREMIÈRE ligne :",
    ...mots.map((m) => `  DECISION ${m} ${e.code}`),
    ...(mots.includes("CORRIGER") ? ["Pour une correction, ajoutez dessous ce qui change, une ligne par paramètre, par exemple :", "  PARAM TEXTE = Nouveau texte", "  PARAM DUREE = 8", "puis une ligne de commentaire."] : []),
    "",
    `Ce code ne sert qu'une fois et expire le ${e.echeance}. Une réponse sans ces lignes n'est pas prise en compte.`,
    "Ne transférez pas cet e-mail.",
  ].join("\n");
  return { sujet, texte };
};

export type ReponseEmail = { de: string; sujet: string; texte: string; authentification: { dkim: string | null; dmarc: string | null } };
export type Analyse = { reference: string | null; commandes: { mot: string; code: string; reste: string }[]; parametres: Record<string, unknown>; commentaire: string; expediteur: string };

/** Lit la réponse : seule la partie écrite au-dessus de la citation est prise en compte. */
export const analyserReponse = (r: ReponseEmail): Analyse => {
  const reference = /\[(?:HINAYA|DOTENDI) ([A-Z0-9]{4}-[A-Z0-9]{4})\]/.exec(r.sujet)?.[1] ?? null;
  const lignes: string[] = [];
  for (const l of r.texte.replace(/\r/g, "").split("\n")) {
    if (/^\s*>/.test(l) || /^(Le .+ a écrit|On .+ wrote|-{2,}\s*(Original|Message d'origine)|De\s*:|From\s*:)/i.test(l.trim())) break;
    lignes.push(l);
  }
  const commandes: Analyse["commandes"] = [];
  const parametres: Record<string, unknown> = {};
  const libres: string[] = [];
  for (const l of lignes) {
    const c = /^\s*DECISION\s+([A-Z]+)\s+([A-Z0-9]{6})\b\s*(.*)$/i.exec(l);
    const p = /^\s*PARAM\s+([A-Z-]+)\s*=\s*(.+?)\s*$/i.exec(l);
    if (c) commandes.push({ mot: c[1].toUpperCase(), code: c[2].toUpperCase(), reste: c[3].trim() });
    else if (p && PARAMETRES[p[1].toUpperCase()]) {
      const cle = PARAMETRES[p[1].toUpperCase()];
      parametres[cle] = cle === "dureeSec" ? Number(p[2].replace(",", ".")) : p[2];
    } else if (l.trim()) libres.push(l.trim());
  }
  const expediteur = (/<([^>]+)>/.exec(r.de)?.[1] ?? r.de).trim().toLowerCase();
  return { reference, commandes, parametres, commentaire: [commandes[0]?.reste, ...libres].filter(Boolean).join(" ").slice(0, 1000), expediteur };
};

export type CodeEnregistre = { reference: string; destinataire: string; codeHash: string; expireLe: string; tentatives: number; utiliseLe: string | null; revoqueLe: string | null; options: string[] };
export type Verdict = { ok: true; choix: string; commentaire: string; parametres: Record<string, unknown> | null } | { ok: false; motif: string; compterEssai: boolean };

/**
 * Vérifie une réponse contre le code enregistré. `compterEssai` : seul un mauvais code consomme un essai (une réponse
 * mal formée ne bloque pas l'administrateur, mais ne fait rien).
 */
export const verifierReponse = (r: ReponseEmail, a: Analyse, c: CodeEnregistre | null, o: { expediteursAutorises: string[]; maintenant: Date }): Verdict => {
  const non = (motif: string, compterEssai = false): Verdict => ({ ok: false, motif, compterEssai });
  if (r.authentification.dkim !== "pass" || r.authentification.dmarc !== "pass") return non("authentification_email_echouee");
  if (!o.expediteursAutorises.map((x) => x.toLowerCase()).includes(a.expediteur)) return non("expediteur_non_autorise");
  if (!a.reference) return non("reference_absente");
  if (!c || c.reference !== a.reference) return non("reference_inconnue");
  if (c.destinataire.toLowerCase() !== a.expediteur) return non("expediteur_different_du_destinataire");
  if (c.revoqueLe) return non("code_revoque");
  if (c.utiliseLe) return non("code_deja_utilise");
  if (Date.parse(c.expireLe) <= o.maintenant.getTime()) return non("code_expire");
  if (c.tentatives >= LIMITES_EMAIL.essais) return non("trop_de_tentatives");
  if (a.commandes.length === 0) return non("commande_absente");
  if (a.commandes.length > 1) return non("commande_ambigue");
  const cmd = a.commandes[0];
  if (hacherCode(c.reference, cmd.code) !== c.codeHash) return non("code_invalide", true);
  const choix = CHOIX[cmd.mot];
  if (!choix || !c.options.includes(choix)) return non("choix_non_permis");
  const params = Object.keys(a.parametres).length ? a.parametres : null;
  if (params && choix !== "corriger") return non("parametres_hors_correction");
  if (choix === "corriger" && (!params || a.commentaire.length < 5)) return non("correction_incomplete");
  return { ok: true, choix, commentaire: a.commentaire, parametres: params };
};
