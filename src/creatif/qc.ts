// Contrôle qualité créatif : contrôles déterministes (mesurables, sans modèle) + grille pondérée notée par l'agent de
// contrôle. Le QC ne valide jamais une production : au mieux, il la propose à la validation humaine (règle Notion).
// Réutilise les règles existantes du moteur : contraste (editor/color.ts) et zones de sécurité (editor/captions.ts).
import { SAFE_ZONES } from "../editor/captions.ts";
import { contrastRatio } from "../editor/color.ts";
import { type FormatCreatif, FORMATS_CREATIFS, type Replique, detecterPrix } from "./schemas.ts";

/**
 * Seuils de travail PROVISOIRES, à confirmer sur des productions réelles. Contraste : même minimum que
 * src/motion/schema.ts (4,5:1). Débit : hypothèse d'environ 2,8 mots/s pour une voix off française posée.
 */
export const SEUILS_QC = { contrasteMin: 4.5, debitVoixOffMax: 2.8, motsParLigneMax: 7 };

export type ControleQC = { id: string; ok: boolean; message: string };

const mots = (t: string) => t.split(/\s+/).filter(Boolean).length;

export const controleContraste = (texte: string, fond: string, min = SEUILS_QC.contrasteMin): ControleQC => {
  const r = contrastRatio(texte, fond);
  if (r === null) return { id: "contraste", ok: false, message: `Couleur illisible : ${texte} / ${fond}.` };
  return { id: "contraste", ok: r >= min, message: `Contraste ${r.toFixed(2)}:1 (minimum ${min}:1).` };
};

export const controleDuree = (dureeSec: number, bornes: { min: number; max: number }): ControleQC => ({
  id: "duree",
  ok: dureeSec >= bornes.min && dureeSec <= bornes.max,
  message: `Durée ${dureeSec} s (attendu ${bornes.min} à ${bornes.max} s).`,
});

export const controleDebitVoixOff = (s: { dureeCibleSec: number; repliques: Replique[] }, max = SEUILS_QC.debitVoixOffMax): ControleQC => {
  const n = s.repliques.filter((r) => r.voixOff).reduce((acc, r) => acc + mots(r.texte), 0);
  const debit = s.dureeCibleSec > 0 ? n / s.dureeCibleSec : Infinity;
  return { id: "debit-voix-off", ok: debit <= max, message: `${n} mots en voix off sur ${s.dureeCibleSec} s = ${debit.toFixed(2)} mots/s (maximum ${max}).` };
};

export const controleMotsParLigne = (lignes: string[], max = SEUILS_QC.motsParLigneMax): ControleQC => {
  const trop = lignes.filter((l) => mots(l) > max);
  return { id: "mots-par-ligne", ok: !trop.length, message: trop.length ? `Lignes trop longues (> ${max} mots) : ${trop.map((l) => `« ${l} »`).join(", ")}.` : `Toutes les lignes ≤ ${max} mots.` };
};

/** Boîte en fractions de l'image (0-1), origine en haut à gauche. */
export const controleZoneSecurite = (format: keyof typeof SAFE_ZONES, b: { x: number; y: number; w: number; h: number }): ControleQC => {
  const z = SAFE_ZONES[format];
  const ok = b.x >= z.left && b.y >= z.top && b.x + b.w <= 1 - z.right && b.y + b.h <= 1 - z.bottom;
  return { id: "zone-securite", ok, message: ok ? "Bloc dans la zone sûre." : `Bloc hors zone sûre ${format} (marges haut ${z.top}, bas ${z.bottom}, gauche ${z.left}, droite ${z.right}).` };
};

export const controleSansPrix = (textes: string[]): ControleQC => {
  const prix = textes.flatMap(detecterPrix);
  return { id: "sans-prix", ok: !prix.length, message: prix.length ? `Prix dans le livrable : ${prix.join(", ")}.` : "Aucun prix." };
};

export type Critere = { id: string; libelle: string; question: string; poids: number; bloquant: boolean };

export type Grille = {
  id: string;
  format: FormatCreatif;
  version: 1;
  /** Page Notion d'où viennent les critères. */
  source: string;
  /** Score minimal (0-10) pour proposer à la validation humaine. */
  seuil: number;
  seuilStatut: "provisoire" | "valide";
  criteres: Critere[];
};

export type NoteCritere = { critere: string; note: number; commentaire: string };

export const DECISIONS_QC = ["a_corriger", "a_valider_par_humain"] as const;
export type DecisionQC = (typeof DECISIONS_QC)[number];

export type RapportQC = {
  version: 1;
  dossierId: string;
  grilleId: string;
  livrable: string;
  notes: NoteCritere[];
  score: number;
  seuil: number;
  decision: DecisionQC;
  corrections: { priorite: 1 | 2 | 3; cible: string; demande: string }[];
  controles: ControleQC[];
};

export const validateGrille = (g: Grille): string[] => {
  const problems: string[] = [];
  if (!FORMATS_CREATIFS.includes(g.format)) problems.push(`format inconnu : ${String(g.format)}.`);
  if (g.version !== 1) problems.push(`version non prise en charge : ${String(g.version)}.`);
  if (!(g.seuil >= 0 && g.seuil <= 10)) problems.push(`seuil hors 0-10 : ${g.seuil}.`);
  if (g.seuilStatut !== "provisoire" && g.seuilStatut !== "valide") problems.push(`seuilStatut inconnu : ${String(g.seuilStatut)}.`);
  if (!g.source?.trim()) problems.push("source vide.");
  if (!Array.isArray(g.criteres) || !g.criteres.length) return [...problems, "aucun critère."];
  const ids = g.criteres.map((c) => c.id);
  if (new Set(ids).size !== ids.length) problems.push("identifiants de critères en double.");
  for (const c of g.criteres) if (!(c.poids > 0) || !c.question?.trim()) problems.push(`critère « ${c.id} » : poids > 0 et question requis.`);
  const somme = g.criteres.reduce((s, c) => s + c.poids, 0);
  if (Math.abs(somme - 1) > 1e-6) problems.push(`somme des poids = ${somme}, attendu 1.`);
  return problems;
};

/** Score pondéré arrondi au centième ; chaque critère doit être noté une fois, entre 0 et 10. */
export const scorePondere = (g: Grille, notes: NoteCritere[]): { score: number; problemes: string[] } => {
  const problemes: string[] = [];
  let score = 0;
  for (const c of g.criteres) {
    const n = notes.filter((x) => x.critere === c.id);
    if (n.length !== 1) problemes.push(`critère « ${c.id} » noté ${n.length} fois (attendu 1).`);
    else if (!(n[0].note >= 0 && n[0].note <= 10)) problemes.push(`critère « ${c.id} » : note ${n[0].note} hors 0-10.`);
    else score += n[0].note * c.poids;
  }
  for (const n of notes) if (!g.criteres.some((c) => c.id === n.critere)) problemes.push(`critère inconnu : « ${n.critere} ».`);
  return { score: Math.round(score * 100) / 100, problemes };
};

export const decisionQC = (g: Grille, notes: NoteCritere[], controles: ControleQC[]): DecisionQC => {
  const { score, problemes } = scorePondere(g, notes);
  if (problemes.length || score < g.seuil || controles.some((c) => !c.ok)) return "a_corriger";
  const bloquantFaible = g.criteres.some((c) => c.bloquant && (notes.find((n) => n.critere === c.id)?.note ?? 0) < g.seuil);
  return bloquantFaible ? "a_corriger" : "a_valider_par_humain";
};

export const validateRapportQC = (r: RapportQC, g: Grille): string[] => {
  const problems: string[] = [];
  if (r.grilleId !== g.id) problems.push(`grille « ${r.grilleId} » différente de « ${g.id} ».`);
  const { score, problemes } = scorePondere(g, r.notes);
  problems.push(...problemes);
  if (Math.abs(score - r.score) > 0.01) problems.push(`score annoncé ${r.score}, recalculé ${score}.`);
  if (r.seuil !== g.seuil) problems.push(`seuil annoncé ${r.seuil}, grille ${g.seuil}.`);
  if (!DECISIONS_QC.includes(r.decision)) problems.push(`décision interdite : « ${String(r.decision)} » (le QC ne valide jamais seul).`);
  else if (r.decision !== decisionQC(g, r.notes, r.controles)) problems.push(`décision « ${r.decision} » incohérente avec les notes et contrôles.`);
  if (r.decision === "a_corriger" && !r.corrections.length) problems.push("décision « à corriger » sans aucune correction demandée.");
  return problems;
};
