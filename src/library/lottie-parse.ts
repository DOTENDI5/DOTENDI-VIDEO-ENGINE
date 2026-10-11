import type { LottieInfo } from "./types.ts";

/**
 * Vérifie qu'un JSON est une animation Lottie exploitable et en extrait les dimensions.
 * Rejette les fichiers .json qui ne sont pas des Lottie (configuration, catalogue…).
 */
export const parseLottie = (raw: unknown): LottieInfo => {
  if (!raw || typeof raw !== "object") throw new Error("JSON vide ou invalide.");
  const j = raw as Record<string, unknown>;
  const num = (k: string) => (typeof j[k] === "number" && Number.isFinite(j[k]) ? (j[k] as number) : null);
  const fr = num("fr");
  const ip = num("ip");
  const op = num("op");
  const w = num("w");
  const h = num("h");
  if (fr === null || ip === null || op === null || w === null || h === null || !Array.isArray(j.layers)) {
    throw new Error("Ce JSON n'est pas une animation Lottie (champs fr, ip, op, w, h ou layers absents).");
  }
  if (fr <= 0 || op <= ip || w <= 0 || h <= 0) throw new Error("Animation Lottie incohérente (durée ou dimensions nulles).");
  const assets = Array.isArray(j.assets) ? (j.assets as Record<string, unknown>[]) : [];
  return {
    version: typeof j.v === "string" ? j.v : null,
    fps: fr,
    frames: op - ip,
    durationSec: Math.round(((op - ip) / fr) * 1000) / 1000,
    width: w,
    height: h,
    layers: (j.layers as unknown[]).length,
    // Images externes : le fichier ne fonctionnera pas seul si elles ne sont pas incluses (data URI).
    hasImages: assets.some((a) => typeof a.p === "string" && !(a.p as string).startsWith("data:")),
  };
};
