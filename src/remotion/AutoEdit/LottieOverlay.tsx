import { Lottie, type LottieAnimationData } from "@remotion/lottie";
import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, useVideoConfig } from "remotion";

/**
 * Animation Lottie positionnée sur la vidéo. Le JSON est chargé avec delayRender : le rendu attend
 * l'animation au lieu de produire des images vides. Un fichier introuvable arrête le rendu avec un
 * message explicite plutôt que de rendre silencieusement sans l'animation.
 */
export const LottieOverlay: React.FC<{ src: string; x: number; y: number; scale: number; loop?: boolean }> = ({ src, x, y, scale, loop = false }) => {
  const { width } = useVideoConfig();
  const [handle] = useState(() => delayRender(`Chargement de l'animation Lottie ${src}`));
  const [data, setData] = useState<LottieAnimationData | null>(null);
  useEffect(() => {
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(`Animation Lottie introuvable (${r.status}) : ${src}`);
        return r.json();
      })
      .then((json: LottieAnimationData) => {
        setData(json);
        continueRender(handle);
      })
      .catch((err: Error) => cancelRender(err));
  }, [src, handle]);
  if (!data) return null;
  const size = width * scale;
  return (
    <div style={{ position: "absolute", left: x * width - size / 2, top: `calc(${y * 100}% - ${size / 2}px)`, width: size, height: size, pointerEvents: "none" }}>
      <Lottie animationData={data} loop={loop} style={{ width: "100%", height: "100%" }} />
    </div>
  );
};
