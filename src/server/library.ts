// Service de la bibliothèque côté serveur : catalogue, métadonnées, packs utilisateur.
import { existsSync } from "node:fs";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { PACKS_FILE, buildCatalog, readCatalog, readUserMetadata, saveUserMetadata } from "../library/catalog-build.ts";
import { brollPacks, fontPacks, musicPacks } from "../library/packs.ts";
import type { AssetEntry, Catalog, Pack, UserMetadata } from "../library/types.ts";
import { PUBLIC_DIR, UserError } from "./paths.ts";

const g = globalThis as typeof globalThis & { __dotendiScan?: Promise<Catalog> | null };

const buildOpts = () => ({
  publicDir: PUBLIC_DIR,
  cacheDir: path.join(PUBLIC_DIR, "assets", ".cache", "vignettes"),
  systemFontsDir: process.platform === "win32" ? "C:\\Windows\\Fonts" : null,
});

/** Une seule actualisation à la fois (deux clics rapprochés partagent la même). */
export const scanLibrary = () => {
  if (!g.__dotendiScan) g.__dotendiScan = buildCatalog(buildOpts()).finally(() => (g.__dotendiScan = null));
  return g.__dotendiScan;
};

export const getCatalog = async (): Promise<Catalog> => (await readCatalog(PUBLIC_DIR)) ?? (await scanLibrary());

export const findAsset = async (id: string): Promise<AssetEntry> => {
  const a = (await getCatalog()).assets.find((x) => x.id === id);
  if (!a) throw new UserError("Ressource introuvable dans le catalogue (fichier retiré ? actualisez le catalogue).", 404);
  return a;
};

/** Chemin réel d'une ressource du catalogue (refuse tout ce qui n'y figure pas). */
export const assetFile = (a: AssetEntry) => {
  const file = a.origin === "systeme" ? a.path : path.join(PUBLIC_DIR, ...a.path.split("/"));
  if (!existsSync(file)) throw new UserError(`Fichier absent : ${a.path}. Actualisez le catalogue.`, 404);
  return file;
};

const LIMITS = { tags: 30, text: 200 };
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, LIMITS.tags) : undefined);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, LIMITS.text) : undefined);
const scale = (v: unknown) => (typeof v === "number" && v >= 1 && v <= 5 ? Math.round(v) : undefined);

/** Nettoie les métadonnées reçues de l'interface avant de les écrire. */
export const sanitizeUserMetadata = (raw: unknown): UserMetadata => {
  const m = (raw ?? {}) as Record<string, unknown>;
  const lic = (m.license ?? {}) as Record<string, unknown>;
  const url = str(lic.url);
  if (url && !/^https?:\/\//i.test(url)) throw new UserError("L'adresse de la licence doit commencer par http:// ou https://.");
  const roles = ["rise", "cinematic-rise", "impact", "hit", "whoosh", "pop", "click", "transition", "notification", "ambiance", "reveal", "success"];
  return {
    category: str(m.category),
    subcategory: str(m.subcategory),
    tags: strList(m.tags),
    keywords: strList(m.keywords),
    mood: strList(m.mood),
    emotion: strList(m.emotion),
    useCases: strList(m.useCases),
    verifiedSubjects: strList(m.verifiedSubjects),
    intensity: scale(m.intensity),
    energy: scale(m.energy),
    role: typeof m.role === "string" && roles.includes(m.role) ? (m.role as UserMetadata["role"]) : undefined,
    momentsOfInterest: Array.isArray(m.momentsOfInterest) ? m.momentsOfInterest.filter((x): x is number => typeof x === "number" && x >= 0).slice(0, 50) : undefined,
    license: str(lic.name) || url || str(lic.source) ? { name: str(lic.name), url, source: str(lic.source), restrictions: str(lic.restrictions) } : undefined,
    verified: typeof m.verified === "boolean" ? m.verified : undefined,
    notes: str(m.notes),
  };
};

export const updateMetadata = async (id: string, raw: unknown) => {
  const a = await findAsset(id);
  if (a.origin === "systeme") throw new UserError("Les polices système ne sont pas modifiables ici.");
  const avant = (await readUserMetadata(PUBLIC_DIR))[a.path];
  const meta = sanitizeUserMetadata(raw);
  await saveUserMetadata(PUBLIC_DIR, a.path, avant?.autorisationProprietaire ? { ...meta, autorisationProprietaire: avant.autorisationProprietaire } : meta);
  return scanLibrary();
};

// ---------- Packs utilisateur ----------
const packsFile = () => path.join(PUBLIC_DIR, "assets", PACKS_FILE);

export const readPacks = async (): Promise<Pack[]> => {
  if (!existsSync(packsFile())) return [];
  try {
    return JSON.parse(await readFile(packsFile(), "utf8")) as Pack[];
  } catch {
    throw new UserError(`${PACKS_FILE} est illisible (JSON invalide).`, 500);
  }
};

const writePacks = async (packs: Pack[]) => {
  await writeFile(`${packsFile()}.tmp`, JSON.stringify(packs, null, 1), "utf8");
  await rename(`${packsFile()}.tmp`, packsFile());
};

export const createPack = async (name: string, kind: Pack["kind"], description: string) => {
  const n = name.trim().slice(0, 80);
  if (!n) throw new UserError("Donnez un nom au pack.");
  const packs = await readPacks();
  const now = new Date().toISOString();
  const pack: Pack = { id: `pack-${Date.now().toString(36)}`, name: n, kind, description: description.slice(0, 300), assetIds: [], createdAt: now, updatedAt: now };
  await writePacks([...packs, pack]);
  return pack;
};

export const updatePack = async (id: string, patch: { name?: string; description?: string; add?: string; remove?: string }) => {
  const packs = await readPacks();
  const p = packs.find((x) => x.id === id);
  if (!p) throw new UserError("Pack introuvable.", 404);
  if (patch.add) {
    const a = await findAsset(patch.add); // jamais d'identifiant absent du catalogue
    if (p.kind !== "mixte" && a.type !== p.kind) throw new UserError(`Ce pack accepte seulement le type « ${p.kind} ».`);
    if (!p.assetIds.includes(a.id)) p.assetIds.push(a.id);
  }
  if (patch.remove) p.assetIds = p.assetIds.filter((x) => x !== patch.remove);
  if (patch.name?.trim()) p.name = patch.name.trim().slice(0, 80);
  if (patch.description !== undefined) p.description = patch.description.slice(0, 300);
  p.updatedAt = new Date().toISOString();
  await writePacks(packs);
  return p;
};

export const deletePack = async (id: string) => {
  const packs = await readPacks();
  if (!packs.some((p) => p.id === id)) throw new UserError("Pack introuvable.", 404);
  await writePacks(packs.filter((p) => p.id !== id));
};

/** Vue complète pour l'interface : catalogue + packs thématiques calculés + packs utilisateur. */
export const libraryView = async () => {
  const catalog = await getCatalog();
  const userPacks = await readPacks();
  const ids = new Set(catalog.assets.map((a) => a.id));
  return {
    catalog,
    themePacks: [...musicPacks(catalog.assets), ...brollPacks(catalog.assets), ...fontPacks(catalog.assets)],
    // Un pack peut référencer une ressource retirée depuis : on le signale au lieu de la montrer.
    userPacks: userPacks.map((p) => ({ ...p, missingIds: p.assetIds.filter((id) => !ids.has(id)) })),
  };
};
