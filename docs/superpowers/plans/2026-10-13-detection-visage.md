# Détection automatique du visage — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un bouton « Détecter le visage » qui analyse la vidéo en local (YuNet + ONNX) et fait suivre le visage aux zooms, dans l'aperçu comme à l'export, en mode Automatique.

**Architecture:** FFmpeg envoie des images réduites à 5 i/s dans un tube ; `onnxruntime-node` exécute YuNet ; un module pur décode les sorties et produit un `FaceTrackInput` écrit dans `face.json`. `buildEditPlan` reçoit ce `faceInput` (aperçu et export) seulement si `zoom.faceMode === "auto"`.

**Tech Stack:** Next.js 16 (lire `node_modules/next/dist/docs/` avant de toucher aux routes), React 19, Remotion 4.0.526, Node 24 (`node --test`, TypeScript exécuté directement), FFmpeg 9, `onnxruntime-node`.

**Spec:** `docs/superpowers/specs/2026-10-13-detection-visage-design.md`

## Global Constraints

- Aucune image ni vidéo ne quitte le PC ; seul le modèle est téléchargé, une fois, avec accord explicite.
- Modèle : `models/face_detection_yunet_2023mar.onnx`, chemin modifiable par `DOTENDI_FACE_MODEL`.
- Échantillonnage : 5 images/s ; largeur d'analyse 320 px ; seuil de score 0,5.
- `faceMode` vaut `"manuel"` par défaut et pour tout projet sans ce champ.
- Mode auto : jamais de repli silencieux sur les repères manuels ; mode manuel : `faceInput` ignoré.
- Coordonnées normalisées 0..1 dans l'image **affichée** (rotation appliquée), comme les repères cliqués.
- Textes de l'interface et messages d'erreur en français, copiés tels quels depuis la spec.
- Processus externes : `runProcess` / `spawn` sans shell (`src/server/proc.ts`).
- Écritures JSON atomiques : `writeJson` (`src/server/projects.ts`).
- `src/editor/` reste pur : aucun import de `node:*`, d'ONNX ou de React.
- Fichiers de test : `tests/editor/*.test.ts` (déjà inclus par `npm test`).

## Review Focus

1. **Vidéo de téléphone tournée** (`rotation: 90`) : le visage détecté doit tomber au même endroit que dans le lecteur. → Task 2 (test `fitInput` avec dimensions inversées) et Task 4 (dimensions lues après rotation).
2. **Intro sans visage** (les 3 premières secondes sont un plan d'ensemble) : les zooms de l'intro visent le point d'ancrage, puis rejoignent le visage en douceur. → Task 3 (test plan avec `lost` au début).
3. **Annuler en cours d'analyse** : l'ancien `face.json` et `faceRun` restent intacts. → Task 6 (étape e2e d'annulation).
4. **Ancien projet ou profil enregistré avant la v1.3** : s'ouvre en mode Manuel et appliquer un profil ne change pas le mode. → Task 3 (tests `sanitizeSettings`, `applyPreset`, enregistrement de profil).
5. **Mode auto choisi mais analyse jamais lancée** : un avertissement explicite, pas un zoom qui vise un repère manuel oublié. → Task 3 (test d'avertissement).

---

### Task 1: Dépendance, modèle et relevé des entrées/sorties

**Files:**
- Modify: `package.json` (dépendance `onnxruntime-node`)
- Create: `models/face_detection_yunet_2023mar.onnx` (ignoré par git, déjà dans `.gitignore`)
- Create: `scripts/inspect-face-model.ts`
- Modify: `src/server/tools.ts`

**Interfaces:**
- Produces: `toolPaths().faceModel: string` ; `ToolsReport.faceModel: ToolStatus` ; le **relevé** (noms, formes, types des entrées/sorties) collé en commentaire d'en-tête de `src/editor/face-detect-decode.ts` à la Task 2.

- [ ] **Step 1:** `npm install onnxruntime-node` ; vérifier `node -e "require('onnxruntime-node')"` sans erreur.
- [ ] **Step 2:** Demander à l'utilisateur l'autorisation de télécharger le modèle (nom, source : dépôt `opencv/opencv_zoo`, dossier `models/face_detection_yunet/`, taille ≈ 230 Ko, licence MIT). Après accord, le placer dans `models/`. Vérifier la taille obtenue.
- [ ] **Step 3:** `scripts/inspect-face-model.ts` : charge le modèle avec `InferenceSession.create`, affiche `inputNames`, `outputNames` et les métadonnées de forme ; exécute une image noire à la taille d'entrée et affiche la forme de chaque sortie.
  Run: `node --no-warnings scripts/inspect-face-model.ts`
  Expected : un tableau des tenseurs. Noter si l'entrée a une taille **fixe** (ex. 640×640) ou **dynamique**.
- [ ] **Step 4:** `tools.ts` : `toolPaths().faceModel = process.env.DOTENDI_FACE_MODEL ?? path.join(ROOT, "models", "face_detection_yunet_2023mar.onnx")` ; `checkTools` ajoute `faceModel` (même forme que `whisperModel`, message d'absence : « Modèle de détection introuvable : models\face_detection_yunet_2023mar.onnx »).
- [ ] **Step 5:** `npm run typecheck` → aucune erreur. Commit `Add onnxruntime-node, face model check and model inspection script`.

### Task 2: Module pur de décodage YuNet

**Files:**
- Create: `src/editor/face-detect-decode.ts`
- Test: `tests/editor/face-detect.test.ts`

**Interfaces:**
- Consumes: le relevé de la Task 1 ; `FaceSample`, `FaceLost` de `src/editor/face.ts`.
- Produces :
  - `type Box = { x: number; y: number; w: number; h: number; score: number }` (pixels de l'image d'entrée du modèle)
  - `type InputFit = { frameW: number; frameH: number; inputW: number; inputH: number }`
  - `fitInput(displayW: number, displayH: number, model: { fixedW: number | null; fixedH: number | null }): InputFit` — image d'analyse (paire) et taille d'entrée (complétée en bas/à droite).
  - `decodeYunet(outputs: Record<string, { data: Float32Array; dims: readonly number[] }>, fit: InputFit, minScore: number): Box[]`
  - `nms(boxes: Box[], iou: number): Box[]`
  - `pickMainFace(boxes: Box[]): Box | null`
  - `toSample(box: Box | null, t: number, fit: InputFit): FaceSample | FaceLost`
  - `FACE_DETECTOR_ID = "yunet-2023mar@5fps-320px"`, `FACE_FPS = 5`, `FACE_MIN_SCORE = 0.5`, `FACE_NMS_IOU = 0.3`

- [ ] **Step 1: Write the failing tests** (`describe("détection du visage")`) :
  - `fitInput(1920, 1080, {fixedW: null, fixedH: null})` → `frameW 320, frameH 180, inputW 320, inputH 192`.
  - `fitInput(1080, 1920, {fixedW: null, fixedH: null})` → `frameW 320, frameH 568, inputW 320, inputH 576` (vertical, rotation déjà appliquée par l'appelant).
  - Si le modèle est fixe (Task 1) : `fitInput(1080, 1920, {fixedW: 640, fixedH: 640})` → l'image tient dans 640×640, en gardant le rapport largeur/hauteur à ±1 px près, avec des dimensions paires, `inputW 640, inputH 640`.
  - `decodeYunet` sur des sorties construites à la main pour une entrée 64×64 : une seule cellule de stride 8 avec `cls = obj = 0.81` et `bbox = [0, 0, ln 4, ln 4]` en ligne 2, colonne 3 → une boîte `{x: 8, y: 0, w: 32, h: 32, score: 0.81}` (score = √(cls·obj), centre = (col + dx)·s, (ligne + dy)·s, taille = exp(dw)·s). Ajuster à la convention exacte relevée à la Task 1.
  - Une cellule à `score 0.4` → aucune boîte.
  - `nms` : deux boîtes à IoU 0,8 → seule la meilleure reste ; deux boîtes disjointes → les deux restent.
  - `pickMainFace` : `{score 0.9, 20×20}` contre `{score 0.7, 60×60}` → la deuxième (score × aire).
  - `toSample` : boîte `{x 80, y 40, w 64, h 72}` sur `frameW 320, frameH 180`, en entrée complétée → `x = (80+32)/320`, `y = (40+36)/180`, `h = 72/180` (normalisé par l'image **avant** complétion), `confidence` = score.
  - `toSample(null, 1.2, fit)` → `{ t: 1.2, lost: true }`.
- [ ] **Step 2:** `npm test` → FAIL (module absent).
- [ ] **Step 3:** Implémenter les fonctions ci-dessus. Décodage : pour chaque stride 8/16/32, cellules `ligne·cols + col` avec `cols = inputW / s`. Coller le relevé de la Task 1 en en-tête du fichier.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `Add pure YuNet output decoder for face detection`.

### Task 3: Réglage `faceMode` et choix de la source dans le plan

**Files:**
- Modify: `src/editor/types.ts` (`ZoomSettings.faceMode: "auto" | "manuel"`)
- Modify: `src/editor/presets.ts` (défaut `faceMode: "manuel"` ; `applyPreset` conserve `base.zoom.faceMode`)
- Modify: `src/editor/validate.ts` (`z.faceMode = oneOf(z.faceMode, ["auto", "manuel"] as const, "manuel")`)
- Modify: `src/editor/plan.ts:60-76`
- Modify: `src/app/api/editor/presets/route.ts:27-30` (retirer `zoom.faceMode` du patch)
- Test: `tests/editor/face-detect.test.ts`

**Interfaces:**
- Consumes: `FaceTrackInput` (`face.ts`).
- Produces: `ZoomSettings.faceMode` ; `buildEditPlan` respecte la règle ci-dessous ; `stripProjectOnlySettings(settings): SettingsPatch` exporté de `presets.ts` et utilisé par la route (le test ne touche pas Next).

- [ ] **Step 1: Write the failing tests :**
  - `sanitizeSettings` d'un objet sans `zoom.faceMode` → `"manuel"` ; avec `"n'importe quoi"` → `"manuel"`.
  - `applyPreset(base avec faceMode "auto", preset dont le patch contient zoom.faceMode "manuel")` → `faceMode` reste `"auto"`.
  - `stripProjectOnlySettings(settings).zoom` n'a pas de clé `faceMode`.
  - Plan, mode `"manuel"` avec 1 repère et un `faceInput` auto différent → `plan.face.source === "manuel"`.
  - Plan, mode `"auto"` avec `faceInput` (visage en x 0,7) et des repères manuels (x 0,2) → `plan.face.source === "auto"` et `faceAt(plan.face, 1).x` ≈ 0,7.
  - Plan, mode `"auto"`, zooms + suivi activés, `faceInput` null, repères manuels présents → `plan.face === null` et `plan.warnings` contient exactement « Détection du visage non lancée : les zooms visent le point d'ancrage. Lancez *Détecter le visage* dans l'onglet Zooms. »
  - Plan, mode `"auto"`, `faceInput` avec seulement des `lost` → `plan.face === null` et l'avertissement « Aucun visage trouvé par la détection : les zooms visent le point d'ancrage. »
  - Plan, mode `"auto"`, `lost` de 0 à 3 s puis visage à x 0,7 → `faceAt(face, 0.5).known === false` et `faceAt(face, 5).x` ≈ 0,7.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter. Dans `plan.ts` : `faceSource = s.zoom.faceMode === "auto" ? faceInput : (repères manuels comme aujourd'hui)` ; l'ancien avertissement « Marquez le visage » ne s'affiche qu'en mode manuel ; les deux nouveaux ne s'affichent qu'en mode auto, avec zooms et suivi activés.
- [ ] **Step 4:** `npm test` et `npm run typecheck` → PASS.
- [ ] **Step 5:** Commit `Add face mode setting and pick face source in the edit plan`.

### Task 4: Analyse côté serveur et job « visage »

**Files:**
- Create: `src/server/face-detect.ts`
- Modify: `src/server/projects.ts` (`projectPaths().face`, `readFace`, `writeFace`, `ProjectFile.faceRun?`)
- Modify: `src/server/jobs.ts:5` (`JobKind` + `"visage"`)
- Modify: `src/server/pipeline.ts` (`runFaceDetection`, `faceSpeed`, `planForProject`)
- Create: `src/app/api/editor/projects/[id]/face/route.ts`
- Modify: `src/app/api/editor/projects/[id]/route.ts` (GET renvoie `face` et `faceSecondsPerSecond`)

**Interfaces:**
- Consumes : Task 1 (`toolPaths().faceModel`, `checkTools().faceModel`), Task 2 (toutes les fonctions et constantes), Task 3 (`faceMode`).
- Produces :
  - `detectFaces(opts: { input: string; info: MediaInfo; modelPath: string; signal: AbortSignal; onProgress: (p: number) => void; onLog: (m: string) => Promise<void> }): Promise<FaceTrackInput | null>` (null = annulé)
  - `ProjectFile.faceRun?: { at: string; detector: string; frames: number; found: number } | null`
  - `readFace(id): Promise<FaceTrackInput | null>`, `writeFace(id, f): Promise<void>`
  - `runFaceDetection(id, ctx): Promise<{ frames: number; found: number } | null>`
  - `faceSpeed(): Promise<number>` (défaut 0,5 ; fichier `workspace/visage-vitesse.json`)
  - `POST /api/editor/projects/[id]/face` → `Job` (202)
  - GET projet : `face: FaceTrackInput | null` (seulement si `faceRun`), `faceSecondsPerSecond: number`

- [ ] **Step 1:** `detectFaces` : dimensions affichées = `info.width/height` inversées si `|rotation| % 180 === 90` ; `fitInput` ; FFmpeg `["-v","error","-i",input,"-vf",`fps=5,scale=${frameW}:${frameH}`,"-f","rawvideo","-pix_fmt","bgr24","pipe:1"]` via `spawn` sans shell (sortie binaire : ne pas utiliser `runProcess`, qui décode en UTF-8) ; découpe du flux en images de `frameW·frameH·3` octets ; complétion à `inputW×inputH` en NCHW float32 0..255 ; `session.run` **séquentiel** (une image à la fois, pause du flux FFmpeg pendant l'inférence) ; `t = i / FACE_FPS`. `import("onnxruntime-node")` **dynamique** dans la fonction, avec un échec traduit en `UserError` (message d'origine conservé, et journalisé). Annulation : tuer FFmpeg et renvoyer null. Zéro image lue → `UserError("Pas de piste vidéo : rien à analyser.")`.
- [ ] **Step 2:** `projects.ts`, `jobs.ts`, la route POST (calquée sur `silences/route.ts`, `startJob(id, "visage", true, …)` : tâche lourde, pour ne pas tourner en même temps que Whisper sur 4 cœurs), et le GET.
- [ ] **Step 3:** `runFaceDetection` : vérifier `checkTools().faceModel.ok`, sinon `UserError` avec son message ; progression « Détection du visage… » ; à la fin `writeFace` puis `faceRun` ; journal `« N visage(s) trouvé(s) sur M image(s) »` ; enregistrer la vitesse (moyenne glissante comme `saveWhisperSpeed`). Rien n'est écrit si le job est annulé.
- [ ] **Step 4:** `planForProject` passe `faceInput: proj.faceRun ? await readFace(proj.id) : null`.
- [ ] **Step 5:** Vérification manuelle rapide : `npm run editor`, ouvrir le projet existant, `POST /api/editor/projects/<id>/face` depuis la console du navigateur, puis suivre le job → statut `termine`, et `face.json` présent dans `workspace\projects\<id>\`. `npm run typecheck` et `npm run lint` → OK.
- [ ] **Step 6:** Commit `Run local face detection as a cancellable job`.

### Task 5: Interface

**Files:**
- Modify: `src/components/editor/api.ts` (`ProjectState.face`, `faceSecondsPerSecond`, `api.detectFace(id)`)
- Modify: `src/components/editor/Workspace.tsx` (`JOB_LABEL.visage = "Détection du visage"`, `faceInput` passé à `buildEditPlan`, props du panneau)
- Modify: `src/components/editor/Panels.tsx:418-449` (`MotionPanel`)
- Create: `src/components/editor/FaceStrip.tsx`

**Interfaces:**
- Consumes : GET projet (Task 4), `faceMode` (Task 3), `FACE_FPS` (Task 2).
- Produces : `FaceStrip: React.FC<{ plan: EditPlan; input: FaceTrackInput }>`.

- [ ] **Step 1:** `Workspace.tsx` : `faceInput: state.project.faceRun ? state.face : null` dans `buildEditPlan`. Le mode marquage reste réservé au mode Manuel.
- [ ] **Step 2:** `MotionPanel` : sélecteur Automatique / Manuel (`setZ({ faceMode })`) sous la case « Cadrer les zooms sur le visage ».
  - Mode Automatique : bouton « Détecter le visage » (« Relancer la détection » si `faceRun`), désactivé pendant le job ; estimation « environ N s » = durée × `faceSecondsPerSecond` ; résumé « Visage trouvé sur P % des images (found/frames) » ou « Aucun visage trouvé : les zooms visent le point d'ancrage » ; repères manuels et bouton de marquage masqués.
  - Mode Manuel : contenu actuel inchangé.
- [ ] **Step 3:** `FaceStrip` : bande de 6 px sous la barre de temps, en temps du **montage** (via `srcToEdit` de la timeline du plan) : vert = échantillon trouvé, gris = perdu. Affichée seulement en mode auto avec `faceRun`.
- [ ] **Step 4:** Vérification dans le navigateur (`npm run editor`) : changer de mode ; lancer la détection et voir la progression ; constater dans l'aperçu que le zoom suit le visage ; revenir en Manuel et retrouver les repères intacts. `npm run typecheck`, `npm run lint` → OK.
- [ ] **Step 5:** Commit `Add automatic face mode, detection button and face strip to the editor`.

### Task 6: Bout en bout et documentation

**Files:**
- Modify: `tests/e2e/pipeline.e2e.ts`
- Modify: `EDITEUR.md`

- [ ] **Step 1:** Dans l'e2e, après les silences :
  - Lancer `startJob(id, "visage", true, …)` puis l'annuler dès que `progress > 0` → statut `annule`, `readFace(id) === null`, `faceRun` absent.
  - Le relancer jusqu'au bout → `termine`, `found / frames > 0.5`, tous les `x, y, h` dans [0, 1].
  - Puis `faceMode = "auto"` et `planForProject(proj).face.source === "auto"`.
- [ ] **Step 2:** `npm run test:e2e -- --sans-transcription` → PASS ; noter dans le journal la durée de la détection (objectif : < 30 s par minute de vidéo).
- [ ] **Step 3:** `EDITEUR.md` : section « Détection automatique du visage (version 1.3) » (mode, bouton, bande verte/grise, durée mesurée) ; remplacer « Il n'y a pas de détection automatique de visage » ; ajouter `models\` et `DOTENDI_FACE_MODEL` dans « Outils utilisés » ; mettre à jour le nombre de tests de `npm test`.
- [ ] **Step 4:** `npm test`, `npm run typecheck`, `npm run lint` → PASS. Commit `Cover face detection end to end and document v1.3`.
