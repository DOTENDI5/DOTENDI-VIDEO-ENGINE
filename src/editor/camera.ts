// Cadrage complet d'une image du montage (fonction pure) : utilisé par la composition Remotion
// ET par les tests, pour vérifier exactement ce que le rendu affiche, image par image.
import { shakeOffset } from "./effects.ts";
import { coverMapping, coverPositionForFace, faceAt } from "./face.ts";
import { clamp } from "./math.ts";
import { editToSrc } from "./timeline.ts";
import type { EditPlan } from "./types.ts";
import { cameraAt, computeFraming, cutTransitionAt } from "./zoom.ts";

export type FrameTransform = {
  /** transform-origin en haut à gauche : écran = scale × point + (tx, ty), en fractions du cadre. */
  scale: number;
  tx: number;
  ty: number;
  blurPx: number;
  /** Position du recadrage « cover » de la vidéo dans le calque (0..1). */
  objectX: number;
  objectY: number;
  /** Position du visage utilisée (calque, 0..1) et si elle est connue. */
  face: { x: number; y: number; h: number; known: boolean };
};

export const frameTransformAt = (plan: EditPlan, frame: number, outW: number, outH: number): FrameTransform => {
  const t = frame / plan.fps;
  const segs = plan.timeline.segments;
  const segIndex = Math.max(0, segs.findIndex((s) => frame >= s.editStartFrame && frame < s.editEndFrame));
  const cam = cameraAt(t, plan.zooms, plan.baseScales[segIndex] ?? 1, plan.zoom);
  const tr = cutTransitionAt(t, plan.cutTransitions, plan.zoom.intensity);

  // Secousses : en fraction du cadre ; bornées par le cadrage comme tout le reste.
  let shx = 0;
  let shy = 0;
  let blur = tr.blurPx * (outW / 1080);
  for (const e of plan.effects) {
    if (t < e.start || t >= e.start + e.duration) continue;
    if (e.kind === "shake" || e.kind === "impact") {
      const o = shakeOffset(t, e, 18);
      shx += o.x / 1080;
      shy += o.y / 1920;
    } else if (e.kind === "flou") {
      blur = Math.max(blur, 18 * e.intensity * Math.sin(Math.PI * clamp((t - e.start) / e.duration)) * (outW / 1080));
    }
  }

  // Visage : position lissée à l'instant SOURCE correspondant (les coupes sautent dans la source,
  // le saut du visage tombe donc exactement sur la coupe, où l'image change de toute façon).
  const info = plan.source.info;
  const rotated = Math.abs(info.rotation) % 180 === 90;
  const srcAspect = info.width && info.height ? (rotated ? info.height / info.width : info.width / info.height) : outW / outH;
  const outAspect = outW / outH;
  const srcT = editToSrc(plan.timeline, t) ?? 0;
  const fSrc = faceAt(plan.face, srcT, { x: plan.zoom.anchorX, y: plan.zoom.anchorY, h: 0.22 });
  const cover = plan.face ? coverPositionForFace(srcAspect, outAspect, fSrc.x, fSrc.y) : { px: plan.zoom.anchorX, py: plan.zoom.anchorY };
  const fl = coverMapping(srcAspect, outAspect, cover.px, cover.py).toLayer(fSrc.x, fSrc.y, fSrc.h);

  // Marge minimale pour que la secousse ne découvre pas de bord (revient à 1 quand elle s'éteint).
  const shakeScale = 1 + 2 * Math.max(Math.abs(shx), Math.abs(shy));
  const requested = Math.max(cam.scale * tr.scaleMul, shakeScale);
  const f = computeFraming({
    scale: requested,
    maxScale: Math.max(plan.zoom.maxScale, requested),
    panX: cam.panX + shx,
    panY: cam.panY + shy,
    shiftX: tr.shiftX,
    face: { x: clamp(fl.x), y: clamp(fl.y), h: fl.h, known: Boolean(plan.face) && fSrc.known },
    target: { x: 0.5, y: plan.zoom.targetY },
    // Sans visage connu, on zoome sur le point d'ancrage sans le déplacer.
    recenter: plan.face ? plan.zoom.recenter : 0,
  });
  return { scale: f.scale, tx: f.tx, ty: f.ty, blurPx: blur, objectX: cover.px, objectY: cover.py, face: { x: fl.x, y: fl.y, h: fl.h, known: Boolean(plan.face) && fSrc.known } };
};
