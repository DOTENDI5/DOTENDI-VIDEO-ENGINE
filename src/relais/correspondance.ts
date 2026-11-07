// Correspondances DOTENDI → base client : statuts, étapes, validations. Logique pure (testée sans réseau).
// Rien de local (chemin, message brut, identifiant interne d'une autre mission) ne sort d'ici.
import type { MissionMiroir, NouvelleValidation } from "./depot.ts";

/** Statuts de commande DOTENDI → enum `statut_commande` de la base client. */
const STATUTS: Record<string, string> = {
  validee: "transmise", transmise: "transmise", chez_le_manager: "chez_le_manager", planifiee: "en_production",
  a_completer: "a_completer", refusee_par_manager: "refusee_par_manager", service_indisponible: "refusee_par_manager",
  en_production: "en_production", controle_qualite: "controle_qualite", attente_validation: "attente_validation",
  livree: "livree", terminee: "terminee", bloquee: "bloquee", annulee: "annulee", erreur: "erreur_transmission",
};
export const statutSite = (statutDotendi: string) => STATUTS[statutDotendi] ?? "bloquee";
export const TERMINAUX_SITE = new Set(["terminee", "annulee", "refusee_par_manager"]);

type Mission = { id: string; statut: string; etapes: { id: string; statut: string; tentatives: number; simule: boolean }[]; couts: Record<string, number> };
export const missionMiroir = (m: Mission): MissionMiroir => ({
  dotendiMissionId: m.id, statut: m.statut,
  etapes: m.etapes.map((e) => ({ id: e.id, statut: e.statut, tentatives: e.tentatives, simule: e.simule })),
  couts: { dureeMs: m.couts.dureeMs ?? 0, appelsLlm: m.couts.appelsLlm ?? 0, coutUsd: m.couts.coutUsd ?? 0, renduSec: m.couts.renduSec ?? 0 },
});

type ValidationDotendi = { id: string; type: string; question: string; options: string[]; statut: string; echeance: string };

/**
 * Validation DOTENDI → validation client. Interne (administrateur DOTENDI) : résultat, blocage, arbitrage. Client :
 * livraison, avec seulement « livrer » (valider) et « corriger » — archiver sans livrer reste une décision DOTENDI.
 */
export const validationSite = (v: ValidationDotendi, commandeId: string, entrepriseId: string): NouvelleValidation | null => {
  const type = v.type as NouvelleValidation["type"];
  if (!["resultat", "livraison", "blocage", "arbitrage"].includes(type)) return null;
  if (type === "livraison") {
    const options = v.options.filter((o) => o === "livrer" || o === "corriger");
    if (!options.length) return null; // livraison bloquée (droits) : la décision reste interne
    return { commandeId, entrepriseId, dotendiValidationId: v.id, type, destinataire: "client", options, question: "Votre vidéo est prête : la valider, ou demander une correction en précisant ce qui doit changer.", echeance: v.echeance };
  }
  return { commandeId, entrepriseId, dotendiValidationId: v.id, type, destinataire: "dotendi", options: v.options, question: v.question, echeance: v.echeance };
};
