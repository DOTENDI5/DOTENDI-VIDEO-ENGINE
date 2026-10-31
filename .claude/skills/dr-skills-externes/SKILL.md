---
name: dr-skills-externes
description: Cadre d'usage des skills externes installés (préfixe ext-) dans le montage vidéo DOTENDI / DR STUDIO. À lire avant d'utiliser un skill ext-* : dit lequel appliquer à quelle étape, et ce qui ne s'applique pas à notre moteur.
---

# Skills externes dans le workflow DOTENDI

Les skills `ext-*` sont des **connaissances de référence** (règles de timing, composition, couleur, son). Ils ne changent pas le moteur Remotion/FFmpeg et ne remplacent jamais les règles DOTENDI (`dr-*`, `studio/`). En cas de conflit, DOTENDI gagne : bleu nuit #0A1F44, jaune #E8C547, sous-titres de deux lignes maximum, cibles de niveau sonore de `dr-son-musique`, sens du discours préservé.

## Quel skill à quelle étape

| Étape du montage | Skill externe | Usage |
|---|---|---|
| Direction artistique d'une vidéo, choix de ce qu'on anime ou pas | `ext-motion-art-direction` | retenue, cohérence entre plans |
| Animations de scènes (titres, mots-clés, chiffres) | `ext-animation-principles`, `ext-motion-design` | durées, easing, stagger, temps de lecture |
| Cadrage, zones de sécurité 9:16 / 16:9, hiérarchie visuelle | `ext-shot-composition` | contrôle des zones de sécurité par plateforme |
| Couleurs, dégradés, rendu fidèle | `ext-color-motion` | vérifier les teintes après export |
| Rythme des coupes, J-cut / L-cut, calage sur musique | `ext-beat-sync-editing` | plan de coupes |
| Code Remotion (scènes, props, rendu) | `ext-remotion-video` | à croiser avec le code réel de `src/remotion/` |
| Contrôle visuel avant livraison | `ext-review-loop` | méthode : regarder des planches de frames, ne jamais annoncer « fini » sans les avoir vues |
| Sound design | `ext-sound-design` | principes seulement : hiérarchie des gains, un impact par vidéo, panoramique |

## Ce qui ne s'applique PAS

- Commandes et chemins du dépôt d'origine (`timeline.json`, `src/lib.ts`, `npm run sheet|draft|wave|sfx`, `sfx/`) : inexistants ici. Pour le contrôle visuel, utiliser nos propres exports de test (clip d'essai, jamais un rush client).
- Le moteur de sons procéduraux Python de claude-motion n'est pas installé.
- Cible −14 LUFS de claude-motion : ne pas l'appliquer ; garder les cibles DOTENDI.
- Les skills ne doivent pas ajouter d'effets par principe : un effet doit servir le sens.

## Écartés (décision du 29/10/2026)

- `animate` (cth9191) : canvas + Playwright, hors facecam.
- `hyperframes` (HeyGen) : second moteur de rendu concurrent de Remotion.
- iart : `after-effects`, `logo-animation`, `motion-background` (hors périmètre).
- Barty-Bart : trois skills « explainer », `motion-broll` (rendu Playwright), `object-separation` (à tester plus tard).

## Provenance et licences

Voir `PROVENANCE.md` dans ce dossier. Dépôts clonés en lecture, dossier de quarantaine `workspace/skills-externes/_quarantaine/` (conservé pour comparaison).

## Pistes non faites (à tester avant de les déclarer opérationnelles)

- Bibliothèque de sons CC0 de Barty-Bart (`skills/sound-effects/sfx/`, manifeste avec licence par fichier) : non copiée dans `public/assets`, pas encore classée par rôle.
- Choix de B-rolls selon le sens de la phrase : à développer dans notre moteur.
