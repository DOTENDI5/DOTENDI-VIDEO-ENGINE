import { type AssetFont, type FontAssetLike, assetFontsFromCatalog } from "../editor/asset-fonts.ts";
import type { AssetEntry } from "./types.ts";

/** Polices des assets (public/assets/fonts) à partir du catalogue de la bibliothèque. */
export const fontsFromCatalog = (assets: AssetEntry[]): AssetFont[] =>
  assetFontsFromCatalog(
    assets.map(
      (a): FontAssetLike => ({
        type: a.type,
        origin: a.origin,
        ok: a.validation.errors.length === 0,
        path: a.path,
        family: a.font?.family ?? null,
        subfamily: a.font ? `${a.font.subfamily ?? ""}${a.font.italic ? " Italic" : ""}` : null,
        weight: a.font?.weight ?? null,
      }),
    ),
  );
