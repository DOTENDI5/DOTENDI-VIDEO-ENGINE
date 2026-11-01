// Bibliothèque Motion Design (pack acheté « Motion Video Director 3.5.2 », 20 styles + effets sonores).
// Le pack est copié À L'IDENTIQUE hors Git (workspace/bibliotheque-motion/original, licence mono-utilisateur sans
// diffusion) ; ce module ne fait que LIRE ses fichiers et en tirer des fiches. Rien n'est inventé : chaque champ vient
// d'un fichier du pack (SKILL.md, template.html, README) ; les suggestions DOTENDI sont marquées comme telles.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { WORKSPACE } from "../server/paths.ts";

export const racinePack = () => process.env.DOTENDI_MOTION_PACK ?? path.join(WORKSPACE, "bibliotheque-motion", "original");
export const dossierStyles = () => path.join(racinePack(), "20-reference-motion-styles");

export type CleCouleur = "bg" | "c1" | "c2" | "c3" | "c4";
export type FamillePolice = "sans" | "mono" | "serif";

export type FicheStyle = {
  id: string;
  numero: number;
  nom: string;
  description: string;
  /** Ce que le style fabrique (tableau du README du pack). */
  fabrique: string;
  fichiers: { template: string; skill: string; renderPy: string; preview: string };
  empreintes: Record<string, string>;
  contrat: string[];
  mouvement: string[];
  bonPour: string[];
  variations: string[];
  eviter: string[];
  /** Phrase « This style: » du pack : rôle de text, sub et des couleurs. */
  roles: string;
  defauts: { dureeSec: number; texte: string; sousTexte: string; couleurs: Partial<Record<CleCouleur, string>> };
  cles: CleCouleur[];
  /** Longueur conseillée par le pack pour `text`, si elle est chiffrée (ex. « 4-8 characters »). */
  longueurTexte: { min: number; max: number; unite: "caracteres" | "mots" } | null;
  separateurLignes: boolean;
  /** Textes écrits en dur dans le gabarit (non modifiables par les paramètres), ex. « DEPARTURES ». */
  textesFixes: string[];
  /** Familles de police réellement utilisées par le dessin (au-delà de leur définition commune). */
  polices: FamillePolice[];
  /** Capacités communes du gabarit (même harnais pour les 20 styles, vérifié à la lecture). */
  capacites: { transparence: boolean; formatsLibres: boolean; deterministe: boolean; medias: false };
  /** Événements de mouvement repérés dans la section « Motion » (mots-clés) : base des suggestions de sons. */
  evenements: string[];
  sfxSuggeres: { categorie: string; raison: string }[];
};

export type EffetSonore = { id: string; categorie: string; nom: string; chemin: string; sha1: string; tailleOctets: number; doublonDotendi: string | null; licence: "inconnue" };

const sha256 = (f: string) => createHash("sha256").update(new Uint8Array(readFileSync(f))).digest("hex");
const section = (md: string, titre: string) => {
  const m = new RegExp(`^## ${titre}[^\\n]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m").exec(md);
  return m ? m[1].trim() : "";
};
const puces = (txt: string) => txt.split("\n").filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, "").trim());

/** Valeurs par défaut lues dans le gabarit (lignes DEFAULT_* du pack). */
export const lireDefauts = (html: string): FicheStyle["defauts"] => {
  const dur = /DEFAULT_DUR\s*=\s*([\d.]+)/.exec(html);
  const txt = /DEFAULT_TEXT\s*=\s*(['"`])((?:\\.|(?!\1).)*)\1/.exec(html);
  const sub = /DEFAULT_SUB\s*=\s*(['"`])((?:\\.|(?!\1).)*)\1/.exec(html);
  const cols = /DEFAULT_COLORS\s*=\s*\{([^}]*)\}/.exec(html);
  const couleurs: Partial<Record<CleCouleur, string>> = {};
  for (const m of (cols?.[1] ?? "").matchAll(/(bg|c[1-4])\s*:\s*'(#[0-9a-fA-F]{6})'/g)) couleurs[m[1] as CleCouleur] = m[2].toLowerCase();
  return { dureeSec: dur ? Number(dur[1]) : NaN, texte: txt?.[2] ?? "", sousTexte: sub?.[2] ?? "", couleurs };
};

export const lireLongueur = (roles: string): FicheStyle["longueurTexte"] => {
  const c = /(\d+)\s*-\s*(\d+)\s*(characters|letters)/i.exec(roles);
  if (c) return { min: +c[1], max: +c[2], unite: "caracteres" };
  const w = /best with (\d+)\s*-\s*(\d+)/i.exec(roles);
  return w ? { min: +w[1], max: +w[2], unite: "mots" } : null;
};

/** Textes littéraux passés aux fonctions de dessin de texte du gabarit, hors valeurs par défaut (modifiables). */
export const lireTextesFixes = (html: string, defauts: { texte: string; sousTexte: string }) =>
  [...new Set([...html.matchAll(/\b\w*(?:Text|osd)\(\s*'([^']{2,})'/g)].map((m) => m[1]))].filter((t) => t !== defauts.texte && t !== defauts.sousTexte && (t.match(/[A-Za-z]/g) ?? []).length >= 2);

/** Familles utilisées dans le code du style (la définition commune du harnais compte pour une occurrence). */
export const lirePolices = (html: string): FamillePolice[] => {
  const n = (k: string) => (html.match(new RegExp(`\\b${k}\\b`, "g")) ?? []).length;
  return ["sans" as const, ...(n("MONO") > 1 ? ["mono" as const] : []), ...(n("SERIF") > 1 ? ["serif" as const] : [])];
};

// Vocabulaire du mouvement → événement → catégorie de sons du pack. Suggestion DOTENDI (non issue du pack, non écoutée).
const mots = (...m: string[]) => new RegExp(`\\b(${m.join("|")})(s|es|ed|ing|ping|ped)?\\b`, "i");
const EVENEMENTS: [RegExp, string, string, string][] = [
  [mots("flicker", "stutter", "buzz"), "scintillement", "Clicks", "allumage par à-coups"],
  [mots("pop", "bounce", "squash", "sticker", "spring"), "apparition élastique", "Pop", "apparition avec rebond"],
  [mots("slam", "punch", "smash", "hit", "impact", "burst"), "impact", "Whooshes", "arrivée brusque (aucun son d'impact dans le pack : souffle court)"],
  [mots("flip", "flap", "tick"), "mécanique", "Gear", "mouvement mécanique répétitif"],
  [mots("draw", "sweep", "wipe", "slide", "fly", "flie", "spin", "orbit", "rotate", "morph", "flow"), "mouvement", "Whooshes", "déplacement ou rotation"],
  [mots("reveal", "rise", "build", "grow", "assemble", "form"), "montée", "Risers", "construction progressive vers une révélation"],
  [mots("count", "counter", "number", "stat", "scan", "data", "type", "cursor", "prompt"), "données", "Data Collect", "compteur, saisie ou données"],
  [mots("flash", "shutter", "snap", "glitch", "tracking"), "flash", "Camera Shutters", "flash ou coupure nette"],
];

export const evenementsDe = (mouvement: string[]) => {
  // « word count » (longueur du texte) n'est pas un compteur animé.
  const texte = mouvement.join(" ").replace(/word count/gi, "");
  const ev = EVENEMENTS.filter(([re]) => re.test(texte));
  const vus = new Set<string>();
  return {
    evenements: ev.map(([, e]) => e),
    sfxSuggeres: ev.filter(([, , c]) => (vus.has(c) ? false : (vus.add(c), true))).map(([, , categorie, raison]) => ({ categorie, raison })),
  };
};

/** Fiches des 20 styles, lues dans le pack. Un fichier manquant ou une section absente est une ERREUR (pas de valeur inventée). */
export const chargerStyles = (): FicheStyle[] => {
  const dir = dossierStyles();
  if (!existsSync(dir)) throw new Error(`Bibliothèque Motion Design absente : ${dir}`);
  const readme = readFileSync(path.join(dir, "README.md"), "utf8");
  const table = new Map<string, { numero: number; nom: string; fabrique: string }>();
  for (const m of readme.matchAll(/^\|\s*(\d+)\s*\|\s*\*\*([^*]+)\*\*\s*\|\s*`([^`]+)`\s*\|\s*([^|]+)\|/gm)) table.set(m[3], { numero: +m[1], nom: m[2].trim(), fabrique: m[4].trim() });
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.startsWith("motion-")).map((d) => {
    const f = (n: string) => path.join(dir, d.name, n);
    const fichiers = { template: f("template.html"), skill: f("SKILL.md"), renderPy: f("render.py"), preview: f("preview.jpg") };
    for (const [k, p] of Object.entries(fichiers)) if (!existsSync(p)) throw new Error(`${d.name} : fichier ${k} manquant (${p}).`);
    const md = readFileSync(fichiers.skill, "utf8");
    const html = readFileSync(fichiers.template, "utf8");
    const roles = /\*\*This style:\*\*\s*(.+)/.exec(md)?.[1].trim() ?? "";
    const defauts = lireDefauts(html);
    const mouvement = puces(section(md, "Motion"));
    if (!roles || !mouvement.length || !Number.isFinite(defauts.dureeSec)) throw new Error(`${d.name} : SKILL.md ou gabarit incomplet.`);
    const t = table.get(d.name);
    if (!t) throw new Error(`${d.name} absent du tableau du README du pack.`);
    return {
      id: d.name, numero: t.numero, nom: t.nom, fabrique: t.fabrique,
      description: /description:\s*'((?:[^']|'')*)'/.exec(md)?.[1].replace(/''/g, "'") ?? "",
      fichiers, empreintes: Object.fromEntries(Object.entries(fichiers).map(([k, p]) => [k, sha256(p)])),
      contrat: puces(section(md, "Style contract")), mouvement, bonPour: puces(section(md, "Good for")), variations: puces(section(md, "Variations")), eviter: puces(section(md, "Avoid")),
      roles, defauts, cles: Object.keys(defauts.couleurs) as CleCouleur[], longueurTexte: lireLongueur(roles), separateurLignes: /\|/.test(roles.split("Colours")[0]),
      polices: lirePolices(html),
      textesFixes: lireTextesFixes(html, defauts),
      capacites: { transparence: /ALPHA/.test(html), formatsLibres: /U = Math\.min\(W, H\)/.test(html), deterministe: /reseed/.test(html) && !/Math\.random\(\)/.test(html.replace(/\/\/[^\n]*/g, "")), medias: false },
      ...evenementsDe(mouvement),
    } satisfies FicheStyle;
  }).sort((a, b) => a.numero - b.numero);
};

/** Effets sonores du pack, avec le fichier DOTENDI identique s'il existe déjà (empreinte SHA-1 du catalogue). */
export const chargerEffets = (catalogueDotendi: { assets: { hash: string; path: string }[] } | null): EffetSonore[] => {
  const racine = path.join(racinePack(), "sound-effects");
  const parHash = new Map((catalogueDotendi?.assets ?? []).map((a) => [a.hash, a.path]));
  const marcher = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? marcher(path.join(d, e.name)) : [path.join(d, e.name)]));
  return marcher(racine).filter((f) => /\.(wav|mp3)$/i.test(f)).map((f) => {
    const rel = path.relative(racine, f).split(path.sep);
    const categorie = rel[0].startsWith("Data Collect") ? "Data Collect" : rel[0];
    const sha1 = createHash("sha1").update(new Uint8Array(readFileSync(f))).digest("hex");
    const nom = path.basename(f).replace(/\.(wav|mp3)$/i, "").trim();
    return { id: `${categorie}/${nom}`.toLowerCase().replace(/[^a-z0-9/]+/g, "-"), categorie, nom, chemin: f, sha1, tailleOctets: statSync(f).size, doublonDotendi: parHash.get(sha1) ?? null, licence: "inconnue" as const };
  }).sort((a, b) => a.id.localeCompare(b.id));
};

/** Démonstrations du pack (bibliothèque distincte des animations générées) : jamais présentées comme un rendu DOTENDI. */
export const demonstrations = () => {
  const r = racinePack();
  const styles = dossierStyles();
  return [
    { id: "apercu-20-styles-video", type: "video", chemin: path.join(styles, "PREVIEW-all-20-styles.mp4"), legende: "Démonstration du pack : les 20 styles" },
    { id: "apercu-20-styles-image", type: "image", chemin: path.join(styles, "PREVIEW-all-20-styles.jpg"), legende: "Planche du pack : les 20 styles" },
    { id: "galerie-html", type: "html", chemin: path.join(styles, "gallery.html"), legende: "Galerie interactive du pack (à ouvrir dans Chrome)" },
    ...readdirSync(path.join(r, "assets")).map((n) => ({ id: `pack-${n}`, type: /\.gif$/i.test(n) ? "gif" : "image", chemin: path.join(r, "assets", n), legende: `Visuel promotionnel du pack (${n}), réalisé par l'auteur du pack` })),
  ].filter((d) => existsSync(d.chemin));
};
