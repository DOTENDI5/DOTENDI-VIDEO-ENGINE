// Bibliothèque de connaissances des agents créatifs (creatif/bibliotheque/<catégorie>/<id>.md).
// Une fiche = en-tête « clé: valeur » entre deux lignes « --- », puis le corps Markdown. Taxonomie reprise de Notion
// (« Bibliothèque des cerveaux créatifs »). Accès refusé par défaut : un agent ne lit que les catégories et statuts que
// creatif/acces.json lui accorde. Limite : ce filtre vaut pour le script de consultation, pas pour l'outil Read.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const CATEGORIES_BIBLIO = ["strategie", "motion", "affiches", "camera", "avatars", "storytelling", "direction-artistique", "son-voix"] as const;
export type CategorieBiblio = (typeof CATEGORIES_BIBLIO)[number];

/** à étudier → testé → validé ; « rejeté » est conservé pour ne pas refaire l'essai. */
export const STATUTS_FICHE = ["a_etudier", "teste", "valide", "rejete"] as const;
export type StatutFiche = (typeof STATUTS_FICHE)[number];

/** decision = choix du fondateur ; principe = règle de métier ; reference = œuvre étudiée ; prompt = prompt testé. */
export const TYPES_FICHE = ["decision", "principe", "reference", "prompt"] as const;
export type TypeFiche = (typeof TYPES_FICHE)[number];

export type MetaFiche = {
  id: string;
  titre: string;
  type: TypeFiche;
  categorie: CategorieBiblio;
  /** URL, « notion:<id de page> » ou « interne ». */
  source: string;
  licence: string;
  statut: StatutFiche;
  date_consultation: string;
  /** Date du test ou de la décision ; obligatoire pour « teste » et « valide ». */
  date_validation?: string;
  tags: string[];
};

export type Fiche = MetaFiche & { chemin: string; corps: string };

const ID = /^[a-z0-9][a-z0-9-]{2,79}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const parseFiche = (texte: string): { meta: Record<string, string | string[]>; corps: string } | { erreur: string } => {
  const lignes = texte.replace(/\r\n/g, "\n").split("\n");
  if (lignes[0] !== "---") return { erreur: "en-tête absent (la fiche doit commencer par « --- »)." };
  const fin = lignes.indexOf("---", 1);
  if (fin < 0) return { erreur: "en-tête non fermé (« --- » manquant)." };
  const meta: Record<string, string | string[]> = {};
  for (const l of lignes.slice(1, fin)) {
    if (!l.trim()) continue;
    const i = l.indexOf(":");
    if (i < 1) return { erreur: `ligne d'en-tête illisible : « ${l} ».` };
    const v = l.slice(i + 1).trim();
    meta[l.slice(0, i).trim()] = v.startsWith("[") && v.endsWith("]") ? v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean) : v;
  }
  return { meta, corps: lignes.slice(fin + 1).join("\n").trim() };
};

export const validateMetaFiche = (m: Record<string, unknown>): string[] => {
  const problems: string[] = [];
  if (typeof m.id !== "string" || !ID.test(m.id)) problems.push(`id invalide : « ${String(m.id)} ».`);
  if (typeof m.titre !== "string" || !m.titre.trim()) problems.push("titre vide.");
  if (!TYPES_FICHE.includes(m.type as TypeFiche)) problems.push(`type inconnu : ${String(m.type)}.`);
  if (!CATEGORIES_BIBLIO.includes(m.categorie as CategorieBiblio)) problems.push(`catégorie inconnue : ${String(m.categorie)}.`);
  if (!STATUTS_FICHE.includes(m.statut as StatutFiche)) problems.push(`statut inconnu : ${String(m.statut)}.`);
  if (typeof m.source !== "string" || !m.source.trim()) problems.push("source vide.");
  if (typeof m.licence !== "string" || !m.licence.trim()) problems.push("licence vide (écrire « inconnue » si elle n'est pas établie).");
  if (typeof m.date_consultation !== "string" || !DATE.test(m.date_consultation)) problems.push("date_consultation absente ou non AAAA-MM-JJ.");
  if (m.date_validation !== undefined && (typeof m.date_validation !== "string" || !DATE.test(m.date_validation))) problems.push("date_validation non AAAA-MM-JJ.");
  if (m.tags !== undefined && !Array.isArray(m.tags)) problems.push("tags : liste attendue ([a, b]).");
  if (m.statut === "teste" || m.statut === "valide") {
    if (m.date_validation === undefined) problems.push(`statut « ${m.statut} » sans date_validation.`);
    if (typeof m.licence === "string" && m.licence.trim().toLowerCase() === "inconnue") problems.push(`statut « ${m.statut} » avec une licence inconnue.`);
  }
  return problems;
};

/** Charge toutes les fiches ; LISEZMOI.md et les fichiers hors catégorie sont ignorés. */
export const chargerBibliotheque = (dir: string): { fiches: Fiche[]; problemes: string[] } => {
  const fiches: Fiche[] = [];
  const problemes: string[] = [];
  const vus = new Map<string, string>();
  for (const cat of readdirSync(dir)) {
    const catDir = path.join(dir, cat);
    if (!statSync(catDir).isDirectory()) continue;
    for (const f of readdirSync(catDir).filter((x) => x.endsWith(".md") && x !== "LISEZMOI.md").sort()) {
      const chemin = path.join(cat, f);
      const r = parseFiche(readFileSync(path.join(catDir, f), "utf8"));
      if ("erreur" in r) {
        problemes.push(`${chemin} : ${r.erreur}`);
        continue;
      }
      const p = validateMetaFiche(r.meta);
      if (p.length) {
        problemes.push(...p.map((x) => `${chemin} : ${x}`));
        continue;
      }
      const meta = { ...r.meta, tags: (r.meta.tags as string[] | undefined) ?? [] } as MetaFiche;
      if (meta.categorie !== cat) problemes.push(`${chemin} : catégorie « ${meta.categorie} » différente du dossier « ${cat} ».`);
      if (`${meta.id}.md` !== f) problemes.push(`${chemin} : nom de fichier différent de l'id « ${meta.id} ».`);
      const deja = vus.get(meta.id);
      if (deja) problemes.push(`${chemin} : id en doublon avec ${deja}.`);
      vus.set(meta.id, chemin);
      fiches.push({ ...meta, chemin, corps: r.corps });
    }
  }
  return { fiches, problemes };
};

export type Acces = { version: 1; agents: Record<string, { categories: string[]; statuts: string[] }> };

export const validateAcces = (raw: unknown): string[] => {
  if (typeof raw !== "object" || raw === null) return ["acces.json absent ou invalide."];
  const a = raw as Record<string, unknown>;
  if (a.version !== 1) return [`version d'acces.json non prise en charge : ${String(a.version)}.`];
  if (typeof a.agents !== "object" || a.agents === null) return ["acces.json : « agents » manquant."];
  const problems: string[] = [];
  for (const [agent, regle] of Object.entries(a.agents as Record<string, { categories?: unknown; statuts?: unknown }>)) {
    if (!Array.isArray(regle.categories) || !regle.categories.length) problems.push(`${agent} : aucune catégorie.`);
    else for (const c of regle.categories) if (!CATEGORIES_BIBLIO.includes(c as CategorieBiblio)) problems.push(`${agent} : catégorie inconnue « ${String(c)} ».`);
    if (!Array.isArray(regle.statuts) || !regle.statuts.length) problems.push(`${agent} : aucun statut.`);
    else for (const s of regle.statuts) if (!STATUTS_FICHE.includes(s as StatutFiche)) problems.push(`${agent} : statut inconnu « ${String(s)} ».`);
  }
  return problems;
};

/** Fiches lisibles par un agent ; refus si l'agent ou la catégorie demandée ne sont pas autorisés. */
export const fichesPourAgent = (fiches: Fiche[], acces: Acces, agent: string, filtre: { categorie?: string } = {}): { fiches: Fiche[] } | { erreur: string } => {
  const regle = acces.agents[agent];
  if (!regle) return { erreur: `Agent « ${agent} » absent d'acces.json : accès refusé.` };
  if (filtre.categorie !== undefined && !regle.categories.includes(filtre.categorie)) return { erreur: `Catégorie « ${filtre.categorie} » non autorisée pour ${agent}.` };
  const cats = filtre.categorie !== undefined ? [filtre.categorie] : regle.categories;
  return { fiches: fiches.filter((f) => cats.includes(f.categorie) && regle.statuts.includes(f.statut)) };
};
