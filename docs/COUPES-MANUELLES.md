# Coupes manuelles — 18/10/2026

## Inspection
- Branche `perf/video-rendu-media`, dernier commit e4d82a1, arbre propre au départ ; rien fusionné, déplacé ni réinitialisé.
- Aucune représentation équivalente : supprimer un mot dans la transcription (`editWord`) ne change que le texte
  et les sous-titres, pas la vidéo.
- Risque trouvé : les profils enregistrent tous les réglages ; des coupes stockées dans un profil auraient été
  collées sur une autre vidéo. Traité comme les repères de visage (données propres au projet).

## Schéma et migration
- `ProjectSettings.manualCuts: { removed: Interval[]; restored: Interval[] }`, secondes de la vidéo d'origine.
- Invariants (`normalizeManualCuts`) : finis, ≥ 0, ≤ 24 h, triés, fusionnés, ≤ 500 intervalles, listes disjointes
  (la dernière action gagne ; dans un fichier modifié à la main, la restauration l'emporte).
- Migration additive : ancien projet → `defaultSettings` + `sanitizeSettings` donnent des listes vides ; un projet
  sans coupe manuelle produit exactement le même plan qu'avant (testé, y compris la durée non arrondie).
- Profils : `stripProjectOnlySettings` et la route d'enregistrement des profils excluent `manualCuts` ;
  `applyPreset` conserve celles du projet.

## Calcul (moteur de rendu inchangé)
`computeCutPlan(silences, durée, réglages, manualCuts, 1/fps)` :
coupes automatiques (si activées) → ∪ coupes manuelles → − restaurations → morceau gardé < 0,1 s entre deux
coupes absorbé (pas de flash d'image, sauf zone restaurée) → reste de coupe < 1 image abandonné.
Les coupes manuelles s'appliquent même si la suppression automatique est désactivée. Aperçu, timeline et
export lisent le même plan (`buildEditPlan`, `planForProject` côté serveur).

## Interface
- Transcription : clic = un mot (correction comme avant) ; Maj + clic = passage ; « Supprimer ce passage » /
  « Restaurer ce passage » ; mots coupés barrés. Le passage déborde au plus de 0,15 s dans le silence voisin,
  sans mordre sur un mot gardé (horodatages whisper approximatifs).
- Timeline : chaque coupe est cliquable → détail (durée, intervalle source) et « Restaurer cette coupe ».
- Annuler / rétablir : les coupes sont des réglages, donc couvertes par Ctrl+Z / Ctrl+Y / Ctrl+Maj+Z.

## Fichiers
Nouveaux : `src/editor/manual-cuts.ts`, `tests/editor/manual-cuts.test.ts`.
Modifiés : `types.ts`, `silence.ts`, `plan.ts`, `presets.ts`, `validate.ts`, `timeline-view.ts`,
`app/api/editor/presets/route.ts`, `Panels.tsx` (transcription), `Timeline.tsx`, `Workspace.tsx`,
`tests/editor/timeline-view.test.ts`.

## Tests réellement exécutés
- `npm test` : 362/362 (dont 23 nouveaux : opérations, chevauchements, normalisation, ancien projet, plan identique
  sans coupe, coupes avec suppression auto désactivée, restauration totale et partielle, flash d'image, limites
  début / fin / au-delà de la durée, tout supprimé, passage de mots, profils, plan complet avec sous-titres,
  annuler / rétablir ; + coupe de timeline ↔ intervalle source).
- `npm run typecheck` : 0 erreur ; `npm run lint` : aucun problème.
- Navigateur, VIDEO 23 (aucun rendu) : passage « Attention, ces derniers étudiants » supprimé → montage 48,2 → 46,2 s,
  mots barrés, `removed: [5.72 → 7.79]` enregistré ; Ctrl+Z → réglages serveur identiques à l'origine ; Ctrl+Y →
  coupe rétablie ; « Restaurer cette coupe » (0,30 s) → 4 → 3 coupes ; deux Ctrl+Z → état d'origine ; console sans erreur.

## Risques résiduels
- Horodatages whisper à ± 0,1–0,3 s : une coupe peut garder une syllabe ou en mordre une ; à contrôler à l'écoute.
- Une restauration persiste : si les réglages automatiques changent, la zone restaurée reste protégée (voulu).
- Si une nouvelle transcription change les mots, les coupes restent en temps source (elles ne suivent pas le texte).
- Historique annuler / rétablir perdu au rechargement de la page (limite existante).
- Pas encore de rendu réel d'une coupe manuelle : à vérifier lors du prochain export (le chemin de rendu est le même
  que pour les coupes automatiques).
