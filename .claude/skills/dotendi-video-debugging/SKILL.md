---
name: dotendi-video-debugging
description: Méthode de diagnostic DOTENDI pour les saccades de lecture, phrases répétées ou rejouées, sauts temporels, chevauchements de segments, erreurs de découpage et décalages entre temps source et temps du montage. Reproduire, mesurer, prouver la cause, écrire un test de régression.
---

# Diagnostic vidéo et timestamps (DOTENDI)

## Quand l'utiliser
Un symptôme de lecture ou de synchronisation : son qui revient en arrière, image qui saute, mot affiché au mauvais moment, sous-titre décalé après une coupe, export différent de l'aperçu.

## Fichiers à examiner
- Données : `workspace/projects/<id>/{project.json,silences.json,transcript.json}` (lecture seule).
- Calcul : `src/editor/silence.ts` (`computeCutPlan` : segments conservés = complément des coupes fusionnées), `src/editor/timeline.ts`, `src/editor/plan.ts`.
- Lecture : `src/components/editor/Workspace.tsx` (Player, état de position), `src/remotion/AutoEdit/AutoEdit.tsx`.
- Synchronisation Remotion (lecture) : `node_modules/remotion/dist/cjs/get-media-sync-action.js`, `use-media-playback.js`, `node_modules/@remotion/player/dist/cjs/use-playback.js`.

## Méthode (dans cet ordre)
1. **Reproduire.** Projet réel si disponible ; sinon vidéo SYNTHÉTIQUE locale (FFmpeg `testsrc2` + chronomètre `drawtext` + son avec silences réguliers), jamais de téléchargement. Supprimer ce fichier à la fin (disque presque plein).
2. **Séparer données et lecture.** Vérifier par un test que les segments ne se chevauchent pas et que le temps ne recule jamais (exemple : `tests/editor/silence-timeline.test.ts`, bloc « 124 coupes »). Si les données sont saines, le problème est dans la lecture.
3. **Instrumenter la lecture**, sans modifier le code : script injecté dans la page qui enregistre, pour chaque `<video>`, les événements `seeking` (position avant/après), `waiting` et les montages de balises. Un recul pendant la lecture = `to < from - 0,2 s` alors que la vidéo joue.
4. **Mesurer la charge** : `PerformanceObserver` sur `longtask` pendant 5 s de lecture (temps occupé du fil principal).
5. **Une hypothèse à la fois**, une modification minimale, nouvelle mesure. Garder les chiffres avant/après.
6. **Test de régression** rouge avant correctif (fonction pure si possible), vert après.

## Pièges connus
- Arrondi flottant : `(8979 / 30) * 30 = 8978,999…` faisait tomber un instant exactement sur une coupe dans le segment PRÉCÉDENT (corrigé dans `editToSrc`). Toute conversion temps ↔ image doit tolérer ces arrondis.
- Les messages console `Anchor changed … shift ≈ 0,2` dans le navigateur intégré viennent du contexte audio suspendu de cet environnement de test, pas d'un bug du logiciel.
- La vidéo de 24 s ne montre rien : le problème n'apparaît qu'avec un plan long (≈ 125 segments).

## Sécurité
- Ne pas corriger un symptôme en baissant la qualité, en supprimant des coupes ou en désactivant la suppression des silences.
- Ne pas remplacer le Player sans démontrer que c'est nécessaire.
- Cet agent ne modifie aucun fichier source : il livre la cause prouvée, le test rouge et le correctif proposé au propriétaire.

## Critères de réussite
Cause établie par une mesure reproductible + test de régression qui échoue sur le code actuel. Après correctif (par le propriétaire) : mesure refaite au début, au milieu et à la fin, autour des coupes.

## À rapporter
Format `dotendi-commun`, plus : étapes de reproduction exactes, tableau des mesures avant/après, ce qui n'a pas pu être vérifié (ex. écoute réelle impossible).
