// Bande de présence du visage sous le lecteur : module pur (testé sans React).
import { DEFAULT_FACE_OPTIONS, type FaceTrackInput } from "./face.ts";
import { FACE_FPS } from "./face-detect-decode.ts";
import { srcToEdit } from "./timeline.ts";
import type { EditPlan } from "./types.ts";

/** Portion de la bande, en secondes du MONTAGE : visage trouvé (vert) ou perdu (gris). */
export type StripSegment = { start: number; end: number; found: boolean };

/**
 * Convertit les échantillons de la détection (chronologie SOURCE, un tous les 1/FACE_FPS s) en
 * portions de la bande, placées dans la chronologie du MONTAGE. Les passages coupés au montage
 * n'apparaissent pas (srcToEdit renvoie null pour eux).
 */
export const stripSegments = (plan: Pick<EditPlan, "timeline" | "durationInFrames" | "fps">, input: FaceTrackInput): StripSegment[] => {
  const step = 1 / FACE_FPS;
  const total = plan.durationInFrames / plan.fps;
  const out: StripSegment[] = [];
  for (const s of input.samples) {
    const e = srcToEdit(plan.timeline, s.t);
    if (e === null) continue; // passage coupé au montage
    // Même seuil que le suivi : une détection peu sûre est ignorée par le zoom, donc affichée « perdue ».
    const found = !("lost" in s) && s.confidence >= DEFAULT_FACE_OPTIONS.minConfidence;
    const end = Math.min(total, e + step);
    const last = out.at(-1);
    // Fusion seulement si contigu dans le MONTAGE : après une coupe, deux échantillons proches à
    // l'écran peuvent être éloignés dans la source, mais la bande décrit ce qu'on voit.
    if (last && last.found === found && Math.abs(e - last.end) < step / 2) last.end = Math.max(last.end, end);
    else out.push({ start: e, end, found });
  }
  return out;
};
