# ARCHITECTURE

Faits vérifiés par inventaire du dépôt le 07/11/2026 (1006 fichiers suivis par Git). Les responsabilités viennent des en-têtes de modules lus ; elles sont à confirmer dans le code avant toute refonte.

## Vue d'ensemble
Logiciel LOCAL (Windows) de montage vidéo automatique : interface Next.js + routes API locales + moteur pur TypeScript + composition Remotion + FFmpeg + whisper.cpp + modèle de visage ONNX. Aucun service distant n'est requis pour monter une vidéo.

```mermaid
flowchart LR
  UI[Interface Next.js\nsrc/app + src/components/editor] -->|HTTP local| API[Routes API\nsrc/app/api]
  API --> SRV[Serveur local\nsrc/server]
  SRV --> ENG[Moteur pur\nsrc/editor]
  SRV --> FF[FFmpeg / ffprobe]
  SRV --> WH[whisper.cpp]
  SRV --> ONNX[YuNet ONNX]
  SRV --> REM[Remotion AutoEdit\nsrc/remotion/AutoEdit]
  ENG --> PLAN[(EditPlan)]
  PLAN --> REM
  PLAN --> UI
  SRV --> WS[(workspace/ projets, rendus, caches)]
  LIB[Bibliothèque src/library + public/assets] --> SRV
  CRE[Couche créative\nsrc/missions, creatif, motion-pack, relais, commandes, voix] -.optionnelle.-> API
```

## Dossiers principaux
| Dossier | Rôle | Remarques |
|---|---|---|
| `src/editor/` (≈50 modules) | Moteur pur, sans Node ni React : plan, silences, sous-titres, zooms, scènes, SFX, audio, design system, types | Testé par `tests/editor` (≈ 420 tests comptés) |
| `src/server/` (15 modules) | Projets, jobs, pipeline, rendu, Whisper, visage, QC vidéo, outils, chemins | Dépend de Node, FFmpeg, Remotion |
| `src/remotion/AutoEdit/` | Composition vidéo : `AutoEdit.tsx`, `Captions.tsx`, `EditorialCaption.tsx`, `Effects.tsx`, `Scenes.tsx` (29 Ko), `SignatureScenes.tsx` (42 Ko), Lottie, polices | Autres compositions : MotionPreset, StingProduit, ShowreelBoucle, etc. (14 au total dans `src/Root.tsx`) |
| `src/app/` | Pages (`/`, `/editor`, `/library`, `/motion`, `/motion-design`) et 48 routes API | |
| `src/components/editor/` | 16 composants de l'éditeur | |
| `src/library/` | Catalogue, classification, musique, SFX, polices, Superforce | |
| `src/motion/`, `src/motion-pack/` | Motion Library (schéma, presets, références) ; lecteur du pack acheté | |
| `src/missions/`, `creatif/` | Orchestration par missions, « cerveaux » JSON, validations humaines | Dépend d'un LLM externe |
| `src/relais/`, `src/commandes/`, `src/managers/`, `src/voix/` | Relais, commandes, managers, voix | **Non suivis par Git** à la date |
| `studio/` | Système de production DR STUDIO : procédure en 11 étapes, règles de montage, profils clients | |
| `docs/` | 76 documents (audits, états, passations, motion) | Source historique principale |
| `tests/` | 81 fichiers dont fixtures et e2e | |
| `scripts/` | 33 scripts (catalogue, QC, n8n, relais, studio) | |
| `orchestration/n8n/` | 7 workflows suivis + 3 non suivis | |
| `.claude/`, `.agents/` | 7 agents `dotendi-*`, 30 skills (`dr-*`, `ext-*`, `dotendi-*`), skills Remotion | Outils de travail de l'assistant |
| `public/assets/` | Catalogues JSON, SFX rôles, LUT, Lottie ; médias ignorés par Git | |
| `workspace/` | Données locales (≈6,9 Go, 4589 fichiers) | Ignoré par Git |

## Modules du serveur (`src/server/`)
`pipeline.ts` (analyse, silence, transcription, visage, rendu), `jobs.ts` (file de tâches annulables), `render.ts` (Remotion + contrôle d'espace disque), `whisper.ts` (modèles installés, `transcribeWav`), `projects.ts`, `face-detect.ts`, `grading.ts` (LUT), `denoise.ts`, `qc-video.ts`, `motion-export.ts`, `library.ts`, `media.ts`, `tools.ts` (détection de FFmpeg/Whisper), `paths.ts`, `proc.ts`, `http.ts`.

## Choix d'architecture à conserver
1. Un seul `EditPlan` pour aperçu, images fixes et export (`docs/REPRISE-CLAUDE-DR-STUDIO.md` §3).
2. Moteur pur testable séparé des E/S.
3. `project.json` reste le format de projet (portabilité à examiner, non traitée).
4. Une seule tâche lourde à la fois (RAM 7,9 Go).
5. Aucun écrasement d'export : `uniqueOutput` génère `montage (2).mp4`, etc.
6. Séparation stricte DOTENDI Facecam / DR STUDIO Clients : voulue ; la séparation par profils n'est PAS implémentée côté code à ma connaissance (`studio/clients/*` existe pour les clients). À vérifier.

## Fichiers sensibles : ne pas modifier sans raison
`src/editor/plan.ts`, `scenes.ts`, `sfx.ts`, `transcript.ts`, `src/server/pipeline.ts`, `src/remotion/AutoEdit/AutoEdit.tsx`, `tests/e2e/pipeline.e2e.ts`, `.gitignore` (règles médias/modèles). Interdits : `dotendi-web/`, `C:\DR_STUDIO_PUB\`, `carousel-dotendi/`.

## Configurations
`package.json` (scripts), `tsconfig.json`, `eslint.config.mjs`, `next.config.js` (origines de développement : 127.0.0.1 et une adresse LAN `192.168.1.66` à adapter), `remotion.config.ts` (Rspack activé, images jpeg, clé de licence publique `free-license`), `postcss.config.mjs`, `.prettierrc`, `.npmrc`, `vercel.json`, `.claude/launch.json` (lance l'éditeur ; contient aussi un chemin local vers un autre projet `business-studio-dotendi-tm`).
