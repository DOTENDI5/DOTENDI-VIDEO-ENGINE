# Timeline visuelle v1 — 18/10/2026

## Vérification Git préalable
54247a0, bae2411, 077015b et bc122b0 présents sur `perf/video-rendu-media`, arbre propre avant le travail.
Rien n'a été déplacé, réinitialisé ni fusionné.

## Données utilisées (format réel, toutes en secondes du MONTAGE sauf mention)
| Piste | Source dans `EditPlan` |
|---|---|
| Vidéo (segments) | `timeline.segments` : `editStartFrame`/`editEndFrame` (frames), `srcStart`/`srcEnd` (source) |
| Coupes | jointures entre segments ; durée retirée = `srcStart` − `srcEnd` du précédent ; total = `cuts.removed` |
| Sous-titres | `captions.pages` (`start`/`end`, mots) |
| Zooms | `zooms` : `start` + `duration` + `hold` + `returnDuration` |
| B-roll | `brolls` (`start`, `duration`) |
| Scènes | `scenes` (`start`, `duration`) |
| Voix | `voiceIntervals` |
| Musique | `music` (0 → `durationSec` ou fin) |
| Sons | `sfx` (`time`, ponctuel) |

## Ce qui est livré
- `src/editor/timeline-view.ts` (pur) : plan → pistes, coupes, règle graduée, position → instant, zoom.
- `src/components/editor/Timeline.tsx` : règle, pistes (les vides sont masquées), coupes en traits jaunes,
  tête de lecture, zoom ×1 à ×16 avec défilement qui suit la lecture, durées montage / source / retirée.
- Interactions réelles : clic sur la règle ou une piste → la lecture va à cet instant ; clic sur un élément →
  sélection + détail (bornes montage et source). Aucune édition simulée.
- Intégration : sous l'aperçu dans `Workspace.tsx` ; le moteur de rendu et le format du plan sont inchangés.

## Tests exécutés
- `tests/editor/timeline-view.test.ts` : 9 tests (couverture sans trou, coupes = durée retirée, bornes,
  pistes masquées, règle, position, zoom). Suite complète : 324/324 ; typecheck et lint propres.
- Navigateur (VIDEO 23, aucun rendu lancé) : en-tête « montage 0:48.2 · source 0:49.2 · 4 coupes », identique
  à la validation du rendu ; clic au milieu de la règle → 0:24.1 ; segment 3 → 0:37.5 (image 1125, coupe
  mesurée) ; zoom et défilement ; désactiver les silences → 0 coupe, Ctrl+Z → 4 coupes et réglages serveur
  identiques à l'origine ; 375 px de large sans débordement ; aucune erreur console sur un onglet neuf.

## Limites connues
- Lecture seule : déplacer / rogner un segment, restaurer un passage coupé ou déplacer un B-roll ne sont pas
  possibles depuis la timeline (il faut des réglages manuels de coupe qui n'existent pas encore).
- Pas de vignettes ni de forme d'onde audio (coût CPU à mesurer sur l'i5-7200U avant de les ajouter).
- Les silences retirés au tout début ou à la fin ne sont pas des coupes : ils comptent dans « retiré » seulement.

## Séparation rendu / éditeur (proposition, non exécutée)
Aujourd'hui `perf/video-rendu-media` contient 54247a0 + bae2411 (rendu) et 077015b, bc122b0, timeline (éditeur).
- **Option A, sans réécriture** : créer `editeur/timeline` depuis `interface-pro` et y copier (cherry-pick)
  les commits éditeur. Conséquence : ces commits existent en double tant que la branche perf n'est pas
  nettoyée ; la fusion de la branche perf amènerait aussi l'éditeur.
- **Option B, avec réécriture** : A + ramener `perf/video-rendu-media` à bae2411. Séparation nette, mais la
  branche perf change d'historique (sans risque tant qu'elle n'est pas poussée ; 54247a0 reste intact).
- **Option C** : ne rien séparer et tout fusionner après l'essai 2 ; l'éditeur dépend alors de la validation perf.
Recommandation : B, après accord.

## Prochaine étape
Restauration d'un passage coupé depuis la timeline (nécessite un réglage « passages forcés » dans le plan,
donc une décision d'architecture à présenter d'abord), ou contrôle qualité automatique de l'export.
