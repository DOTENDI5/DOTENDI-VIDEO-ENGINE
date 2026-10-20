import { Composition } from "remotion";
import { AutoEdit } from "./AutoEdit/AutoEdit";
import { demoAutoEditProps } from "./AutoEdit/demo";
import { BibliothequeTest, defaultBibliothequeProps } from "./Bibliotheque/BibliothequeTest";
import { MotionPreset } from "./MotionPreset/MotionPreset";
import { StingProduit } from "./MotionSting/StingProduit";
import { ShowreelBoucle } from "./MotionShowreel/ShowreelBoucle";
import { SR_FPS, SR_FRAMES, SR_H, SR_SUBFRAMES, SR_W } from "../motion/presets/showreel-boucle";
import { STING_DEFAULT_TEXTS, STING_FPS, STING_FRAMES, STING_SIZE } from "../motion/presets/sting-produit";
import { planRecette, recetteDefaults } from "../motion/presets/recette-etapes";
import { BarChart } from "./BarChart/BarChart";
import { CEOIntroduction } from "./CEOIntroduction";
import { DrStudioEditor } from "./DrStudioEditor";
import { DrStudioFinal } from "./DrStudioFinal";
import { Main } from "./MyComp/Main";
import { NextLogo } from "./MyComp/NextLogo";
import { RealEstateEdit } from "./RealEstateEdit/RealEstateEdit";
import { DrStudioIntro } from "../compositions/DrStudioIntro";
import { SubtitlePlayer } from "../compositions/SubtitlePlayer";
import { defaultDrStudioProject, DR_STUDIO_DURATION, DR_STUDIO_FPS, DR_STUDIO_HEIGHT, DR_STUDIO_WIDTH } from "../../types/dr-studio";
import {
  COMP_NAME,
  defaultMyCompProps,
  DURATION_IN_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../../types/constants";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Éditeur automatique : durée et dimensions viennent du plan de montage reçu en props. */}
      <Composition
        id="AutoEdit"
        component={AutoEdit}
        defaultProps={demoAutoEditProps()}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.plan.durationInFrames,
          fps: props.plan.fps,
          width: props.plan.width,
          height: props.plan.height,
        })}
      />
      {/* DR STUDIO Motion Library : preset validé → plan d'animation (src/motion), dessiné par ScenesLayer. */}
      <Composition
        id="MotionPreset"
        component={MotionPreset}
        defaultProps={{ plan: planRecette(recetteDefaults()) }}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.plan.durationInFrames,
          fps: props.plan.fps,
          width: props.plan.width,
          height: props.plan.height,
        })}
      />
      {/* Prototype Motion Library « Sting produit » (référence 3 adaptée en 2D) : composition isolée, non généralisée. */}
      <Composition id="StingProduit" component={StingProduit} durationInFrames={STING_FRAMES} fps={STING_FPS} width={STING_SIZE} height={STING_SIZE} defaultProps={{ texts: STING_DEFAULT_TEXTS }} />
      {/* Prototype « Showreel en boucle » (référence 1) : 30 i/s pour l'aperçu ; version en sous-images (90 i/s) pour le flou de mouvement par tmix à l'export. */}
      <Composition id="ShowreelBoucle" component={ShowreelBoucle} durationInFrames={SR_FRAMES} fps={SR_FPS} width={SR_W} height={SR_H} defaultProps={{}} />
      <Composition id="ShowreelBoucleSousImages" component={ShowreelBoucle} durationInFrames={SR_FRAMES * SR_SUBFRAMES} fps={SR_FPS * SR_SUBFRAMES} width={SR_W} height={SR_H} defaultProps={{}} />
      {/* Test de la bibliothèque : animation Lottie + comparatif de polices. */}
      <Composition id="BibliothequeTest" component={BibliothequeTest} durationInFrames={90} fps={30} width={1080} height={1920} defaultProps={defaultBibliothequeProps} />
      <Composition
        id="DrStudioFinal"
        component={DrStudioFinal}
        durationInFrames={DR_STUDIO_DURATION}
        fps={DR_STUDIO_FPS}
        width={DR_STUDIO_WIDTH}
        height={DR_STUDIO_HEIGHT}
        defaultProps={defaultDrStudioProject}
      />
      <Composition
        id="CEOIntroduction"
        component={CEOIntroduction}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="RealEstateEdit"
        component={RealEstateEdit}
        durationInFrames={828}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id={COMP_NAME}
        component={Main}
        durationInFrames={DURATION_IN_FRAMES}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        defaultProps={defaultMyCompProps}
      />
      <Composition
        id="NextLogo"
        component={NextLogo}
        durationInFrames={300}
        fps={30}
        width={140}
        height={140}
        defaultProps={{ outProgress: 0 }}
      />
      <Composition
        id="BarChart"
        component={BarChart}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="DrStudioIntro"
        component={DrStudioIntro}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SubtitlePlayer"
        component={SubtitlePlayer}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DrStudioEditor"
        component={DrStudioEditor}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
