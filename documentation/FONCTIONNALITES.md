# FONCTIONNALITÉS DU MOTEUR DOTENDI / DR STUDIO — état réel

Rédigé le 07/11/2026 à partir de l'inspection du dépôt (`C:\Users\PC\DOTENDI`, branche `perf/video-rendu-media`, HEAD `2493d10`).
Règle : une fonction n'est dite « opérationnelle » que si une preuve existe. Les niveaux de preuve ci-dessous ne sont PAS interchangeables.

## Légende des niveaux de preuve
| Code | Signification |
|---|---|
| **A** | Exercée de bout en bout par `npm.cmd run test:e2e` le 25/10/2026 (rapport `docs/ETAT-PROJET-DR-STUDIO.md` §3–4). NON rejouée le 07/11/2026. |
| **B** | Couverte par des tests automatisés présents dans `tests/` (nombre de `test(`/`it(` compté le 07/11 ; voir `TESTS_ET_QUALITE.md`). Le dernier résultat global observé est celui du 25/10 (493/493 à l'époque). |
| **C** | Code présent et relu/listé, mais aucune preuve d'exécution ni test identifié. À traiter comme « non prouvé ». |
| **D** | Non implémenté (annoncé dans les docs comme manquant, ou prévu). |

« Prouvé » ne veut pas dire « écouté » : aucun rendu n'a été jugé à l'écoute par Claude (limite structurelle).

## Tableau des fonctions (47 lignes : 45 avec code présent, 2 non implémentées)

| # | Fonction | Niveau | Fichiers principaux | Limites connues |
|---|---|---|---|---|
| 1 | Import et gestion de projets (copie de la source, chemins accentués) | A | `src/server/projects.ts`, `src/app/api/editor/projects/*` | Un projet = une seule source vidéo (docs 25/10) |
| 2 | Analyse du média (durée, codecs, dimensions) | A | `src/server/pipeline.ts` (`analyzeSource`), `src/server/tools.ts`, `src/server/media.ts` | SDR Rec.709 8 bits uniquement (doc de passation) |
| 3 | Transcription locale whisper.cpp (cache par modèle/mode/langue, mode rapide q5_0) | A + B | `src/server/whisper.ts`, `src/server/pipeline.ts` (`runTranscription`), `src/editor/transcript.ts`, `src/editor/transcription-mode.ts` | ≈275 s pour 30 s de vidéo sur ce PC ; erreurs à confiance élevée non signalées |
| 4 | Correction manuelle d'un mot (ID et horodatage conservés) ; mots douteux (confiance < 0,6) | B | `src/editor/transcript.ts` (`DOUBTFUL_CONFIDENCE`) | Relecture humaine obligatoire avant export |
| 5 | Détection et retrait des silences (modes prudent / dynamique / personnalisé) | A + B | `src/editor/silence.ts`, `pipeline.ts` (`runSilenceDetection`) | Seuils : prudent −38 dB/0,7 s, dynamique −35 dB/0,32 s |
| 6 | Coupes manuelles | B | `src/editor/manual-cuts.ts` | — |
| 7 | Chronologie : segments source→montage, phrases | B | `src/editor/timeline.ts`, `timeline-view.ts`, `sentences.ts` | — |
| 8 | Sous-titres : 8 styles (simple, motParMot, karaoke, motsCles, bandeau, anime, createur, editorial) | A + B | `src/editor/captions.ts`, `src/remotion/AutoEdit/Captions.tsx`, `EditorialCaption.tsx` | Rendu visuel de chaque style non rejoué le 07/11 |
| 9 | Synchronisation texte/audio au mot près (pages de sous-titres, pause > seuil = nouvelle page) | A + B | `captions.ts` (`buildCaptionPages`), `types.ts` (`WordTiming`) | — |
| 10 | Animation mot par mot / karaoké | C (rendu) | `Captions.tsx` | Aucune preuve visuelle consignée dans cette archive |
| 11 | Émojis animés dans les sous-titres | C | `src/editor/emoji.ts`, `EmojiGlyph.tsx` | Réglage `CaptionEmojiSettings` |
| 12 | Zooms : 13 presets, continuité, ancrage sur mots-clés | A + B | `src/editor/zoom.ts` | — |
| 13 | Transitions de coupe (cut transitions) | B | `zoom.ts` (`pickCutTransitions`, `cutTransitionAt`) | — |
| 14 | Détection de visage (YuNet ONNX, 5 i/s) et cadrage vertical | A + B | `src/editor/face*.ts`, `src/server/face-detect.ts`, `models/face_detection_yunet_2023mar.onnx` | Modèle hors Git |
| 15 | Caméra virtuelle (états, vitesses) | B | `src/editor/camera.ts` | — |
| 16 | Effets visuels : 16 types (flash, shake, fondu, flou, carteTitre, cercle, soulignement, flèche, compteur, barreProgression, emoji, impact, encadré, texteAnimé, graphique, lottie) | B partiel | `src/editor/effects.ts`, `src/remotion/AutoEdit/Effects.tsx` | Tests unitaires non exhaustifs par effet |
| 17 | Scènes graphiques : 6 presets, 24 palettes de scène, placement et lisibilité | A + B | `src/editor/scenes.ts`, `Scenes.tsx` | Bandeau « nom » toujours uni |
| 18 | Scènes « signature » éditoriales | B (2 tests) | `SignatureScenes.tsx`, `scenes.ts` (`SIGNATURE_LAYOUTS`) | Fichier de 42 Ko, peu testé |
| 19 | B-roll : bibliothèque de 11 gabarits (7 catégories, 2 indisponibles : produit/3D, UI) + résolution de clips | B | `src/editor/broll-library.ts`, `effects.ts` (`resolveBrolls`) | « Non testé dans l'E2E » ; B-roll tiers sous licence à vérifier |
| 20 | Sound design : 12 catégories de SFX, rôles, rotation par projet, pics cibles | B | `src/editor/sfx.ts`, `src/library/sfx-roles.ts`, `public/assets/sfx-roles.json` | Bibliothèque Superforce/EarnEdits : licence NON confirmée |
| 21 | Musique : choix automatique + 3 états de droits (verifiee / autorisee_proprietaire / non_autorisee) | B | `src/library/musique.ts`, `src/editor/audio.ts` | Aucune musique dans l'E2E ; testée à la main sur VIDEO 16 et 24 |
| 22 | Audio : fondus, ducking, normalisation loudnorm, réduction de bruit afftdn | B | `src/editor/audio.ts`, `denoise.ts`, `src/server/denoise.ts` | Débruitage non testé dans l'E2E, jamais écouté |
| 23 | Étalonnage par LUT (.cube) | B | `src/editor/lut.ts`, `grading-plan.ts`, `src/server/grading.ts`, `public/assets/luts/` | 3 LUT de démonstration seulement |
| 24 | Polices : bibliothèque, polices d'assets, 7 familles disponibles | B | `font-library.ts`, `asset-fonts.ts`, `src/library/fonts.ts` | 6 polices demandées NON téléchargées (licences) |
| 25 | Design system (palettes, dégradés, grilles, zones de sécurité) | B (26 tests) | `src/editor/design-system.ts` | Rôles de couleur choisis par contraste |
| 26 | Presets de montage (4) et formats (vertical, horizontal, carré, source) | B/C | `src/editor/presets.ts` | Exports horizontal et carré non testés en réel |
| 27 | Rendu Remotion + piste audio AAC par FFmpeg, worker dédié | A | `src/server/render.ts`, `pipeline.ts` (`runRender`), `scripts/render-worker.mjs`, `src/remotion/AutoEdit/AutoEdit.tsx` | ≈9 s de calcul par s de vidéo ; RAM libre tombée à ≈365 Mo |
| 28 | Vérification d'export (`verifyExport`) et fichier `.plan.json` | A + B | `src/editor/render-video.ts` | — |
| 29 | Contrôle qualité vidéo (ffprobe, blackdetect, freezedetect, sonie) | B | `src/server/qc-video.ts`, `scripts/qc-video.ts` | `freezedetect` signale les cartes statiques (faux positif) |
| 30 | Contrôle qualité des sous-titres | B (5) | `src/editor/qc-captions.ts` | Pas de contrôle automatique des « 2 lignes max » prouvé |
| 31 | Interface d'édition (page éditeur, panneaux, chronologie) | C | `src/app/editor`, `src/components/editor/*` | Non testée automatiquement |
| 32 | File de tâches, une tâche lourde à la fois, annulation sans écriture partielle | A | `src/server/jobs.ts` | — |
| 33 | Historique (annuler/rétablir) | B (7) | `src/editor/history.ts` | — |
| 34 | Bibliothèque de ressources : scan, catalogue, métadonnées, packs, recommandations | B | `src/library/*`, `src/server/library.ts`, `public/assets/asset-catalog.json` | Catalogue de 714 Ko suivi par Git |
| 35 | Motion Library : schéma versionné, presets validés, 10 références | B | `src/motion/*` | 1 preset exécutable (`recette-etapes`) + compositions StingProduit/ShowreelBoucle |
| 36 | Pack Motion Design acheté (20 styles, 55 effets sonores), lecture seule | B | `src/motion-pack/*` | Pack HORS Git, licence mono-utilisateur |
| 37 | Productions motion design (API, reprise) | C | `src/app/api/motion-design/*`, `scripts/motion-design-e2e.ts` | E2E dédié présent, résultat non consigné |
| 38 | Missions, cerveaux, validations humaines (HITL) | B | `src/missions/*`, `creatif/cerveaux/*`, `src/app/api/missions/*` | Dépend d'un LLM externe (Claude) |
| 39 | Commandes et managers | B (17) | `src/commandes/*`, `src/managers/*` | Non suivi par Git |
| 40 | Relais (dépôt, courriel, n8n, verrou, contrôle qualité) | B (~39) | `src/relais/*` | Non suivi par Git |
| 41 | Voix ElevenLabs | B (16) | `src/voix/elevenlabs.ts` | Non suivi ; service payant distant |
| 42 | Workflows n8n | C | `orchestration/n8n/workflows/*`, `scripts/n8n-*.mjs` | `.n8n/database.sqlite` NON publiable |
| 43 | Système de production studio (paquets, clients, procédure en 11 étapes) | B | `studio/*`, `scripts/studio-*.ts` | Dossier client `test-socle` non suivi |
| 44 | Rendu AWS Lambda | C | `src/lambda/api.ts`, `src/app/api/lambda/*` | Non utilisé ; clés AWS vides |
| 45 | Exports horizontal 16:9 et carré 1:1 | C | `presets.ts` (`FORMATS`) | Non testés en export réel |
| 46 | Voix off séparée | **D** | — | « Non implémentée (un projet = une source) » |
| 47 | Scanner de dossier multi-fichiers, sélection de la meilleure prise, détection du meilleur hook, orchestration complète et boucle de correction automatique | **D** | — | Annoncé « à développer » à l'audit initial ; non recontrôlé ligne à ligne ici |

## Fonctions du cahier des charges absentes de la liste ci-dessus
Miniature automatique, métadonnées suggérées, J-cut/L-cut, transitions sonores intelligentes entre prises : aucune trace identifiée dans l'inventaire des fichiers du 07/11 (`src/editor/` ne contient pas de module de miniature). À traiter comme **non implémentées** jusqu'à preuve du contraire.

## Parcours détaillé d'une fonction typique (exemple : sous-titres)
Entrées : `Transcript` (mots avec horodatages) + `CaptionSettings`. Traitement : `buildCaptionPages` (pages et lignes, pause > seuil = nouvelle page, mots-clés via `isKeyword`), `splitLines`, zone de sécurité (`SAFE_ZONES`, `clampCaptionY`). Sortie : pages insérées dans l'`EditPlan`, rendues par `Captions.tsx` ou `EditorialCaption.tsx`. Le même plan alimente l'aperçu et l'export.
