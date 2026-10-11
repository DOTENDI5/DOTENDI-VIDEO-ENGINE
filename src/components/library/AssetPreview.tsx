"use client";
import { Player } from "@remotion/player";
import React, { useEffect, useState } from "react";
import { AbsoluteFill } from "remotion";
import { FRENCH_TEST_CHARS } from "../../library/font-parse";
import type { AssetEntry } from "../../library/types";
import { LottieOverlay } from "../../remotion/AutoEdit/LottieOverlay";
import { assetUrl, thumbUrl } from "./libraryApi";

const LottieCard: React.FC<{ src: string }> = ({ src }) => (
  <AbsoluteFill style={{ background: "#0b1f5c" }}>
    <LottieOverlay src={src} x={0.5} y={0.5} scale={0.9} loop />
  </AbsoluteFill>
);

/** Police de la bibliothèque : chargée depuis son fichier ; police système : déjà installée. */
const useFontFamily = (a: AssetEntry) => {
  const [family, setFamily] = useState<string | null>(a.origin === "systeme" ? a.font?.family ?? null : null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (a.origin === "systeme" || !a.font) return;
    const name = `biblio-${a.id}`;
    const face = new FontFace(name, `url(${assetUrl(a)})`, { weight: String(a.font.weight ?? 400), style: a.font.italic ? "italic" : "normal" });
    face
      .load()
      .then((f) => {
        document.fonts.add(f);
        setFamily(name);
      })
      .catch(() => setError("Police illisible par le navigateur."));
  }, [a]);
  return { family, error };
};

export const FontSample: React.FC<{ asset: AssetEntry; text: string; size?: number }> = ({ asset, text, size = 34 }) => {
  const { family, error } = useFontFamily(asset);
  if (error) return <p className="text-xs text-red-300">{error}</p>;
  if (!family) return <p className="text-xs text-zinc-500">Chargement de la police…</p>;
  return (
    <p style={{ fontFamily: `"${family}"`, fontWeight: asset.font?.weight ?? 400, fontStyle: asset.font?.italic ? "italic" : "normal", fontSize: size, lineHeight: 1.15 }} className="break-words text-white">
      {text}
    </p>
  );
};

/** Aperçu réel de chaque type : lecteurs natifs, vignettes mesurées, Lottie via Remotion Player. */
export const AssetPreview: React.FC<{ asset: AssetEntry; compact?: boolean }> = ({ asset: a, compact }) => {
  if (a.type === "sfx" || a.type === "music") return <audio controls preload="none" src={assetUrl(a)} className="h-9 w-full" />;
  if (a.type === "broll") {
    return (
      <div className="grid gap-2">
        {!compact && a.video?.thumbnails.length ? (
          <div className="grid grid-cols-3 gap-1">
            {a.video.thumbnails.map((_, i) => (
              // Vignettes générées par FFmpeg à 10 %, 50 % et 90 % du clip : pour VÉRIFIER le contenu.
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={thumbUrl(a, i + 1)} alt={`Vignette ${i + 1} de ${a.name}`} className="w-full rounded" />
            ))}
          </div>
        ) : null}
        <video controls preload="metadata" src={assetUrl(a)} className="max-h-64 w-full rounded bg-black" />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  if (a.type === "image") return <img src={assetUrl(a)} alt={a.name} className="max-h-64 rounded bg-black/40 object-contain" />;
  if (a.type === "lottie" && a.lottie) {
    return (
      <Player
        component={LottieCard}
        inputProps={{ src: assetUrl(a) }}
        durationInFrames={Math.max(1, Math.round(a.lottie.frames))}
        fps={a.lottie.fps}
        compositionWidth={a.lottie.width}
        compositionHeight={a.lottie.height}
        style={{ width: compact ? 140 : 260, aspectRatio: `${a.lottie.width} / ${a.lottie.height}` }}
        controls
        loop
        autoPlay={!compact}
        acknowledgeRemotionLicense
      />
    );
  }
  if (a.type === "font") return <FontSample asset={a} text={compact ? "Été 1 250 €" : `Été : « l’œil » à 1 250 € ! ${FRENCH_TEST_CHARS}`} size={compact ? 22 : 34} />;
  return <p className="text-xs text-zinc-500">Aperçu non disponible pour ce format.</p>;
};
