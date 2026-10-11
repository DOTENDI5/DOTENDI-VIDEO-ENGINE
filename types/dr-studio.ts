import { z } from "zod";

export const DR_STUDIO_DURATION = 300;
export const DR_STUDIO_FPS = 30;
export const DR_STUDIO_WIDTH = 1080;
export const DR_STUDIO_HEIGHT = 1920;

export const DrStudioProps = z.object({
  title: z.string(),
  subtitle: z.string(),
  badge: z.string(),
  cta: z.string(),
  backgroundColor: z.string(),
  accentColor: z.string(),
  textColor: z.string(),
  textSize: z.number(),
  alignment: z.enum(["left", "center", "right"]),
  fontFamily: z.string(),
  motion: z.enum(["rise", "scale", "fade"]),
  introStart: z.number(),
  titleStart: z.number(),
  subtitleStart: z.number(),
  ctaStart: z.number(),
  outroStart: z.number(),
});

export type DrStudioProject = z.infer<typeof DrStudioProps>;

export const defaultDrStudioProject: DrStudioProject = {
  title: "DR STUDIO",
  subtitle: "Creative motion studio",
  badge: "NEW DROP",
  cta: "WATCH NOW",
  backgroundColor: "#070b1f",
  accentColor: "#f2c34d",
  textColor: "#f4f0e4",
  textSize: 74,
  alignment: "center",
  fontFamily: "Cinzel",
  motion: "rise",
  introStart: 0,
  titleStart: 30,
  subtitleStart: 50,
  ctaStart: 195,
  outroStart: 270,
};
