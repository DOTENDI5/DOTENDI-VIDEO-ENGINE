// Relevé des entrées/sorties réelles du modèle de détection du visage (YuNet).
// Lancement : node --no-warnings scripts/inspect-face-model.ts [chemin du modèle] [largeur] [hauteur]
// Sert à écrire le décodeur d'après le modèle réel, pas d'après la mémoire.
import path from "node:path";
import ort from "onnxruntime-node";

const model = process.argv[2] ?? process.env.DOTENDI_FACE_MODEL ?? path.join(import.meta.dirname, "..", "models", "face_detection_yunet_2023mar.onnx");
const session = await ort.InferenceSession.create(model);
console.log(`modèle : ${model}`);
for (const [kind, names, meta] of [
  ["entrée", session.inputNames, session.inputMetadata],
  ["sortie", session.outputNames, session.outputMetadata],
] as const) {
  for (const [i, name] of names.entries()) {
    const m = meta[i] as { type?: string; shape?: readonly (number | string)[] } | undefined;
    console.log(`${kind} ${name} : type ${m?.type ?? "?"}, forme [${m?.shape?.join(", ") ?? "?"}]`);
  }
}

// Une image noire à la taille demandée (ou 640×640) : formes réelles des sorties.
const w = Number(process.argv[3] ?? 640);
const h = Number(process.argv[4] ?? 640);
const input = new ort.Tensor("float32", new Float32Array(3 * w * h), [1, 3, h, w]);
const out = await session.run({ [session.inputNames[0]]: input });
console.log(`exécution sur ${w}×${h} :`);
for (const name of session.outputNames) {
  const t = out[name];
  let max = -Infinity;
  for (const v of t.data as Float32Array) max = Math.max(max, v);
  console.log(`  ${name} : [${t.dims.join(", ")}] max ${max.toFixed(4)}`);
}
