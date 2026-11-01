import React from "react";
import { AbsoluteFill, Audio } from "remotion";
import { clamp } from "../../editor/math.ts";
import { type MotionPlan, motionFontFaces } from "../../motion/library.ts";
import { AssetFonts } from "../AutoEdit/AssetFonts.tsx";
import { type MediaBase, mediaUrl } from "../AutoEdit/media.ts";
import { ScenesLayer } from "../AutoEdit/Scenes.tsx";

/** media : base des fichiers public/ (polices). Absente = staticFile (aperçu) ; au rendu, serveur local comme AutoEdit. */
export type MotionPresetProps = { plan: MotionPlan; media?: MediaBase };

const NO_SERVER: MediaBase = { project: "", builtin: "" };

/**
 * Preset de la DR STUDIO Motion Library : plan d'animation déjà validé, dessiné par le MÊME ScenesLayer que
 * les scènes graphiques du montage automatique. Aucune logique ici : tout est calculé dans src/motion (testé).
 */
export const MotionPreset: React.FC<MotionPresetProps> = ({ plan, media = NO_SERVER }) => {
  const m = plan.music;
  const fadeIn = m ? m.fadeInSec * plan.fps : 0;
  const fadeOut = m ? m.fadeOutSec * plan.fps : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: plan.background, overflow: "hidden" }}>
      <AssetFonts faces={motionFontFaces(plan.fontFamilies)} media={media} />
      <ScenesLayer scenes={plan.scenes} media={media} captionsY={1} />
      {m ? (
        <Audio
          src={mediaUrl(media, { kind: "builtin", path: m.path })}
          trimBefore={Math.round(m.startSec * plan.fps)}
          volume={(f) => m.volume * (fadeIn > 0 ? clamp(f / fadeIn) : 1) * (fadeOut > 0 ? clamp((plan.durationInFrames - f) / fadeOut) : 1)}
        />
      ) : null}
    </AbsoluteFill>
  );
};
