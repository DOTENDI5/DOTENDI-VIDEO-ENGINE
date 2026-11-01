// Génération du catalogue de la bibliothèque (Node uniquement : lit les fichiers, appelle FFmpeg).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, open, readdir, readFile, realpath, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ffprobeJson, measureLoudness } from "../server/media.ts";
import { toolPaths } from "../server/tools.ts";
import { analyzePcm, s16leToFloat } from "./audio-analysis.ts";
import { defaultCategory, inferSfxRoles, tagsFromFileName } from "./classify.ts";
import { parseFont } from "./font-parse.ts";
import { parseLottie } from "./lottie-parse.ts";
import { guessLutCategory, parseCube } from "../editor/lut.ts";
import { ASSET_DIRS, type AssetEntry, type AssetType, type AudioAnalysis, type Catalog, type CatalogReport, SUPPORTED_EXT, type UserMetadata } from "./types.ts";

export const CATALOG_FILE = "asset-catalog.json";
/**
 * Version des analyses. À incrémenter dès qu'une mesure change (nouveau champ, nouvelle règle) :
 * un catalogue d'une autre version est entièrement réanalysé au lieu de garder des mesures périmées.
 */
export const ANALYZER_VERSION = 3;
export const METADATA_FILE = "asset-metadata.json";
export const PACKS_FILE = "asset-packs.json";
const ROOT_FILES = new Set([CATALOG_FILE, METADATA_FILE, PACKS_FILE, "README.md"]);

/** Polices système utilisées par l'éditeur (présentes sur ce PC, jamais copiées dans le projet). */
export const SYSTEM_FONTS: { file: string; usage: string }[] = [
  { file: "segoeui.ttf", usage: "texte courant" },
  { file: "seguibl.ttf", usage: "titres épais" },
  { file: "ariblk.ttf", usage: "sous-titres épais" },
  { file: "impact.ttf", usage: "mots-clés percutants" },
  { file: "georgia.ttf", usage: "style éditorial" },
  { file: "verdana.ttf", usage: "texte large lisible" },
  { file: "trebuc.ttf", usage: "texte secondaire" },
];

export type BuildOptions = {
  /** Dossier public/ (le catalogue vit dans public/assets/). */
  publicDir: string;
  /** Cache des vignettes vidéo. */
  cacheDir: string;
  /** Dossier des polices Windows (null = ne pas inclure les polices système). */
  systemFontsDir: string | null;
  onProgress?: (done: number, total: number, file: string) => void;
};

const rel = (publicDir: string, abs: string) => path.relative(publicDir, abs).split(path.sep).join("/");

/** Empreinte : fichier complet jusqu'à 64 Mo, sinon taille + début + fin (rapide sur les gros clips). */
const fileHash = async (file: string, size: number) => {
  const h = createHash("sha1");
  const fh = await open(file, "r");
  try {
    if (size <= 64 * 1024 ** 2) h.update(new Uint8Array(await fh.readFile()));
    else {
      const chunk = 4 * 1024 ** 2;
      const a = new Uint8Array(chunk);
      const b = new Uint8Array(chunk);
      await fh.read(a, 0, chunk, 0);
      await fh.read(b, 0, chunk, size - chunk);
      h.update(String(size)).update(a).update(b);
    }
  } finally {
    await fh.close();
  }
  return h.digest("hex");
};

/** Décode l'audio en PCM mono 22,05 kHz (arguments séparés, aucun shell). */
const decodeMono = (file: string, maxSec: number) =>
  new Promise<Float32Array>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let size = 0;
    const concat = () => {
      const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
      let o = 0;
      for (const c of chunks) {
        out.set(c, o);
        o += c.length;
      }
      return out;
    };
    const p = spawn(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-t", String(maxSec), "-i", file, "-vn", "-ac", "1", "-ar", "22050", "-f", "s16le", "-"], { windowsHide: true });
    p.stdout.on("data", (d: Uint8Array) => {
      size += d.length;
      if (size <= 22050 * 2 * (maxSec + 1)) chunks.push(new Uint8Array(d));
    });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(s16leToFloat(concat())) : reject(new Error(`Décodage audio impossible : ${err.trim()}`))));
  });

const runFfmpeg = (args: string[]) =>
  new Promise<string>((resolve, reject) => {
    let err = "";
    const p = spawn(toolPaths().ffmpeg, args, { windowsHide: true });
    p.stdout.resume();
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(err) : reject(new Error(err.trim().split("\n").pop() ?? "erreur FFmpeg"))));
  });

/** Changements de plan (filtre scene de FFmpeg) et 3 vignettes pour vérification visuelle. */
const analyzeVideo = async (file: string, id: string, durationSec: number, cacheDir: string, publicDir: string) => {
  await mkdir(cacheDir, { recursive: true });
  const log = await runFfmpeg(["-hide_banner", "-i", file, "-an", "-vf", "select='gt(scene,0.35)',showinfo", "-f", "null", "-"]);
  const sceneChanges = [...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Math.round(Number(m[1]) * 100) / 100).slice(0, 50);
  const thumbnails: string[] = [];
  for (const [i, frac] of [0.1, 0.5, 0.9].entries()) {
    const out = path.join(cacheDir, `${id}-${i + 1}.jpg`);
    if (!existsSync(out)) await runFfmpeg(["-hide_banner", "-loglevel", "error", "-y", "-ss", String(Math.max(0, durationSec * frac)), "-i", file, "-frames:v", "1", "-vf", "scale=320:-2", out]);
    thumbnails.push(path.relative(publicDir, out).split(path.sep).join("/"));
  }
  return { sceneChanges, thumbnails };
};

/**
 * Fichiers des assets, en suivant aussi les dossiers reliés par lien ou jonction Windows (ressources
 * externes en lecture seule, ex. C:\DR_STUDIO_PUB\assets, sans copie). Chaque dossier réel n'est
 * parcouru qu'une fois : un lien qui boucle vers un parent est ignoré.
 */
export const listAssetFiles = async (dir: string, seen = new Set<string>()): Promise<string[]> => {
  if (!existsSync(dir)) return [];
  const real = await realpath(dir);
  if (seen.has(real)) return [];
  seen.add(real);
  const out: string[] = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    if (d.name.startsWith(".")) continue;
    const p = path.join(dir, d.name);
    const isDir = d.isDirectory() || (d.isSymbolicLink() && (await stat(p).then((s) => s.isDirectory()).catch(() => false)));
    if (isDir) out.push(...(await listAssetFiles(p, seen)));
    else if (d.isFile() || d.isSymbolicLink()) out.push(p);
  }
  return out;
};
const walk = (dir: string) => listAssetFiles(dir);

const typeOfPath = (relInAssets: string): AssetType | null => {
  for (const [type, dir] of Object.entries(ASSET_DIRS) as [AssetType, string][]) {
    if (relInAssets.startsWith(`${dir}/`)) return type;
  }
  return null;
};

/** Validation : liste explicite de ce qui manque pour qu'une ressource soit exploitable en confiance. */
const validate = (e: AssetEntry): AssetEntry["validation"] => {
  const missing: string[] = [];
  if (e.license.status === "inconnue" && e.origin === "bibliotheque") missing.push("licence non documentée");
  if (!e.tags.some((t) => t.source === "utilisateur")) missing.push("tags (aucun tag saisi, seulement des hypothèses)");
  if ((e.type === "music" || e.type === "broll") && e.mood.length === 0) missing.push("ambiance");
  if (e.type === "broll" && e.verifiedSubjects.length === 0) missing.push("sujets visibles vérifiés");
  if (e.type === "sfx" && (e.roleHypotheses[0]?.confidence ?? 0) < 0.6) missing.push("rôle sonore à confirmer");
  if (e.durationSec === null && ["sfx", "music", "broll", "lottie"].includes(e.type)) missing.push("durée");
  const errors = e.validation.errors;
  return { status: errors.length ? "erreur" : missing.length ? "incomplet" : "ok", missing, errors };
};

const sanitizeUserMeta = (raw: unknown): Record<string, UserMetadata> => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as Record<string, UserMetadata>;
};

export const readUserMetadata = async (publicDir: string) => {
  const file = path.join(publicDir, "assets", METADATA_FILE);
  if (!existsSync(file)) return {};
  try {
    return sanitizeUserMeta(JSON.parse(await readFile(file, "utf8")));
  } catch {
    throw new Error(`${METADATA_FILE} est illisible (JSON invalide). Corrigez-le ou restaurez-le avant d'actualiser.`);
  }
};

export const readCatalog = async (publicDir: string): Promise<Catalog | null> => {
  const file = path.join(publicDir, "assets", CATALOG_FILE);
  if (!existsSync(file)) return null;
  return JSON.parse(await readFile(file, "utf8")) as Catalog;
};

/** Applique les métadonnées saisies par l'utilisateur sur une entrée (elles priment toujours). */
export const applyUserMetadata = (e: AssetEntry, m: UserMetadata | undefined): AssetEntry => {
  if (!m) return e;
  const tags = [...(m.tags ?? []).map((value) => ({ value, source: "utilisateur" as const })), ...e.tags.filter((t) => t.source !== "utilisateur" && !(m.tags ?? []).includes(t.value))];
  const lic = m.license;
  const hasLicense = Boolean(lic && (lic.name || lic.url || lic.source));
  return {
    ...e,
    category: m.category ?? e.category,
    subcategory: m.subcategory ?? e.subcategory,
    tags,
    keywords: m.keywords ?? e.keywords,
    mood: m.mood ?? e.mood,
    intensity: m.intensity ?? e.intensity,
    energy: m.energy ?? e.energy,
    emotion: m.emotion ?? e.emotion,
    useCases: m.useCases ?? e.useCases,
    verifiedSubjects: m.verifiedSubjects ?? e.verifiedSubjects,
    momentsOfInterest: m.momentsOfInterest ?? e.momentsOfInterest,
    license: hasLicense
      ? { status: "documentee", name: lic?.name ?? null, source: lic?.source ?? null, url: lic?.url ?? null, restrictions: lic?.restrictions ?? null }
      : e.license,
    roleHypotheses: e.type === "sfx" && m.role ? inferSfxRoles(e.name, e.audio, e.durationSec, m.role) : e.roleHypotheses,
    verified: m.verified ?? e.verified,
    autorisationProprietaire: m.autorisationProprietaire ?? e.autorisationProprietaire ?? null,
    notes: m.notes ?? e.notes,
  };
};

const emptyLicense = (): AssetEntry["license"] => ({ status: "inconnue", name: null, source: null, url: null, restrictions: null });

const baseEntry = (type: AssetType, name: string, p: string, origin: AssetEntry["origin"], size: number, hash: string, mtimeMs: number): AssetEntry => ({
  id: `${type}-${hash.slice(0, 10)}`,
  type,
  name,
  path: p,
  origin,
  category: defaultCategory(type),
  subcategory: null,
  format: path.extname(name).slice(1).toLowerCase(),
  sizeBytes: size,
  durationSec: null,
  width: null,
  height: null,
  fps: null,
  sampleRate: null,
  channels: null,
  hash,
  mtimeMs,
  tags: tagsFromFileName(name),
  keywords: [],
  mood: [],
  intensity: null,
  energy: null,
  emotion: [],
  useCases: [],
  verifiedSubjects: [],
  momentsOfInterest: [],
  license: emptyLicense(),
  roleHypotheses: [],
  audio: null,
  video: null,
  font: null,
  lottie: null,
  lut: null,
  verified: false,
  autorisationProprietaire: null,
  validation: { status: "ok", missing: [], errors: [] },
  duplicateOf: [],
  notes: null,
});

/** Analyse technique d'un fichier (sans métadonnées utilisateur). */
const analyzeFile = async (type: AssetType, abs: string, entry: AssetEntry, o: BuildOptions): Promise<AssetEntry> => {
  const e = { ...entry };
  if (type === "font") {
    if (/\.woff2?$/i.test(abs)) {
      // Format compressé : non analysable ici. Chargé et vérifié par le navigateur au moment de l'usage.
      e.validation.missing.push("Police WOFF/WOFF2 : famille et graisse déduites du nom de fichier, caractères français non vérifiés.");
      return e;
    }
    e.font = parseFont(new Uint8Array(await readFile(abs)));
    if (e.font.family) e.tags = [{ value: e.font.family.toLowerCase(), source: "mesure" }, ...e.tags];
    return e;
  }
  if (type === "lut") {
    const lut = parseCube(await readFile(abs, "utf8"));
    const guess = guessLutCategory(e.name);
    e.lut = { size: lut.size, title: lut.title, guessedCategory: guess?.category ?? null, guessReason: guess?.reason ?? null };
    e.subcategory = guess ? `${guess.category} (hypothèse : ${guess.reason})` : null;
    return e;
  }
  if (type === "lottie") {
    e.lottie = parseLottie(JSON.parse(await readFile(abs, "utf8")));
    e.durationSec = e.lottie.durationSec;
    e.width = e.lottie.width;
    e.height = e.lottie.height;
    e.fps = e.lottie.fps;
    if (e.lottie.hasImages) e.validation.errors.push("Le Lottie référence des images externes : il ne s'affichera pas correctement seul.");
    return e;
  }
  if (type === "image" && e.format === "svg") return e;
  const probe = await ffprobeJson(abs);
  const v = probe.streams?.find((s) => s.codec_type === "video");
  const a = probe.streams?.find((s) => s.codec_type === "audio");
  const dur = Number(probe.format?.duration ?? 0);
  if (type === "image") {
    e.width = v?.width ?? null;
    e.height = v?.height ?? null;
    return e;
  }
  e.durationSec = dur > 0 ? Math.round(dur * 1000) / 1000 : null;
  if (type === "sfx" || type === "music") {
    if (!a) throw new Error("Aucune piste audio dans ce fichier.");
    e.sampleRate = a.sample_rate ? Number(a.sample_rate) : null;
    e.channels = a.channels ?? null;
    const pcm = await decodeMono(abs, type === "sfx" ? 30 : 60);
    const analysis: AudioAnalysis = { ...analyzePcm(pcm, 22050), integratedLufs: null };
    if (type === "music") analysis.integratedLufs = (await measureLoudness(abs))?.integratedLufs ?? null;
    e.audio = analysis;
    if (type === "sfx") e.roleHypotheses = inferSfxRoles(e.name, analysis, e.durationSec);
    return e;
  }
  if (type === "broll") {
    if (!v) throw new Error("Aucune piste vidéo dans ce fichier.");
    e.width = v.width ?? null;
    e.height = v.height ?? null;
    const [num, den] = (v.avg_frame_rate ?? "0/1").split("/").map(Number);
    e.fps = den ? Math.round((num / den) * 100) / 100 : null;
    e.channels = a?.channels ?? null;
    e.video = e.durationSec ? await analyzeVideo(abs, e.id, e.durationSec, o.cacheDir, o.publicDir) : null;
    e.momentsOfInterest = e.video?.sceneChanges ?? [];
  }
  return e;
};

/**
 * Parcourt public/assets/, analyse les fichiers nouveaux ou modifiés, applique les métadonnées
 * utilisateur et écrit asset-catalog.json. Ne crée, ne déplace et ne supprime aucun média.
 */
export const buildCatalog = async (o: BuildOptions): Promise<Catalog> => {
  const assetsDir = path.join(o.publicDir, "assets");
  const previous = await readCatalog(o.publicDir).catch(() => null);
  // Analyses réutilisées seulement si elles ont été produites par la même version de l'analyseur.
  const reusable = previous && previous.analyzerVersion === ANALYZER_VERSION ? previous.assets : [];
  const prevByPath = new Map(reusable.map((a) => [a.path, a]));
  const userMeta = await readUserMetadata(o.publicDir);
  const report: CatalogReport = {
    generatedAt: new Date().toISOString(),
    counts: { sfx: 0, music: 0, lottie: 0, broll: 0, image: 0, font: 0, lut: 0 },
    missingFiles: [],
    unsupported: [],
    duplicates: [],
    incomplete: [],
    errors: [],
  };

  const files = await walk(assetsDir);
  const candidates: { abs: string; type: AssetType; origin: AssetEntry["origin"]; p: string }[] = [];
  for (const abs of files) {
    const r = rel(assetsDir, abs);
    if (!r.includes("/") && ROOT_FILES.has(r)) continue;
    const type = typeOfPath(r);
    if (!type) {
      report.unsupported.push({ path: `assets/${r}`, reason: "Hors des dossiers de type (sound-effects, music, lottie, videos/b-roll, images, fonts)." });
      continue;
    }
    if (!SUPPORTED_EXT[type].includes(path.extname(abs).toLowerCase())) {
      report.unsupported.push({ path: `assets/${r}`, reason: `Format ${path.extname(abs) || "sans extension"} non pris en charge pour ${type} (acceptés : ${SUPPORTED_EXT[type].join(", ")}).` });
      continue;
    }
    candidates.push({ abs, type, origin: "bibliotheque", p: rel(o.publicDir, abs) });
  }
  if (o.systemFontsDir) {
    for (const f of SYSTEM_FONTS) {
      const abs = path.join(/*turbopackIgnore: true*/ o.systemFontsDir, f.file);
      if (existsSync(/*turbopackIgnore: true*/ abs)) candidates.push({ abs, type: "font", origin: "systeme", p: abs });
    }
  }

  const assets: AssetEntry[] = [];
  let done = 0;
  for (const c of candidates) {
    o.onProgress?.(done++, candidates.length, c.p);
    const name = path.basename(c.abs);
    try {
      const st = await stat(c.abs);
      const prev = prevByPath.get(c.p);
      let entry: AssetEntry;
      if (prev && prev.sizeBytes === st.size && prev.mtimeMs === st.mtimeMs && prev.validation.errors.length === 0) {
        // Inchangé : on garde uniquement l'analyse technique ; tout ce qui vient de l'utilisateur
        // est remis à zéro puis réappliqué (une information retirée de asset-metadata.json disparaît).
        const fresh = baseEntry(prev.type, prev.name, prev.path, prev.origin, prev.sizeBytes, prev.hash, prev.mtimeMs);
        entry = {
          ...fresh,
          durationSec: prev.durationSec,
          width: prev.width,
          height: prev.height,
          fps: prev.fps,
          sampleRate: prev.sampleRate,
          channels: prev.channels,
          tags: prev.tags.filter((t) => t.source !== "utilisateur"),
          audio: prev.audio,
          video: prev.video,
          font: prev.font,
          lottie: prev.lottie,
          lut: prev.lut,
          momentsOfInterest: prev.video?.sceneChanges ?? [],
          roleHypotheses: prev.type === "sfx" ? inferSfxRoles(prev.name, prev.audio, prev.durationSec) : [],
        };
      } else {
        const hash = await fileHash(c.abs, st.size);
        entry = await analyzeFile(c.type, c.abs, baseEntry(c.type, name, c.p, c.origin, st.size, hash, st.mtimeMs), o);
      }
      if (c.origin === "systeme") {
        const usage = SYSTEM_FONTS.find((f) => f.file === name)?.usage;
        entry.notes = `Police système Windows (${usage}). Licence non documentée dans le projet : utilisable pour le rendu sur ce PC, ne pas copier ni redistribuer le fichier.`;
        entry.category = "FONTS (système)";
      }
      entry = applyUserMetadata(entry, userMeta[c.p]);
      assets.push(entry);
    } catch (err) {
      report.errors.push({ path: c.p, error: err instanceof Error ? err.message : String(err) });
    }
  }

  // Doublons (même contenu, chemins différents).
  const byHash = new Map<string, AssetEntry[]>();
  for (const a of assets) byHash.set(a.hash, [...(byHash.get(a.hash) ?? []), a]);
  for (const [hash, list] of byHash) {
    if (list.length < 2) continue;
    report.duplicates.push({ hash, paths: list.map((a) => a.path) });
    for (const a of list) a.duplicateOf = list.filter((b) => b !== a).map((b) => b.path);
  }
  // Identifiants uniques même en cas de doublon de contenu.
  const seen = new Map<string, number>();
  for (const a of assets) {
    const n = seen.get(a.id) ?? 0;
    seen.set(a.id, n + 1);
    if (n > 0) a.id = `${a.id}-${n + 1}`;
  }
  for (const a of assets) {
    a.validation = validate(a);
    report.counts[a.type]++;
    if (a.validation.status === "incomplet") report.incomplete.push({ path: a.path, missing: a.validation.missing });
  }
  // Métadonnées qui décrivent un fichier absent.
  const present = new Set(assets.map((a) => a.path));
  report.missingFiles = Object.keys(userMeta).filter((p) => !present.has(p));

  const catalog: Catalog = { version: 1, analyzerVersion: ANALYZER_VERSION, generatedAt: report.generatedAt, root: "public/assets", assets: assets.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)), report };
  await mkdir(assetsDir, { recursive: true });
  const out = path.join(assetsDir, CATALOG_FILE);
  await writeFile(`${out}.tmp`, JSON.stringify(catalog, null, 1), "utf8");
  await rename(`${out}.tmp`, out);
  return catalog;
};

/** Écrit (fusionne) les métadonnées utilisateur d'une ressource. */
export const saveUserMetadata = async (publicDir: string, assetPath: string, meta: UserMetadata) => {
  const all = await readUserMetadata(publicDir);
  all[assetPath] = meta;
  const file = path.join(publicDir, "assets", METADATA_FILE);
  await writeFile(`${file}.tmp`, JSON.stringify(all, null, 1), "utf8");
  await rename(`${file}.tmp`, file);
};
