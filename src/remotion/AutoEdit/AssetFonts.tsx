import { useEffect } from "react";
import { continueRender, delayRender } from "remotion";
import type { AssetFont } from "../../editor/asset-fonts.ts";
import { type MediaBase, mediaUrl } from "./media.ts";

/**
 * Polices des assets (public/assets/fonts) chargées par @font-face avant de dessiner.
 * Chaque face n'est enregistrée qu'une fois par page, même si plusieurs rendus la demandent.
 * Échec de chargement → avertissement dans le journal du rendu, police de secours utilisée.
 */
const loads = new Map<string, Promise<void>>();

const loadFace = (f: AssetFont, url: string) => {
  const key = `${f.family}|${f.weight}|${f.style}|${url}`;
  let p = loads.get(key);
  if (!p) {
    p = new FontFace(f.family, `url("${url}")`, { weight: String(f.weight), style: f.style })
      .load()
      .then((face) => {
        document.fonts.add(face);
      })
      .catch((err: unknown) => {
        console.warn(`Police indisponible au rendu : « ${f.family} » ${f.weight} (${f.path}) : ${err instanceof Error ? err.message : String(err)}. Police de secours utilisée.`);
      });
    loads.set(key, p);
  }
  return p;
};

/** Attend que toutes les polices d'assets demandées jusqu'ici soient chargées (ou en échec). */
export const waitForAssetFonts = () => Promise.all([...loads.values()]).then(() => undefined);

export const AssetFonts: React.FC<{ faces: AssetFont[]; media: MediaBase }> = ({ faces, media }) => {
  const key = faces.map((f) => `${f.family}|${f.weight}|${f.style}|${f.path}`).join(";");
  useEffect(() => {
    if (!faces.length) return;
    // Une retenue par liste de polices : le rendu de l'image attend leur chargement.
    const handle = delayRender(`Chargement des polices des assets (${faces.length})`);
    Promise.all(faces.map((f) => loadFace(f, mediaUrl(media, { kind: "builtin", path: f.path })))).finally(() => continueRender(handle));
    // La liste est identifiée par sa clé (faces et media sont recréés à chaque plan).
  }, [key]);
  return null;
};
