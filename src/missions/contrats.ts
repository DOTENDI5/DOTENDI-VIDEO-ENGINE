// Contrats d'échange entre l'orchestrateur (n8n), le noyau des missions et les cerveaux. Toute donnée qui circule
// entre deux composants passe par l'un de ces schémas : un cerveau ne reçoit QUE sa tâche (aucune mémoire partagée)
// et ne rend QUE son résultat. Les sorties créatives réutilisent les validateurs existants (Brief, Script, MotionParams).
import { z } from "zod";
import { DOSSIER_ID, validateBrief, validateScript } from "../creatif/schemas.ts";
import { validateForPreset } from "../motion/library.ts";

export const CONTRAT_TACHE = "dotendi.tache/1";
export const CONTRAT_RESULTAT = "dotendi.resultat/1";

const id = z.string().regex(DOSSIER_ID, "identifiant : minuscules, chiffres et tirets (3 à 60)");
const texte = z.string().trim().min(1);

/** Mission confiée à un cerveau : entrée minimale construite par le noyau à partir des étapes précédentes. */
export const TacheSchema = z.object({
  contrat: z.literal(CONTRAT_TACHE),
  missionId: id,
  etapeId: id,
  cerveau: id,
  mode: z.string().nullable(),
  tentative: z.number().int().min(1),
  /** Jeton du bail : seul le résultat portant ce jeton est accepté (pas de résultat en retard ni en double). */
  jeton: z.string().min(16),
  entree: z.record(z.string(), z.unknown()),
  /** Corrections demandées par un humain ou par le contrôle qualité, à appliquer à cette tentative. */
  corrections: z.array(texte),
  /** Dossier où le cerveau peut écrire ses fichiers (rendu vidéo…). */
  espace: z.string().min(1),
});
export type Tache = z.infer<typeof TacheSchema>;

export const ERREURS_CERVEAU = ["E_CERVEAU_INDISPONIBLE", "E_SORTIE_INVALIDE", "E_DELAI", "E_EXECUTION", "E_ENTREE_INVALIDE", "E_DROITS", "E_RESSOURCE_OCCUPEE"] as const;

/** Action qu'aucun cerveau n'exécute : elle est seulement DEMANDÉE, et passe toujours par un humain. */
export const ActionSensibleSchema = z.object({
  type: z.enum(["depense", "publication", "communication_externe", "suppression", "modification_majeure"]),
  description: texte,
});

export const ResultatSchema = z.object({
  contrat: z.literal(CONTRAT_RESULTAT),
  missionId: id,
  etapeId: id,
  cerveau: id,
  tentative: z.number().int().min(1),
  jeton: z.string().min(16),
  statut: z.enum(["ok", "echec", "besoin_humain"]),
  sortie: z.record(z.string(), z.unknown()).nullable(),
  /** Faits observés, hypothèses et recommandations restent séparés (traçabilité). */
  faits: z.array(z.string()),
  hypotheses: z.array(z.string()),
  recommandations: z.array(z.string()),
  erreurs: z.array(z.object({ code: z.string(), message: z.string() })),
  actionsSensibles: z.array(ActionSensibleSchema),
  /** Vrai si la sortie ne vient pas d'un vrai cerveau (rejeu d'un scénario enregistré). */
  simule: z.boolean(),
  cout: z.object({ dureeMs: z.number().min(0), appelsLlm: z.number().int().min(0), coutUsd: z.number().min(0).nullable(), renduSec: z.number().min(0) }),
});
export type Resultat = z.infer<typeof ResultatSchema>;

// ---------- Sorties propres à chaque cerveau ----------
const avecValidateur = (fn: (v: unknown) => string[]) => z.unknown().superRefine((v, ctx) => {
  for (const p of fn(v)) ctx.addIssue({ code: "custom", message: p });
});

const ControleSchema = z.object({ id: z.string(), ok: z.boolean(), message: z.string() });
const CorrectionSchema = z.object({ cible: id, demande: texte });

export const SORTIES = {
  "cr-stratege": z.object({ brief: avecValidateur(validateBrief), ambiguites: z.array(texte) }),
  "cr-scenariste": z.object({ script: avecValidateur(validateScript) }),
  "cr-directeur-motion": z.object({
    params: avecValidateur((v) => {
      const r = validateForPreset(v);
      return r.ok ? [] : r.errors;
    }),
    intention: texte,
  }),
  "cr-production": z.object({
    video: texte,
    rapportExport: texte,
    livraison: z.object({ autorisee: z.literal(false), raisons: z.array(texte) }),
  }),
  "cr-motion-design": z.object({
    video: texte,
    plan: z.object({ styleId: id, retenus: z.array(z.unknown()), ecartes: z.array(z.unknown()), avertissements: z.array(z.string()), reglesDotendi: z.array(z.string()) }).passthrough(),
    reperesSons: z.array(z.object({ t: z.number().min(0), fichier: texte, categorie: texte }).passthrough()),
    rendu: z.object({ images: z.number().int().min(1), erreursPage: z.array(z.string()) }).passthrough(),
    niveau: z.unknown(),
  }),
  /** Manager Motion Design : analyse et plan de distribution d'une commande (aucune production, aucune dépense). */
  "mg-motion-design": z.object({
    commandeId: id,
    service: z.literal("motion-design"),
    decision: z.enum(["pret", "incomplet", "refuse"]),
    verifications: z.array(ControleSchema).min(1),
    manquants: z.array(texte),
    distribution: z.array(z.object({ typeProduction: z.literal("motion-design"), worker: id, controle: z.string(), ressource: z.string().nullable(), parametres: z.record(z.string(), z.unknown()) })),
    capacite: z.object({ ressource: z.string().nullable(), places: z.number().int().min(1), occupee: z.boolean(), occupant: z.string().nullable() }),
    estimation: z.object({ renduSec: z.number().min(0).nullable(), base: z.number().int().min(0), methode: z.string() }),
    plan: z.unknown(),
  }),
  "cr-controle-creatif": z.object({
    mode: z.enum(["script", "video", "motion-design"]),
    controles: z.array(ControleSchema).min(1),
    /** Notes créatives de la grille : null si aucun évaluateur créatif n'a noté (jamais inventées). */
    notes: z.array(z.object({ critere: z.string(), note: z.number().min(0).max(10), commentaire: z.string() })).nullable(),
    decision: z.enum(["conforme", "a_corriger"]),
    corrections: z.array(CorrectionSchema),
    blocagesLivraison: z.array(texte),
  }),
} as const;
export type CerveauAvecSortie = keyof typeof SORTIES;

/** Problèmes d'un résultat (enveloppe + sortie du cerveau) ; vide = conforme. */
export const verifierResultat = (raw: unknown): string[] => {
  const r = ResultatSchema.safeParse(raw);
  if (!r.success) return r.error.issues.map((i) => `${i.path.join(".") || "résultat"} : ${i.message}`);
  if (r.data.statut !== "ok") return r.data.erreurs.length || r.data.statut === "besoin_humain" ? [] : ["statut « echec » sans erreur expliquée."];
  const schema = SORTIES[r.data.cerveau as CerveauAvecSortie];
  if (!schema) return [`aucun contrat de sortie pour le cerveau « ${r.data.cerveau} ».`];
  const s = schema.safeParse(r.data.sortie);
  return s.success ? [] : s.error.issues.map((i) => `sortie.${i.path.join(".")} : ${i.message}`);
};

/** Schémas JSON publiés pour n8n et la documentation (docs/orchestration/contrats/). */
export const schemasJson = () => ({
  tache: z.toJSONSchema(TacheSchema),
  resultat: z.toJSONSchema(ResultatSchema),
});
