import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LottieOverlay } from "../AutoEdit/LottieOverlay.tsx";

export type BibliothequeTestProps = {
  /** Chemin d'un Lottie du catalogue, relatif à public/. */
  lottie: string | null;
  /** Polices à comparer (familles réellement disponibles). */
  fonts: { family: string; weight: number }[];
  text: string;
};

export const defaultBibliothequeProps: BibliothequeTestProps = {
  lottie: "assets/lottie/demo-cercle-pulse.json",
  fonts: [
    { family: "Arial", weight: 900 },
    { family: "Impact", weight: 400 },
    { family: "Segoe UI", weight: 900 },
    { family: "Georgia", weight: 400 },
  ],
  text: "Été : 1 250 € grâce à « l’œil » !",
};

/** Typographie française : espace insécable fine avant ; ! ? » et après «, insécable avant : et dans les nombres. */
export const frenchNbsp = (s: string) =>
  s
    .replace(/ ([;!?»])/g, " $1")
    .replace(/« /g, "« ")
    .replace(/ :/g, " :")
    .replace(/(\d) (\d{3})/g, "$1 $2");

/** Composition de test : rendu Lottie + comparatif typographique (accents, chiffres, lisibilité). */
export const BibliothequeTest: React.FC<BibliothequeTestProps> = ({ lottie, fonts, text }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const k = width / 1080;
  return (
    <AbsoluteFill style={{ background: "#0B1F5C", color: "#fff", padding: 60 * k }}>
      <div style={{ fontFamily: "Segoe UI", fontSize: 34 * k, opacity: 0.7 }}>Test de la bibliothèque — image {frame}</div>
      {lottie ? <LottieOverlay src={staticFile(lottie)} x={0.5} y={0.2} scale={0.32} loop /> : null}
      <div style={{ position: "absolute", left: 60 * k, right: 60 * k, top: "38%", display: "grid", gap: 36 * k }}>
        {fonts.map((f) => (
          <div key={`${f.family}-${f.weight}`}>
            <div style={{ fontFamily: "Segoe UI", fontSize: 26 * k, color: "#FF2D95" }}>
              {f.family} {f.weight}
            </div>
            <div style={{ fontFamily: `"${f.family}"`, fontWeight: f.weight, fontSize: 64 * k, lineHeight: 1.1 }}>{frenchNbsp(text)}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
