# Documentation technique — moteur de montage vidéo DOTENDI / DR STUDIO

Archive technique créée le 07/11/2026 pour permettre une reprise du développement plusieurs mois plus tard, sans l'historique de conversation. Elle décrit l'état RÉEL du dépôt (`C:\Users\PC\DOTENDI`, branche `perf/video-rendu-media`, HEAD `2493d10` au moment de l'inspection) et distingue toujours le prouvé du non prouvé.

## Par où commencer
1. `HANDOFF_CLAUDE.md` — résumé de reprise + prompt prêt à copier pour un nouveau compte Claude.
2. `ARCHITECTURE.md` puis `PIPELINE.md` — comment c'est construit et comment une vidéo est montée.
3. `FONCTIONNALITES.md` — 47 fonctions avec niveau de preuve.
4. `LIMITES_ET_BUGS.md` et `ROADMAP.md` — ce qui manque et l'ordre de travail.

## Index
| Fichier | Contenu |
|---|---|
| HANDOFF_CLAUDE.md | Passation et prompt de reprise |
| ARCHITECTURE.md | Dossiers, modules, choix d'architecture, fichiers sensibles |
| PIPELINE.md | Pipeline fonctionnel (15 étapes) vs cible, schéma |
| FONCTIONNALITES.md | Inventaire des fonctions et preuves |
| STYLES_ET_PRESETS.md | Styles, presets, palettes, zooms, pack acheté |
| DEPENDANCES.md | Dépendances essentielles, services externes |
| ENVIRONNEMENT.md | Installation, lancement, premier rendu, diagnostics |
| TESTS_ET_QUALITE.md | Commandes, résultats datés, couverture, limites |
| HISTORIQUE_DES_DECISIONS.md | Décisions et problèmes (DOC vs CONV) |
| LIMITES_ET_BUGS.md | Limites, risques de droits, dette technique |
| ROADMAP.md | Priorités P0–P6 |
| inventaires/ | `dependances.md`, `variables-env.md`, `ressources-modeles.md`, `routes-api.md`, `fichiers-suivis.md` |
| schemas/ | Sources Mermaid (`architecture.mmd`, `pipeline.mmd`) et rendus SVG si générés |
| captures/ | Vide : aucun rendu n'a été lancé (RAM) — voir `STYLES_ET_PRESETS.md` §9 |
| pdf/ | PDF complet : `DOSSIER_TECHNIQUE_COMPLET_MOTEUR_MONTAGE_VIDEO.pdf` |
| .env.example.propose | Modèle de variables (noms seulement) |

## Convention de preuve
A = exécuté de bout en bout le 25/10 · B = tests présents · C = code sans preuve · D = non implémenté. Les fichiers Markdown sont la source éditable ; le PDF est généré à partir d'eux.

## Ce qui n'est PAS dans cette archive (volontairement)
Rushes, exports, `workspace/`, modèles Whisper et YuNet, pack Motion acheté, musiques et SFX sous licence incertaine, B-roll tiers, `.n8n/`, `.env.local`. Leur localisation et leur réinstallation sont dans `inventaires/ressources-modeles.md`.

## Mise à jour
Quand le code change, relancer les mesures citées (tests, inventaires) et mettre à jour les dates. En cas de doute, le code et `git log` priment sur ces documents.
