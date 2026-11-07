// Résultat du contrôle qualité (QC) d'UNE version, lié au rendu exact qu'il a examiné. Défaut corrigé (07/11) : le
// relais déposait une version dès la fin du rendu, avant la fin du QC, avec un contrôle vide jamais complété ensuite.
// Source : les traces durables de la mission — tentatives ACCEPTÉES (événements « etape_terminee »), tâche de chaque
// tentative de contrôle (vidéo examinée) et résultat déposé. Une version n = tentative n de l'étape de rendu ; son QC
// est la tentative de contrôle acceptée qui a examiné CE fichier. Le QC d'une autre version ne lui est jamais attribué,
// et le QC d'une ancienne version reste retrouvable après une correction (reprise après panne, version précédente).
import path from "node:path";

export type StatutControle = "en_attente" | "termine" | "erreur";
export type ControleVersion = {
  decision: string;
  echecs: string[];
  reussis: number;
  blocagesLivraison: string[];
  /** Tentative de l'étape de rendu examinée (= numéro de version côté site). */
  tentativeRendu: number;
  tentativeControle: number;
};
export type EtatControle =
  | { etat: "termine"; video: string; controle: ControleVersion }
  | { etat: "en_attente" | "erreur"; video: string | null; raison: string };

export type MissionLue = {
  etapes: { id: string; statut: string; tentatives: number }[];
  portes: { type: string; dependances?: string[] }[];
  resultatFinal?: { fichier: string; etape: string } | null;
};
/** Lecture des traces d'une mission (implémentation réelle : `dotendiLocal`). */
export type TracesMission = {
  tentativesAcceptees(etapeId: string): number[];
  /** Vidéo réellement examinée par une tentative de contrôle (sa tâche), ou null. */
  videoExaminee(etapeId: string, tentative: number): string | null;
  /** Sortie déposée par une tentative, ou null. */
  sortie(etapeId: string, tentative: number): unknown;
};

export const ETAPE_RENDU = "motion-design";
const meme = (a: string, b: string) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

export const controleDeVersion = (m: MissionLue, version: number, t: TracesMission): EtatControle => {
  if (!t.tentativesAcceptees(ETAPE_RENDU).includes(version)) return { etat: "en_attente", video: null, raison: "rendu_non_accepte" };
  const video = (t.sortie(ETAPE_RENDU, version) as { video?: unknown } | null)?.video;
  if (typeof video !== "string") return { etat: "erreur", video: null, raison: "rendu_illisible" };
  const idCtrl = m.portes.find((p) => p.type === "resultat")?.dependances?.[0];
  const ctrl = idCtrl ? m.etapes.find((e) => e.id === idCtrl) : undefined;
  if (!ctrl) return { etat: "erreur", video, raison: "aucun_controle_au_plan" };
  for (const k of [...t.tentativesAcceptees(ctrl.id)].sort((a, b) => b - a)) {
    const vu = t.videoExaminee(ctrl.id, k);
    if (!vu || !meme(vu, video)) continue;
    const q = t.sortie(ctrl.id, k) as { decision?: unknown; controles?: unknown; blocagesLivraison?: unknown } | null;
    if (typeof q?.decision !== "string" || !Array.isArray(q.controles)) return { etat: "erreur", video, raison: "controle_illisible" };
    const controles = q.controles as { id: string; ok: boolean }[];
    return {
      etat: "termine",
      video,
      controle: {
        decision: q.decision,
        echecs: controles.filter((x) => !x.ok).map((x) => x.id),
        reussis: controles.filter((x) => x.ok).length,
        blocagesLivraison: Array.isArray(q.blocagesLivraison) ? (q.blocagesLivraison as string[]) : [],
        tentativeRendu: version,
        tentativeControle: k,
      },
    };
  }
  const courante = m.resultatFinal?.fichier ? meme(m.resultatFinal.fichier, video) : false;
  if (!courante) return { etat: "erreur", video, raison: "controle_jamais_realise" }; // version remplacée sans QC
  if (ctrl.statut === "echouee") return { etat: "erreur", video, raison: "controle_echoue" };
  return { etat: "en_attente", video, raison: `controle_${ctrl.statut}` };
};
