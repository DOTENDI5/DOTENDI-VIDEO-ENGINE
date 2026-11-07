// Contrat entre le relais local et la base « client » (Supabase). Le relais n'ouvre que des connexions SORTANTES ;
// il est le seul composant qui écrit l'état de production côté client et qui applique les décisions humaines.
import type { StatutControle } from "./controle-qualite.ts";

export type CommandeSite = {
  id: string;
  entrepriseId: string;
  entrepriseSlug: string;
  entrepriseNom: string;
  serviceId: string;
  objectif: string;
  brief: string;
  parametres: Record<string, unknown>;
  statut: string;
  dotendiCommandeId: string | null;
  dotendiMissionId: string | null;
  tentativesTransmission: number;
  test: boolean;
  creeLe: string;
};

export type ValidationSite = {
  id: string;
  commandeId: string;
  entrepriseId: string;
  dotendiValidationId: string;
  type: "resultat" | "livraison" | "blocage" | "arbitrage";
  destinataire: "dotendi" | "client";
  options: string[];
  statut: "en_attente" | "decidee" | "expiree" | "obsolete";
};

export type DecisionSite = {
  id: string;
  validationId: string;
  entrepriseId: string;
  commandeId: string;
  auteur: string;
  choix: string;
  commentaire: string;
  parametres: Record<string, unknown> | null;
  canal: "site" | "email" | "sms" | "whatsapp";
  creeLe: string;
  /** Approbation interne malgré un QC non terminé : explicite, réservée à l'administrateur, motivée et journalisée. */
  derogationQc?: boolean;
};

export type MissionMiroir = { dotendiMissionId: string; statut: string; etapes: { id: string; statut: string; tentatives: number; simule: boolean }[]; couts: Record<string, number> };
export type EvenementSite = { commandeId: string; entrepriseId: string; type: string; nature: "fait" | "erreur" | "decision_humaine" | "notification"; acteur: string; details: Record<string, unknown>; sourceId: string; le: string };
/** `resultatVersion` : version examinée (validations de résultat, d'arbitrage du QC et de livraison), liée par la base à sa ligne. */
export type NouvelleValidation = Omit<ValidationSite, "id" | "statut"> & { question: string; echeance: string; resultatVersion?: number | null };
export type ResultatADeposer = { commandeId: string; entrepriseId: string; version: number; chemin: string; contenu: Uint8Array; typeMime: string; sha256: string; controle: Record<string, unknown>; qcStatut: StatutControle; visibleClient: boolean };
/** Version déjà déposée : identité (empreinte du fichier) et état de son contrôle qualité. */
export type VersionDeposee = { version: number; sha256: string; qcStatut: StatutControle; derogation: boolean };
export type Destinataire = { userId: string | null; email: string; nom: string };
export type NouvelleNotification = { entrepriseId: string | null; validationId: string | null; canal: "email"; destinataire: Destinataire; modele: string; sujet: string; contenu: string; cleDedup: string };
export type NotificationAEnvoyer = NouvelleNotification & { id: string; tentatives: number };
export type Transmission = { ok: true; dotendiCommandeId: string; dotendiMissionId: string | null; statut: string } | { ok: false; definitif: boolean; erreur: string };

export interface Depot {
  /**
   * Commandes créées par le site et pas encore reçues par DOTENDI (secours de l'envoi direct) : plus anciennes que
   * `avant`, OU dont le site a déjà consigné l'échec de l'envoi direct (aucune course possible : reprise immédiate).
   */
  commandesATransmettre(avant: string): Promise<CommandeSite[]>;
  /** Commandes rattachées à DOTENDI et non terminées (à synchroniser). */
  commandesActives(): Promise<CommandeSite[]>;
  commandeParId(id: string): Promise<CommandeSite | null>;
  marquerTransmission(id: string, r: Transmission): Promise<void>;
  /** Statut client et miroir de mission, toujours déduits de DOTENDI (source de vérité de la production). */
  ecrireEtat(commandeId: string, etat: { statut: string; mission: MissionMiroir | null }): Promise<void>;
  /** Ajout idempotent (identifiant d'origine unique) ; renvoie le nombre d'événements réellement ajoutés. */
  ajouterEvenements(evenements: EvenementSite[]): Promise<number>;
  /** Ajout idempotent par identifiant DOTENDI de la validation. */
  ouvrirValidation(v: NouvelleValidation): Promise<ValidationSite>;
  fermerValidation(dotendiValidationId: string, statut: ValidationSite["statut"]): Promise<void>;
  validationParId(id: string): Promise<ValidationSite | null>;
  validationsDe(commandeId: string): Promise<ValidationSite[]>;
  /** Versions déposées d'une commande, par numéro croissant. */
  versions(commandeId: string): Promise<VersionDeposee[]>;
  /** Commandes (même terminées) dont une version n'a pas encore son QC terminé : reprises par le relais. */
  commandesAvecControleEnAttente(): Promise<CommandeSite[]>;
  deposerResultat(r: ResultatADeposer): Promise<void>;
  /**
   * Complète le QC d'une version déposée avant lui. Conditionnel : seulement si la version porte encore cette empreinte
   * et que son QC n'est pas déjà « termine » (jamais réécrit). Renvoie vrai si la ligne a changé (idempotent).
   */
  completerControle(commandeId: string, version: number, sha256: string, maj: { qcStatut: "termine" | "erreur"; controle: Record<string, unknown> }): Promise<boolean>;
  /** Rend visibles du client les versions déjà déposées (après validation interne). */
  publierResultats(commandeId: string): Promise<number>;
  decisionsRecues(): Promise<DecisionSite[]>;
  estAdminPlateforme(userId: string): Promise<boolean>;
  peutDecider(userId: string, entrepriseId: string): Promise<boolean>;
  marquerDecision(id: string, statut: "appliquee" | "rejetee", motif?: string): Promise<void>;
  /** Livraison autorisée : paiement CONFIRMÉ par un administrateur (jamais par un client, un agent ou un justificatif seul). */
  paiementConfirme(commandeId: string): Promise<boolean>;
  /** Propriétaires et approbateurs de l'entreprise (destinataires des e-mails client). */
  contactsClient(entrepriseId: string): Promise<Destinataire[]>;
  /** Ajout idempotent par clé de déduplication ; renvoie faux si la notification existait déjà. */
  ajouterNotification(n: NouvelleNotification): Promise<boolean>;
  notificationsAEnvoyer(maintenant: string): Promise<NotificationAEnvoyer[]>;
  marquerNotification(id: string, maj: { statut: "envoyee" | "echec" | "abandonnee"; tentatives: number; prochaineTentative?: string; fournisseur?: string; idFournisseur?: string; erreur?: string }): Promise<void>;
  journaliser(e: { action: string; objetType: string; objetId: string; entrepriseId: string | null; details: Record<string, unknown> }): Promise<void>;
}
