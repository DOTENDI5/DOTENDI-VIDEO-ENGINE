"use client";

import { Player, type PlayerRef } from "@remotion/player";
import type { NextPage } from "next";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  CompositionProps,
  defaultMyCompProps,
  DURATION_IN_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../../types/constants";
import { RenderControls } from "../components/RenderControls";
import { Spacing } from "../components/Spacing";
import { Tips } from "../components/Tips";
import { DrStudioFinal } from "../remotion/DrStudioFinal";
import { Main } from "../remotion/MyComp/Main";
import { defaultDrStudioProject, DR_STUDIO_DURATION, DR_STUDIO_FPS, DR_STUDIO_HEIGHT, DR_STUDIO_WIDTH, type DrStudioProject } from "../../types/dr-studio";
import { SceneTimeline } from "../components/SceneTimeline";

const Home: NextPage = () => {
  const [text, setText] = useState<string>(defaultMyCompProps.title);
  const [studioProject, setStudioProject] = useState<DrStudioProject>(defaultDrStudioProject);
  const [currentFrame, setCurrentFrame] = useState(0);
  const playerRef = useRef<PlayerRef>(null);
  
  useEffect(() => {
    const player = playerRef.current;
    if (!player) {
      return;
    }
    const handleFrameUpdate = (event: { detail: { frame: number } }) => setCurrentFrame(event.detail.frame);
    player.addEventListener("frameupdate", handleFrameUpdate);
    return () => player.removeEventListener("frameupdate", handleFrameUpdate);
  }, []);


  const inputProps: z.infer<typeof CompositionProps> = useMemo(() => {
    return {
      title: text,
    };
  }, [text]);

  const updateProject = <Key extends keyof DrStudioProject>(key: Key, value: DrStudioProject[Key]) => {
    setStudioProject((project) => ({ ...project, [key]: value }));
  };

  const seekTo = (frame: number) => {
    setCurrentFrame(frame);
    playerRef.current?.seekTo(frame);
  };

  return (
    <div>
      <div className="max-w-screen-md m-auto mb-5 px-4">
        <div className="overflow-hidden rounded-geist shadow-[0_0_200px_rgba(0,0,0,0.15)] mb-10 mt-16">
          <Player
            component={Main}
            inputProps={inputProps}
            durationInFrames={DURATION_IN_FRAMES}
            fps={VIDEO_FPS}
            compositionHeight={VIDEO_HEIGHT}
            compositionWidth={VIDEO_WIDTH}
            style={{
              width: "100%",
            }}
            controls
            autoPlay
            loop
            initiallyMuted
            acknowledgeRemotionLicense
          />
        </div>

        <div className="mb-10 rounded-2xl border border-[#d7af5f]/20 bg-[#080808] p-4 text-white shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs uppercase tracking-[0.28em] text-[#d7af5f]">DR / 001</p>
              <h2 className="text-3xl font-semibold tracking-tight">Scene editor</h2>
            </div>
            <button
              type="button"
              onClick={() => setStudioProject(defaultDrStudioProject)}
              className="rounded-md border border-white/15 px-3 py-2 text-xs uppercase tracking-[0.16em] text-[#d8d0c2]"
            >
              Reset scene
            </button>
          </div>

          <div className="mb-4 grid gap-3 md:grid-cols-2">
            <label className="text-sm text-zinc-300">
              Titre
              <input
                value={studioProject.title}
                  onChange={(event) => updateProject("title", event.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
              />
            </label>

            <label className="text-sm text-zinc-300">
              Sous-titre
              <input
                value={studioProject.subtitle}
                  onChange={(event) => updateProject("subtitle", event.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
              />
            </label>

            <label className="text-sm text-zinc-300">
              Badge
              <input
                value={studioProject.badge}
                  onChange={(event) => updateProject("badge", event.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
              />
            </label>

            <label className="text-sm text-zinc-300">
              CTA
              <input
                value={studioProject.cta}
                  onChange={(event) => updateProject("cta", event.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
              />
            </label>

            <label className="text-sm text-zinc-300">
              Couleur du fond
              <input
                type="color"
                value={studioProject.backgroundColor}
                  onChange={(event) => updateProject("backgroundColor", event.target.value)}
                className="mt-1 h-12 w-full rounded-md border border-zinc-700 bg-zinc-900 p-1"
              />
            </label>

            <label className="text-sm text-zinc-300">
              Couleur du texte
              <input
                type="color"
                value={studioProject.textColor}
                onChange={(event) => updateProject("textColor", event.target.value)}
                className="mt-1 h-12 w-full rounded-md border border-zinc-700 bg-zinc-900 p-1"
              />
            </label>

            <label className="text-sm text-zinc-300 md:col-span-2">
              Taille du titre
              <input
                type="range"
                min={40}
                max={120}
                value={studioProject.textSize}
                  onChange={(event) => updateProject("textSize", Number(event.target.value))}
                className="mt-2 w-full"
              />
              <span className="mt-1 block text-xs text-zinc-400">{studioProject.textSize}px</span>
            </label>

            <label className="text-sm text-zinc-300 md:col-span-2">
              Alignement
              <select
                value={studioProject.alignment}
                onChange={(event) =>
                  updateProject("alignment", event.target.value as DrStudioProject["alignment"])
                }
                className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
              >
                <option value="center">Centre</option>
                <option value="left">Gauche</option>
                <option value="right">Droite</option>
              </select>
            </label>

            <label className="text-sm text-zinc-300">
              Typographie
              <select value={studioProject.fontFamily} onChange={(event) => updateProject("fontFamily", event.target.value)} className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white">
                <option value="Cinzel">Cinzel / Editorial</option>
                <option value="Inter">Inter / Modern</option>
              </select>
            </label>

            <label className="text-sm text-zinc-300">
              Animation
              <select value={studioProject.motion} onChange={(event) => updateProject("motion", event.target.value as DrStudioProject["motion"])} className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white">
                <option value="rise">Rise</option>
                <option value="scale">Scale</option>
                <option value="fade">Fade</option>
              </select>
            </label>

            {([
              ["introStart", "Intro"],
              ["titleStart", "Titre"],
              ["subtitleStart", "Sous-titre"],
              ["ctaStart", "CTA"],
              ["outroStart", "Outro"],
            ] as const).map(([key, label]) => (
              <label key={key} className="text-sm text-zinc-300">
                {label} / frame
                <input type="number" min={0} max={DR_STUDIO_DURATION - 1} value={studioProject[key]} onChange={(event) => updateProject(key, Number(event.target.value))} className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-white" />
              </label>
            ))}
          </div>

          <Player
            ref={playerRef}
            component={DrStudioFinal}
            inputProps={studioProject}
            durationInFrames={DR_STUDIO_DURATION}
            fps={DR_STUDIO_FPS}
            compositionHeight={DR_STUDIO_HEIGHT}
            compositionWidth={DR_STUDIO_WIDTH}
            style={{
              width: "100%",
              aspectRatio: "9 / 16",
              borderRadius: 16,
              overflow: "hidden",
            }}
            controls
            autoPlay
            loop
            initiallyMuted
            acknowledgeRemotionLicense
          />

          <div className="mt-4">
            <SceneTimeline
              frame={currentFrame}
              duration={DR_STUDIO_DURATION}
              fps={DR_STUDIO_FPS}
              onSeek={seekTo}
              items={[
                { id: "intro", label: "Intro", start: studioProject.introStart, color: studioProject.accentColor },
                { id: "title", label: "Titre", start: studioProject.titleStart, color: "#f7f2e8" },
                { id: "subtitle", label: "Sous-titre", start: studioProject.subtitleStart, color: "#9e9588" },
                { id: "cta", label: "CTA", start: studioProject.ctaStart, color: studioProject.accentColor },
              ]}
            />
          </div>

          <div className="mt-4">
            <RenderControls compositionId="DrStudioFinal" text={text} setText={setText} inputProps={studioProject} />
          </div>
        </div>

        <RenderControls
          text={text}
          setText={setText}
          inputProps={inputProps}
        ></RenderControls>
        <Spacing></Spacing>
        <Spacing></Spacing>
        <Spacing></Spacing>
        <Spacing></Spacing>
        <Tips></Tips>
      </div>
    </div>
  );
};

export default Home;
