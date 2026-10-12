"use client";
import type { AssetEntry, Catalog, CatalogReport, Pack, ThemePack, UserMetadata } from "../../library/types";

export type UserPackView = Pack & { missingIds: string[] };
export type LibraryView = { catalog: Catalog; themePacks: ThemePack[]; userPacks: UserPackView[] };

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string };

const call = async <T>(url: string, init?: RequestInit): Promise<T> => {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("Le serveur local ne répond pas. Vérifiez que « npm run editor » est lancé.");
  }
  const body = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!body) throw new Error(`Réponse invalide du serveur (code ${res.status}).`);
  if (!body.ok) throw new Error(body.error);
  return body.data;
};
const json = (method: string, data: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(data) });

export const libraryApi = {
  view: () => call<LibraryView>("/api/library"),
  scan: () => call<{ generatedAt: string; count: number; report: CatalogReport }>("/api/library/scan", { method: "POST" }),
  saveMeta: (id: string, meta: UserMetadata) => call<AssetEntry | null>("/api/library/metadata", json("PUT", { id, meta })),
  createPack: (name: string, kind: Pack["kind"], description: string) => call<Pack>("/api/library/packs", json("POST", { name, kind, description })),
  updatePack: (id: string, patch: { name?: string; add?: string; remove?: string }) => call<Pack>("/api/library/packs", json("PATCH", { id, ...patch })),
  deletePack: (id: string) => call<{ deleted: string }>(`/api/library/packs?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
};

/** Adresse de lecture d'une ressource (par identifiant de catalogue uniquement). */
export const assetUrl = (a: AssetEntry) => `/api/library/file/${encodeURIComponent(a.id)}`;
export const thumbUrl = (a: AssetEntry, n: number) => `/api/library/file/${encodeURIComponent(a.id)}?vignette=${n}`;

export const TYPE_LABELS: Record<AssetEntry["type"], string> = {
  sfx: "Effets sonores",
  music: "Musique",
  broll: "B-roll",
  lottie: "Lottie",
  image: "Images",
  font: "Polices",
  lut: "LUTs (étalonnage)",
};
