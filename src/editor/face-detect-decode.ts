// Décodage des sorties du détecteur de visage YuNet (OpenCV Model Zoo, version 2023mar).
// Module pur (ni Node, ni ONNX) : reçoit des tableaux de nombres, renvoie des positions.
//
// Relevé du modèle réel (scripts/inspect-face-model.ts, onnxruntime-node 1.30.0) :
//   entrée  input   float32 [1, 3, 640, 640]  (taille FIXE, BGR 0..255)
//   sorties cls_s / obj_s [1, N, 1], bbox_s [1, N, 4], kps_s [1, N, 10]
//           pour s = 8, 16, 32 ; N = (640 / s)² = 6400, 1600, 400 ; cellule = ligne · colonnes + colonne.
import type { FaceLost, FaceSample } from "./face.ts";
import { clamp } from "./math.ts";

export const FACE_DETECTOR_ID = "yunet-2023mar@5fps-640px";
export const FACE_FPS = 5;
export const FACE_MIN_SCORE = 0.5;
export const FACE_NMS_IOU = 0.3;
const STRIDES = [8, 16, 32] as const;

/** Boîte en pixels de l'image d'entrée du modèle. */
export type Box = { x: number; y: number; w: number; h: number; score: number };

/** Image analysée (frameW × frameH, paire) et entrée du modèle (complétée en bas et à droite). */
export type InputFit = { frameW: number; frameH: number; inputW: number; inputH: number };

const even = (v: number) => Math.max(2, Math.round(v / 2) * 2);
const up32 = (v: number) => Math.ceil(v / 32) * 32;

/**
 * Taille d'analyse d'une image affichée displayW × displayH (rotation déjà appliquée).
 * Modèle à taille fixe : l'image tient dans le cadre en gardant ses proportions.
 * Modèle dynamique : 320 px de large, entrée complétée au multiple de 32.
 */
export const fitInput = (displayW: number, displayH: number, model: { fixedW: number | null; fixedH: number | null }): InputFit => {
  if (model.fixedW && model.fixedH) {
    const k = Math.min(model.fixedW / displayW, model.fixedH / displayH);
    return { frameW: Math.min(model.fixedW, even(displayW * k)), frameH: Math.min(model.fixedH, even(displayH * k)), inputW: model.fixedW, inputH: model.fixedH };
  }
  const frameW = 320;
  const frameH = even((displayH * frameW) / displayW);
  return { frameW, frameH, inputW: up32(frameW), inputH: up32(frameH) };
};

type Outputs = Record<string, { data: Float32Array; dims: readonly number[] }>;

/** Boîtes au-dessus du seuil, sur les trois grilles (même formule que cv::FaceDetectorYN). */
export const decodeYunet = (outputs: Outputs, fit: InputFit, minScore: number): Box[] => {
  const boxes: Box[] = [];
  for (const s of STRIDES) {
    const cls = outputs[`cls_${s}`]?.data;
    const obj = outputs[`obj_${s}`]?.data;
    const bbox = outputs[`bbox_${s}`]?.data;
    if (!cls || !obj || !bbox) throw new Error(`Sortie du détecteur absente pour le pas ${s}.`);
    const cols = fit.inputW / s;
    for (let i = 0; i < cls.length; i++) {
      const score = Math.sqrt(clamp(cls[i]) * clamp(obj[i]));
      if (score < minScore) continue;
      const row = Math.floor(i / cols);
      const col = i % cols;
      const w = Math.exp(bbox[i * 4 + 2]) * s;
      const h = Math.exp(bbox[i * 4 + 3]) * s;
      boxes.push({ x: (col + bbox[i * 4]) * s - w / 2, y: (row + bbox[i * 4 + 1]) * s - h / 2, w, h, score });
    }
  }
  return boxes;
};

const iou = (a: Box, b: Box) => {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  return inter / (a.w * a.h + b.w * b.h - inter || 1);
};

/** Suppression des doublons : on garde la meilleure boîte de chaque groupe qui se recouvre. */
export const nms = (boxes: Box[], threshold: number): Box[] => {
  const kept: Box[] = [];
  for (const b of [...boxes].sort((a, c) => c.score - a.score)) {
    if (kept.every((k) => iou(k, b) <= threshold)) kept.push(b);
  }
  return kept;
};

/** Une seule personne à l'image : le visage le plus sûr ET le plus grand (score × aire). */
export const pickMainFace = (boxes: Box[]): Box | null =>
  boxes.reduce<Box | null>((best, b) => (!best || b.score * b.w * b.h > best.score * best.w * best.h ? b : best), null);

/** Échantillon normalisé par l'image analysée (la complétion n'en fait pas partie). */
export const toSample = (box: Box | null, t: number, fit: InputFit): FaceSample | FaceLost =>
  box
    ? { t, x: clamp((box.x + box.w / 2) / fit.frameW), y: clamp((box.y + box.h / 2) / fit.frameH), h: clamp(box.h / fit.frameH, 0.02, 1), confidence: box.score }
    : { t, lost: true };
