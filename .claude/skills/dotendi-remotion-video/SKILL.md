---
name: dotendi-remotion-video
description: Architecture Remotion de DOTENDI — composition AutoEdit, plan de montage, timeline source/montage, fps et durées, caméra et zooms, transitions, sous-titres, polices, Player d'aperçu et rendu MP4. À utiliser pour toute modification de ce qui est dessiné ou de la façon dont c'est rendu.
---

# Remotion et montage vidéo (DOTENDI)

## Quand l'utiliser
Modifier ou ajouter un élément visuel (zoom, effet, sous-titre, police, transition), changer le plan de montage, toucher au Player de l'aperçu ou au rendu final.

## Fichiers à examiner d'abord
- `src/editor/plan.ts` — `buildEditPlan` : UNE fonction pure appelée par l'aperçu (`src/components/editor/Workspace.tsx`) ET par le rendu (`planForProject` dans `src/server/pipeline.ts`). Toute donnée nécessaire au dessin doit passer par le plan, sinon aperçu et export divergent.
- `src/editor/timeline.ts` — segments conservés : `srcStart/srcEnd` (temps source), `editStartFrame/editEndFrame` (montage, arrondis sur la durée CUMULÉE), `srcToEdit`, `editToSrc`, `mapInterval`.
- `src/remotion/AutoEdit/AutoEdit.tsx` — un `<Sequence>` + `<OffthreadVideo trimBefore>` par segment ; `Captions.tsx`, `Effects.tsx`, `AssetFonts.tsx`, `media.ts` (URL des médias : routes Next en aperçu, serveur local en rendu).
- `src/editor/camera.ts` (`frameTransformAt`), `zoom.ts`, `face.ts`, `captions.ts`, `typography.ts`.
- `src/server/render.ts`, `scripts/render-worker.mjs` (rendu dans un processus séparé, annulable).
- Bonnes pratiques officielles : `.agents/skills/remotion-best-practices/SKILL.md` et ses sous-dossiers (`remotion-markup/timing.md`, `sequencing.md`, `audio.md`, `google-fonts.md`, `local-fonts.md`…), ou les skills `remotion:*` via l'outil Skill.

## Méthode
1. Vérifier l'API dans la version installée (`node_modules/remotion/dist/cjs/*.d.ts`, Remotion 4.0.526) avant de l'utiliser. Exemple vérifié : `premountFor` n'est accepté qu'avec `layout` par défaut (pas `layout="none"`).
2. Garder les calculs dans des fonctions pures de `src/editor/` testées avec `node --test` ; les composants ne font que dessiner.
3. Le rendu doit attendre les ressources : `delayRender`/`continueRender` (polices, Lottie).
4. Aperçu : les props du `<Player>` doivent être STABLES (`useMemo`) ; ne jamais ré-afficher tout l'éditeur à chaque image.

## Faits mesurés à ne pas oublier
- Phrases rejouées dans l'aperçu (vidéo de 8 min 17 s, 124 coupes) : causées par l'éditeur ré-affiché 30 fois/s + props du Player recréées → fil principal saturé → Remotion recale la vidéo en arrière (seuil 0,65 s, `get-media-sync-action.js`). Corrigé par mise à jour de la position à 4 Hz et props mémorisées : 16 reculs → 0 sur 25 s.
- `premountFor` sur les segments a AGGRAVÉ la lecture (8 reculs/25 s) : la vidéo pré-montée qui se positionne met le Player en attente. Ne pas le réintroduire sans mesure.

## Sécurité
- Ne pas modifier les couleurs des vidéos sources ; l'étalonnage passe par `grading-plan.ts` (versions préparées par FFmpeg).
- Ne pas baisser la résolution ni désactiver les coupes pour « corriger » une saccade.

## Critères de réussite
- `npm test` et `npm run typecheck` verts ; plan identique entre aperçu et rendu (même `buildEditPlan`).
- Pour un changement visuel : capture de l'aperçu ou rendu « Aperçu rapide » vérifié.
- Pour un changement de rendu : `npm run test:e2e -- --sans-transcription` (vérifie codec, dimensions, durée, synchro).

## À rapporter
Format du skill `dotendi-commun`, plus : image(s) vérifiées, effet sur la durée du montage, impact sur le temps de rendu si mesuré.
