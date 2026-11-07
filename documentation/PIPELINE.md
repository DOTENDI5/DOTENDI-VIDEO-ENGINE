# PIPELINE : de la vidéo brute au rendu final

Deux pipelines sont distingués. Le pipeline **fonctionnel** est celui qui existe dans le code et dont l'E2E du 25/10 a prouvé l'exécution. Le pipeline **cible** est celui du cahier des charges (multi-fichiers, multi-prises, orchestration) et n'est pas réalisé.

## Principe central
Un seul objet `EditPlan` (construit par `buildEditPlan` dans `src/editor/plan.ts`, appelé via `planForProject` dans `src/server/pipeline.ts`) décrit tout le montage. L'aperçu, les images fixes et l'export le lisent : il n'existe pas de logique de montage divergente entre prévisualisation et rendu. Les durées sont en secondes ; `src` = chronologie d'origine, `edit` = chronologie après coupes.

## Pipeline fonctionnel (15 étapes demandées, état réel)
| # | Étape demandée | Réalisation dans le code | Preuve |
|---|---|---|---|
| 1 | Réception de la vidéo | Création de projet, copie de la source dans `workspace/projects/<id>/` (`src/server/projects.ts`, routes `/api/editor/projects`) | A |
| 2 | Préparation | `analyzeSource` (ffprobe), `prepareGrading` (LUT), `prepareDenoise` (afftdn), copies de travail | A (débruitage : C) |
| 3 | Analyse | Détection visage `runFaceDetection` (YuNet, 5 i/s via FFmpeg) ; analyse audio | A |
| 4 | Transcription | `runTranscription` → `transcribeWav` (whisper.cpp), cache JSON par modèle/mode/langue | A |
| 5 | Détection des silences | `runSilenceDetection` (ffmpeg `silencedetect`) → `computeCutPlan` ; coupes manuelles ajoutées | A |
| 6 | Segmentation | `Timeline` / `TimelineSegment` (segments source→montage), phrases (`sentences.ts`), fil conducteur (`through-line.ts`) | A/B |
| 7 | Sous-titres | `buildCaptionPages` + `splitLines`, zone de sécurité, palette | A |
| 8 | Choix du style | `ProjectSettings` + preset (`applyPreset`), palettes, thème | B |
| 9 | Insertion de médias | `resolveBrolls` (B-roll), scènes (`planScenes`), Lottie | B (B-roll : pas d'E2E) |
| 10 | Animations et effets | zooms (`buildZoomEvents`), transitions de coupe, effets (`buildEffects`) | A/B |
| 11 | Sound design | `buildSfxEvents`, musique (`choisirMusique`), ducking, fondus | B ; musique non testée en E2E |
| 12 | Composition | Composition Remotion `AutoEdit` (`AutoEdit.tsx`, `Captions.tsx`, `Scenes.tsx`, `Effects.tsx`) | A |
| 13 | Rendu | `renderPlan` (Remotion bundler/renderer) puis mixage AAC par FFmpeg dans `runRender` ; worker `scripts/render-worker.mjs` | A |
| 14 | Contrôle qualité | `verifyExport` (codec, dimensions, durée, audio, écart A/V), `qcVideo` (blackdetect, freezedetect, sonie), `qc-captions` | A/B |
| 15 | Export | MP4 + `<MP4>.plan.json` ; jamais d'écrasement (`uniqueOutput` crée un nom unique) | A |

## Schéma (Mermaid)
```mermaid
flowchart TD
  A[Rush vidéo] --> B[Projet : copie + ffprobe]
  B --> C[Visage YuNet]
  B --> D[Silences ffmpeg]
  B --> E[Transcription whisper.cpp]
  D --> F[CutPlan + Timeline]
  E --> G[Pages de sous-titres]
  C --> H[Cadrage / caméra]
  F --> I[EditPlan]
  G --> I
  H --> I
  I --> J[Zooms, effets, scènes, B-roll, SFX, musique]
  J --> K[Remotion AutoEdit : images]
  J --> L[FFmpeg : piste audio AAC]
  K --> M[MP4]
  L --> M
  M --> N[verifyExport + qcVideo]
  N --> O[Export versionné + plan.json]
```
Les mêmes `EditPlan` alimentent aussi l'aperçu de l'interface (`src/app/editor`) et les images fixes.

## Pipeline cible (NON réalisé)
Scanner de dossier multi-fichiers → classement (prises, voix off, logos, musiques, B-rolls) → analyse narrative et choix du meilleur hook → sélection des meilleures prises → montage multi-prises avec J-cut/L-cut → boucle de correction automatique (3 essais maximum) → miniature et métadonnées. Aucun de ces modules n'a été trouvé dans `src/editor/` ou `src/server/` ; certains éléments de la couche créative (missions, cerveaux, `creatif/`, `studio/`) assistent le travail mais passent par un LLM externe et des procédures humaines (HITL), pas par un moteur autonome.

## Points d'attention vérifiés
- Une seule tâche lourde à la fois (`jobs.ts`) ; RAM de 7,9 Go : ne pas lancer rendu et Whisper ensemble.
- Entrée acceptée : SDR Rec.709 8 bits ; HDR/10 bits non pris en charge.
- Les durées de traitement observées le 25/10 : Whisper 275 s et rendu 263 s pour un clip de 30,6 s.
