// Paquet portable DR STUDIO : assemble les instructions communes (studio/ + skills de production) et UN profil client
// en un seul fichier Markdown à joindre à une conversation qui n'a pas accès au disque.
//   node --no-warnings scripts/studio-paquet.ts <client>        (ex. _MODELE)
// Sortie : studio/paquets/<client>-contexte-<AAAA-MM-JJ>[-n].md — jamais d'écrasement (suffixe -2, -3…).
// Le paquet ne lit, dans le dossier du client, que profil.json et LISEZMOI.md : aucun média, aucun autre client.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Fichiers communs, dans l'ordre de lecture (chemins relatifs à la racine du dépôt). */
export const COMMON_FILES = [
  "studio/DR_STUDIO_VIDEO_SYSTEM.md",
  "studio/PROCEDURE-STANDARD.md",
  "studio/NOUVELLE-MISSION.md",
  "studio/prompts-motion/CATALOGUE.md",
  "studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md",
  "studio/modeles/BRIEF.md",
  "studio/modeles/JOURNAL-DECISIONS.md",
  "studio/modeles/RAPPORT-QC.md",
  ".claude/skills/dr-production/SKILL.md",
  ".claude/skills/dr-diagnostic-rushes/SKILL.md",
  ".claude/skills/dr-direction-artistique/SKILL.md",
  ".claude/skills/dr-sous-titres/SKILL.md",
  ".claude/skills/dr-montage-zooms/SKILL.md",
  ".claude/skills/dr-motion-inserts/SKILL.md",
  ".claude/skills/dr-son-musique/SKILL.md",
  ".claude/skills/dr-controle-qualite/SKILL.md",
];

export class PaquetError extends Error {}

// ------------------------------------------------------------------------------------------- validation du profil

/** Styles de sous-titres du moteur (doit suivre CAPTION_STYLES de src/editor/validate.ts). */
const CAPTION_STYLES = ["simple", "motParMot", "karaoke", "motsCles", "bandeau", "anime", "createur", "editorial"];
const STATUTS = ["modele", "brouillon", "approuve"];
const COLOR = /^#[0-9a-fA-F]{6}$/;
const MEDIA_EXT = /\.(mp4|mov|m4v|mkv|avi|webm|wav|mp3|m4a|aac|flac|ogg|aif|aiff|wma)\b/i;
const ABS_PATH = /^([a-zA-Z]:[\\/]|\\\\|\/)/;

type Errs = { errors: string[]; warnings: string[] };
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

/** Vérifie un champ ; `kind` décrit le type attendu. Renvoie la valeur pour les contrôles suivants. */
const field = (e: Errs, o: Obj, key: string, at: string, kind: "string" | "boolean" | "number?" | "boolean?" | "string[]" | "object", extra?: (v: unknown) => string | null) => {
  const name = `${at}.${key}`;
  if (!(key in o)) {
    e.errors.push(`Champ manquant : ${name}`);
    return undefined;
  }
  const v = o[key];
  const ok =
    kind === "string" ? typeof v === "string"
    : kind === "boolean" ? typeof v === "boolean"
    : kind === "number?" ? v === null || (typeof v === "number" && Number.isFinite(v))
    : kind === "boolean?" ? v === null || typeof v === "boolean"
    : kind === "string[]" ? Array.isArray(v) && v.every((x) => typeof x === "string")
    : isObj(v);
  if (!ok) {
    e.errors.push(`Type invalide : ${name} (attendu ${kind.replace("?", " ou null")})`);
    return undefined;
  }
  const problem = extra?.(v);
  if (problem) e.errors.push(`${name} : ${problem}`);
  return v;
};
const section = (e: Errs, o: Obj, key: string, at = "profil") => (field(e, o, key, at, "object") as Obj | undefined) ?? null;
const oneOf = (values: string[]) => (v: unknown) => (values.includes(v as string) ? null : `valeur « ${String(v)} » non reconnue (${values.map((x) => x || "\"\"").join(", ")})`);
const color = (v: unknown) => (v === "" || COLOR.test(v as string) ? null : "couleur attendue au format #RRGGBB (ou vide)");
const range = (min: number, max: number) => (v: unknown) => (v === null || ((v as number) >= min && (v as number) <= max) ? null : `doit être entre ${min} et ${max}`);

/** Toutes les chaînes du profil (clés comprises), avec leur chemin, pour refuser médias et chemins de fichiers. */
const strings = (v: unknown, at: string, out: { at: string; s: string }[] = []) => {
  if (typeof v === "string") out.push({ at, s: v });
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${at}[${i}]`, out));
  else if (isObj(v)) for (const [k, x] of Object.entries(v)) {
    out.push({ at: `${at}.${k}`, s: k });
    strings(x, `${at}.${k}`, out);
  }
  return out;
};

/**
 * Valide la structure d'un profil client (version 1). `folder` = nom du dossier sous studio/clients/.
 * Erreurs = paquet refusé ; avertissements = signalés dans le paquet.
 */
export const validateProfile = (raw: unknown, folder: string): Errs => {
  const e: Errs = { errors: [], warnings: [] };
  if (!isObj(raw)) return { errors: ["Le profil doit être un objet JSON."], warnings: [] };
  if (raw.version !== 1) e.errors.push("profil.version : seule la version 1 est prise en charge");
  const statut = field(e, raw, "statut", "profil", "string", oneOf(STATUTS)) as string | undefined;

  const client = section(e, raw, "client");
  if (client) {
    for (const k of ["nom", "slug", "secteur", "langue", "contact"]) field(e, client, k, "profil.client", "string");
    if (statut === "modele" && folder !== "_MODELE") e.errors.push("Le statut « modele » est réservé au dossier _MODELE.");
    if (statut !== "modele" && client.slug !== folder) e.errors.push(`profil.client.slug (« ${String(client.slug)} ») doit être identique au nom du dossier (« ${folder} »).`);
  }
  const obj = section(e, raw, "objectif");
  if (obj) {
    for (const k of ["message", "publicCible", "actionAttendue", "ton"]) field(e, obj, k, "profil.objectif", "string");
    field(e, obj, "dureeCibleSec", "profil.objectif", "number?", range(1, 3600));
  }
  const id = section(e, raw, "identite");
  if (id) {
    const pal = section(e, id, "palette", "profil.identite");
    if (pal) for (const k of ["fond", "texte", "accent", "secondaire"]) field(e, pal, k, "profil.identite.palette", "string", color);
    const pol = section(e, id, "polices", "profil.identite");
    if (pol) for (const k of ["titre", "texte", "accent"]) field(e, pol, k, "profil.identite.polices", "string");
    field(e, id, "logo", "profil.identite", "string");
    field(e, id, "referencesArtistiques", "profil.identite", "string[]");
  }
  const st = section(e, raw, "sousTitres");
  if (st) {
    field(e, st, "style", "profil.sousTitres", "string", oneOf(["", ...CAPTION_STYLES]));
    field(e, st, "motsParPage", "profil.sousTitres", "number?", range(1, 12));
    field(e, st, "majuscules", "profil.sousTitres", "boolean?");
    field(e, st, "tailleMinPx", "profil.sousTitres", "number?", range(24, 200));
    field(e, st, "couleurMotCle", "profil.sousTitres", "string", color);
    field(e, st, "motsCles", "profil.sousTitres", "string[]");
    field(e, st, "lumiere", "profil.sousTitres", "string", oneOf(["", "aucune", "douce", "forte"]));
    field(e, st, "positionY", "profil.sousTitres", "number?", range(0.1, 0.9));
  }
  const cam = section(e, raw, "camera");
  if (cam) {
    field(e, cam, "intensiteZoom", "profil.camera", "string", oneOf(["", "aucune", "douce", "moyenne", "forte"]));
    field(e, cam, "accroche", "profil.camera", "string", oneOf(["", "statique", "pousseeLente", "punch"]));
    field(e, cam, "alternanceSurCoupes", "profil.camera", "boolean?");
    field(e, cam, "transitions", "profil.camera", "string[]");
  }
  const emo = section(e, raw, "emojis");
  if (emo) {
    const on = field(e, emo, "actives", "profil.emojis", "boolean");
    const max = field(e, emo, "maxParMinute", "profil.emojis", "number?", range(0, 6));
    if (field(e, emo, "correspondances", "profil.emojis", "object") && !Object.values(emo.correspondances as Obj).every((x) => typeof x === "string")) e.errors.push("profil.emojis.correspondances : chaque valeur doit être un émoji (texte)");
    field(e, emo, "interdits", "profil.emojis", "string[]");
    if (on === true && !max) e.warnings.push("Émojis activés mais maxParMinute vaut 0 ou null : aucun émoji ne sera placé.");
  }
  const mo = section(e, raw, "motion");
  if (mo) {
    field(e, mo, "promptsAutorises", "profil.motion", "string[]", (v) => {
      const bad = (v as string[]).filter((x) => !/^pm-(0[1-9]|1\d|2[0-2])$/.test(x));
      return bad.length ? `identifiants inconnus ${bad.join(", ")} (attendu pm-01 … pm-22, voir studio/prompts-motion/CATALOGUE.md)` : null;
    });
    field(e, mo, "intensite", "profil.motion", "string", oneOf(["", "sobre", "moyenne", "forte"]));
    field(e, mo, "notesDeStyle", "profil.motion", "string");
  }
  const son = section(e, raw, "son");
  if (son) {
    const mu = section(e, son, "musique", "profil.son");
    if (mu) {
      field(e, mu, "obligatoire", "profil.son.musique", "boolean");
      field(e, mu, "ambiance", "profil.son.musique", "string");
      field(e, mu, "volume", "profil.son.musique", "number?", range(0, 1));
      field(e, mu, "ducking", "profil.son.musique", "boolean");
      field(e, mu, "fonduEntreeSec", "profil.son.musique", "number?", range(0, 10));
      field(e, mu, "fonduSortieSec", "profil.son.musique", "number?", range(0, 10));
    }
    const sfx = section(e, son, "sfx", "profil.son");
    if (sfx) {
      field(e, sfx, "actives", "profil.son.sfx", "boolean?");
      field(e, sfx, "categoriesAutorisees", "profil.son.sfx", "string[]");
      field(e, sfx, "maxParMinute", "profil.son.sfx", "number?", range(0, 30));
      field(e, sfx, "volume", "profil.son.sfx", "number?", range(0, 1));
    }
    field(e, son, "lufsCible", "profil.son", "number?", range(-24, -9));
  }
  const ex = section(e, raw, "export");
  if (ex) {
    field(e, ex, "plateformes", "profil.export", "string[]");
    field(e, ex, "format", "profil.export", "string", oneOf(["", "vertical", "carre", "horizontal"]));
    field(e, ex, "resolution", "profil.export", "string", (v) => (v === "" || /^\d{3,4}x\d{3,4}$/.test(v as string) ? null : "format attendu LARGEURxHAUTEUR (ex. 1080x1920) ou vide"));
    field(e, ex, "fps", "profil.export", "number?", range(12, 60));
    field(e, ex, "dureeMaxSec", "profil.export", "number?", range(1, 3600));
  }
  field(e, raw, "interdits", "profil", "string[]");
  const val = section(e, raw, "validation");
  if (val) {
    field(e, val, "criteres", "profil.validation", "string[]");
    field(e, val, "approuvePar", "profil.validation", "string");
    field(e, val, "dateApprobation", "profil.validation", "string", (v) => (v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v as string) ? null : "format attendu AAAA-MM-JJ ou vide"));
  }

  // Un profil décrit des règles, jamais des fichiers : les médias restent dans le dossier de production.
  for (const { at, s } of strings(raw, "profil")) {
    if (MEDIA_EXT.test(s) || ABS_PATH.test(s.trim())) e.errors.push(`${at} : le profil ne doit contenir aucun fichier média ni chemin de fichier (« ${s.slice(0, 60)} »). Les médias vont dans workspace/productions/<production>/.`);
  }
  // Un profil « approuvé » doit l'être réellement.
  if (statut === "approuve") {
    const need: [string, unknown][] = [
      ["client.nom", client?.nom], ["objectif.message", obj?.message], ["export.format", ex?.format],
      ["validation.approuvePar", val?.approuvePar], ["validation.dateApprobation", val?.dateApprobation],
    ];
    for (const [k, v] of need) if (typeof v !== "string" || !v.trim()) e.errors.push(`Profil « approuve » : ${k} doit être renseigné.`);
  }
  for (const k of Object.keys(raw)) {
    if (!["version", "statut", "client", "objectif", "identite", "sousTitres", "camera", "emojis", "motion", "son", "export", "interdits", "validation", "$doc"].includes(k)) e.warnings.push(`Champ inconnu ignoré : profil.${k}`);
  }
  return e;
};

// ------------------------------------------------------------------------------------------- assemblage

const sha = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 12);
const today = () => new Date().toISOString().slice(0, 10);

export type PaquetResult = { outPath: string; included: string[]; missing: string[]; warnings: string[] };

/**
 * Construit le paquet. `root` = racine du dépôt ; `outDir` = dossier de sortie (défaut studio/paquets).
 * Lève PaquetError si le client est inconnu ou si son profil est invalide. Ne remplace jamais un fichier existant.
 */
export const buildPaquet = ({ root, client, outDir, date = today() }: { root: string; client: string; outDir?: string; date?: string }): PaquetResult => {
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(client)) throw new PaquetError(`Nom de client invalide : « ${client} » (lettres, chiffres, - et _ seulement).`);
  const clientDir = path.join(root, "studio", "clients", client);
  const profilePath = path.join(clientDir, "profil.json");
  if (!existsSync(profilePath)) throw new PaquetError(`Profil introuvable : studio/clients/${client}/profil.json. Copiez studio/clients/_MODELE/ vers studio/clients/${client}/ puis complétez profil.json.`);
  const profileText = readFileSync(profilePath, "utf8");
  let profile: unknown;
  try {
    profile = JSON.parse(profileText);
  } catch (err) {
    throw new PaquetError(`profil.json illisible (JSON invalide) : ${(err as Error).message}`);
  }
  const check = validateProfile(profile, client);
  if (check.errors.length) throw new PaquetError(`Profil invalide (${check.errors.length} erreur(s)) :\n- ${check.errors.join("\n- ")}`);

  const included: string[] = [];
  const missing: string[] = [];
  const parts: string[] = [];
  const add = (rel: string, body: string) => {
    included.push(rel);
    parts.push(`\n\n<!-- ===== DÉBUT ${rel} ===== -->\n## Fichier : \`${rel}\`  (sha256 ${sha(body)})\n\n${body.trim()}\n\n<!-- ===== FIN ${rel} ===== -->`);
  };
  for (const rel of COMMON_FILES) {
    const abs = path.join(root, rel);
    if (existsSync(abs)) add(rel, readFileSync(abs, "utf8"));
    else missing.push(rel);
  }
  // Notes du client (facultatives) puis profil : les deux seuls fichiers lus dans son dossier.
  const notesRel = `studio/clients/${client}/LISEZMOI.md`;
  if (existsSync(path.join(root, notesRel))) add(notesRel, readFileSync(path.join(root, notesRel), "utf8"));
  add(`studio/clients/${client}/profil.json`, "```json\n" + profileText.trim() + "\n```");

  const statut = (profile as Obj).statut as string;
  const header = [
    `# Paquet portable DR STUDIO — client « ${client} »`,
    "",
    `Généré le ${date} par \`scripts/studio-paquet.ts\` depuis le dépôt DOTENDI. Profil : \`studio/clients/${client}/profil.json\` (statut : **${statut}**${statut === "approuve" ? "" : " — NON approuvé par le client"}).`,
    "",
    "> **À lire par l'assistant qui reçoit ce document.** Ce paquet est une copie texte. Vous n'avez PAS accès au disque",
    "> de l'utilisateur, au logiciel DOTENDI, aux rushes ni aux exports : vous pouvez préparer un brief, des décisions",
    "> de montage, des textes, des plans d'inserts et des listes de contrôle, mais vous ne pouvez rien mesurer, rendre",
    "> ni exporter.",
    "> Un seul profil client figure ici ; n'utilisez aucune règle d'un autre client.",
    "",
    "## Contenu",
    ...included.map((f, i) => `${i + 1}. \`${f}\``),
    "",
    "## Fichiers de référence manquants",
    ...(missing.length ? missing.map((f) => `- \`${f}\` (absent du dépôt au moment de la génération)`) : ["- aucun"]),
    "",
    "## Avertissements sur le profil",
    ...(check.warnings.length ? check.warnings.map((w) => `- ${w}`) : ["- aucun"]),
  ].join("\n");

  const dir = outDir ?? path.join(root, "studio", "paquets");
  mkdirSync(dir, { recursive: true });
  const text = header + parts.join("") + "\n";
  for (let n = 1; n < 1000; n++) {
    const outPath = path.join(dir, `${client}-contexte-${date}${n === 1 ? "" : `-${n}`}.md`);
    try {
      writeFileSync(outPath, text, { encoding: "utf8", flag: "wx" }); // « wx » : échoue si le fichier existe
      return { outPath, included, missing, warnings: check.warnings };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }
  }
  throw new PaquetError("Trop de paquets portant le même nom aujourd'hui (999).");
};

// ------------------------------------------------------------------------------------------- ligne de commande

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const client = process.argv[2];
  if (!client) {
    console.error("Usage : node --no-warnings scripts/studio-paquet.ts <client>   (ex. _MODELE)");
    process.exit(2);
  }
  try {
    const r = buildPaquet({ root: path.resolve(import.meta.dirname, ".."), client });
    console.log(`Paquet écrit : ${r.outPath}`);
    console.log(`Fichiers inclus : ${r.included.length}`);
    if (r.missing.length) console.log(`Fichiers de référence MANQUANTS (${r.missing.length}) :\n- ${r.missing.join("\n- ")}`);
    for (const w of r.warnings) console.log(`Avertissement : ${w}`);
  } catch (err) {
    console.error(err instanceof PaquetError ? `Refusé : ${err.message}` : err);
    process.exit(1);
  }
}
