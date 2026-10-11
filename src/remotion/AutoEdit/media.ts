import { staticFile } from "remotion";
import type { MediaRef } from "../../editor/types.ts";

/**
 * Adresses de base des médias. En aperçu : routes de l'application Next.js.
 * En rendu : petit serveur local lancé par le processus de rendu.
 * Une base vide pour "builtin" = dossier public/ servi par Remotion (staticFile).
 */
export type MediaBase = { project: string; builtin: string };

export const mediaUrl = (base: MediaBase, ref: MediaRef) => {
  const encoded = ref.path.split("/").map(encodeURIComponent).join("/");
  if (ref.kind === "builtin") return base.builtin ? `${base.builtin}${encoded}` : staticFile(ref.path);
  return `${base.project}${encoded}`;
};
