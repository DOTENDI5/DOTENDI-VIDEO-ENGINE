import React from "react";
import { AbsoluteFill } from "remotion";
import { type MotionPlan, motionFontFaces } from "../../motion/library.ts";
import { AssetFonts } from "../AutoEdit/AssetFonts.tsx";
import type { MediaBase } from "../AutoEdit/media.ts";
import { ScenesLayer } from "../AutoEdit/Scenes.tsx";

/** media : base des fichiers public/ (polices). Absente = staticFile (aperçu) ; au rendu, serveur local comme AutoEdit. */
export type MotionPresetProps = { plan: MotionPlan; media?: MediaBase };

const NO_SERVER: MediaBase = { project: "", builtin: "" };

/**
 * Preset de la DR STUDIO Motion Library : plan d'animation déjà validé, dessiné par le MÊME ScenesLayer que
 * les scènes graphiques du montage automatique. Aucune logique ici : tout est calculé dans src/motion (testé).
 */
export const MotionPreset: React.FC<MotionPresetProps> = ({ plan, media = NO_SERVER }) => (
  <AbsoluteFill style={{ backgroundColor: plan.background, overflow: "hidden" }}>
    <AssetFonts faces={motionFontFaces(plan.fontFamilies)} media={media} />
    <ScenesLayer scenes={plan.scenes} media={media} captionsY={1} />
  </AbsoluteFill>
);
