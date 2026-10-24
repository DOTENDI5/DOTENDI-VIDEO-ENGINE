# Inventaire pour le workflow de montage face caméra — 22/10/2026

Mission d'inventaire uniquement : aucun code modifié, aucun rendu, aucun commit. Sources : code (`src/`, `scripts/`),
catalogue `public/assets/asset-catalog.json`, journaux des projets, rapports `docs/AUDIT-OPERATIONNEL-2026-10-20.md`
et `docs/STABILITE-ET-CHECKLIST-2026-10-21.md` (réutilisés, pas refaits).

États : **OP** opérationnel (vérifié par export réel) · **PARTIEL** · **EXÉCUTÉ** (trace d'exécution réelle dans les
journaux, qualité non revalidée) · **EXP** expérimental/prototype · **ABSENT** · **NV** non vérifié.

## A. Composants et ressources existants

### Moteur (Next.js 16 + Remotion 4.0.526 + FFmpeg 9.0.1 + whisper.cpp ; un projet = un dossier `workspace/projects/<id>/`)
| Fonction | Emplacement | État | Dépendances / limites vérifiées |
|---|---|---|---|
| Import | `src/app/api/editor/projects/route.ts`, `src/server/projects.ts` | **OP** pour **une** vidéo | `sourceFile` unique par projet : **plusieurs vidéos dans un montage = ABSENT** |
| Transcription + mots | `src/server/whisper.ts`, `src/editor/transcription-mode.ts`, `transcript.ts` | **OP** | whisper.cpp `main.exe` + `ggml-medium(-q5_0/-q8_0).bin` ; 3,1–7,2 s de calcul / s ; erreurs de mots en mode rapide ; horodatages approximatifs |
| Silences / coupes auto | `src/editor/silence.ts`, `src/server/media.ts` (silencedetect) | **OP** | modes Prudent / Dynamique / Personnalisé |
| Coupes manuelles, annuler/rétablir | `src/editor/manual-cuts.ts`, `history.ts`, timeline | **PARTIEL** | tests unitaires seulement, pas d'essai réel dans l'interface |
| Zooms / cadrage | `src/editor/zoom.ts`, `camera.ts`, `effects.ts` | **OP** (zooms présents à l'export) | cadrage sur le visage : voir ligne suivante |
| Visage | `src/server/face-detect.ts` (YuNet, `onnxruntime-node`, `models/`), `src/editor/face.ts` | **EXÉCUTÉ** (4 fois, 15–33 s) | qualité du suivi non revalidée |
| Sous-titres animés | `src/editor/captions.ts`, `typography.ts`, `src/remotion/AutoEdit/` | **OP** (karaoké, mot surligné, zone sûre) | 7 styles, 5 typographies, palettes ; seul le karaoké a été exporté et inspecté |
| Scènes graphiques / B-roll graphique | `src/editor/scenes.ts`, `broll-library.ts`, `scene-proposals.ts`, `src/remotion/AutoEdit/Scenes.tsx` | **PARTIEL** | « Énumération » OP ; autres modèles NV à l'export ; propositions heuristiques (texte), insertion manuelle ; catégories « Produit & 3D » et « UI & technologie » vides |
| B-roll vidéo | plan (`brolls`, modes dont plein écran), `effects.ts` | **NV** | 5 clips Mixkit seulement |
| Transitions | `effects.ts` (écart minimal entre transitions), Remotion `@remotion/transitions` | **NV** | pas de transition de plan travaillée observée à l'export |
| SFX synchronisés | `src/editor/sfx.ts` (sons liés aux événements visuels) | **NV** | 29 SFX ; écoute non faite |
| Musique + ducking | `src/editor/audio.ts` | **NV** (réglage actif dans 4 projets anciens) | 8 musiques |
| Voix : débruitage | `src/editor/denoise.ts`, `src/server/denoise.ts` (afftdn, passe-haut/bas) | **EXÉCUTÉ** (une fois, 6,3 s) | non revalidé |
| Voix : sonie / limiteur | `src/server/media.ts` (loudnorm 2 passes, alimiter) | **OP** (limiteur vérifié) | normalisation −14 LUFS : NV en export réel |
| LUTs / étalonnage | `src/editor/lut.ts`, `grading-plan.ts`, `src/server/grading.ts` (lut3d) | **EXÉCUTÉ** (8 vidéos étalonnées) | 3 LUTs de **démonstration** seulement |
| Assemblage / export | `src/server/pipeline.ts`, `render.ts`, `scripts/render-worker.mjs` | **OP** | 2:23 exporté ; son calé (+5 ms, sans dérive) ; ~10 s de calcul / s ; mémoire < 0,5 Go (§ C) |
| Contrôle qualité | `verifyExport` (`src/server/media.ts`) | **OP** partiel | vérifie format, durée, écart A/V, crête ; **pas** de contrôle visuel ni de lisibilité |
| Motion Library | `src/motion/` (schéma, références, `fx/morph.ts`, `fx/synth.ts`, `fx/tmix.ts`), `src/remotion/MotionSting/`, `MotionShowreel/`, `MotionPreset/`, route `/api/motion/export` | **EXP** (2 prototypes exportés) | compositions écrites à la main ; worker à liste fermée |

### Outillage Claude Code
- Agents : `.claude/agents/dotendi-{coordinateur,remotion,audio-ffmpeg,whisper,interface,qualite,diagnostic-video}.md`.
- Skills : `.claude/skills/{dotendi-commun, dotendi-remotion-video, dotendi-ffmpeg-audio, dotendi-whisper-optimization, dotendi-react-typescript, dotendi-testing-release, dotendi-video-debugging, asset-intelligence}`.
- Scripts : `scripts/render-worker.mjs`, `build-catalog.ts` (catalogue des ressources), `archive-motion-prompts.mjs`,
  `check-agents.mjs`, `inspect-face-model.ts`. Tests : 428 (`tests/editor`, `tests/server`, `tests/library`).
- **Pas de point d'entrée « dossier + brief → montage »** : tout passe par l'interface ou les routes HTTP.

### Ressources (`public/assets/`, catalogue du 13/10)
| Type | Présent | Licence |
|---|---|---|
| Polices | 130 (dont Archivo, Anton, Cinzel, Playfair…) | OFL 1.1 (123) |
| B-roll vidéo | 5 clips Mixkit (ciel, prairie, rue, coucher de soleil, tunnel) | documentée |
| Musique | 8 pistes Mixkit (8–199 s) | documentée |
| SFX | 29 (whoosh, riser, clic, notification, ambiances) | 24 documentées, **5 inconnues** (`chime`, `impact`, `riser`, `tick`, `whoosh` à la racine) |
| LUT | 3 `.cube` de démonstration | projet |
| Lottie | 1 démonstration (cercle) | projet |
| Images | 5 logos DR STUDIO (SVG) + Google / WhatsApp | **inconnue** (logos tiers : droits à vérifier) |
| Titres animés, overlays, icônes, illustrations, textures, transitions vidéo | **ABSENT** | — |

## B. Prompt Motion : état et adaptation
- Archivés mot pour mot : 22 prompts (`docs/motion-library/sources/document-prompt-motion/`, SHA-256 vérifiés).
- **Gabarits réellement distincts : ~6** (mesuré) : showreel (prompts 1, 4, 7, 16, 17, 22 : **texte identique** ;
  21 = variante à 47 mots près) ; film/intro produit à objet conducteur (5, 6, 8, 10, 11, 12, 14, 15, 18, 19, 20 :
  variantes à 25–73 mots près) ; sting produit (3) ; 3D continue (2, WebGL) ; défilement infini (9, WebGL) ;
  lancement « téléphone épuré » (13, canvas).
- Formats d'origine : HTML capturé image par image par Playwright, **16:9 1920×1080 à 60 i/s** (3 : 1080², 9 :
  1440×1152, 13 : 1440²), 12–27 s, son par Web Audio ou musique Mixkit, parfois service externe (« @fal »). **Aucun
  n'est vertical (9:16)** ni conçu comme insert court synchronisé sur une phrase.
- Compatibilité : leur règle « image = fonction pure du temps, pas de hasard » correspond exactement à Remotion
  (rendu déterministe déjà démontré : exports identiques au pixel). WebGL (2, 9) : non réaliste sur cette machine.
- **Ce qui ne marche pas tel quel** : exécuter un prompt = écrire une composition (prouvé : sting et showreel écrits à
  la main, ~1 jour chacun) ; Claude ne peut pas les « lancer » automatiquement. Le worker n'exporte qu'une liste
  fermée de compositions.
- **Adaptation nécessaire** : extraire de ces gabarits un **vocabulaire de mouvements** (texte qui sort d'un masque,
  morphing de formes, pop sur ressort, barres qui se tracent, cartes empilées, verre, curseur, compteur, flou de
  vitesse — en partie déjà codé : `fx/morph.ts`, courbes de `presets/sting-produit.ts`, `SpokenList`) et construire
  des **B-rolls courts paramétrables** (2–6 s, 1080×1920, 30 i/s, sans son propre), alimentés par la transcription.

## C. Manques
**Bloquants pour le workflow visé**
1. Plusieurs vidéos brutes dans un même montage (ABSENT).
2. Point d'entrée « dossier + brief » et décisions éditoriales stockées sur disque (ABSENT).
3. B-rolls explicatifs générés à partir du contenu parlé, au format vertical (seule l'énumération existe).
4. Marge mémoire : < 0,5 Go libre pendant transcription et encodage (8 Go) ; encodage après veille : 101 Mo.
5. Vidéo de référence (coupes, cadrage, sous-titres) **introuvable** : « VIDEO EPINGLER V02.mp4 » est identique octet
   pour octet au tournage brut `video-source.mp4` ; « 20261001_131305.mp4 » absent du disque.

**Non bloquants**
- Direction artistique par client (ABSENT ; palettes et polices existent). Contrôle qualité visuel (ABSENT).
- LUTs, musiques, SFX réels du client (démonstrations seulement). Transitions de plan travaillées. Transcription :
  correction des noms propres. Fondu au noir par défaut (première image noire).

## D. Architecture recommandée (réutilise l'existant)
```
entrees/<projet>/  (vidéos brutes + brief.md + client: <id>)
        │
1. Analyse (existant)  : import → transcription → silences → visage           [pipeline.ts, whisper.ts]
2. Décisions (Claude)  : decisions.json versionné (coupes, zooms, scènes, B-rolls, musique, SFX)
                         validé par un schéma (comme validateMotionParams)     [nouveau, fichier sur disque]
3. Plan (existant)     : buildEditPlan(decisions + direction artistique)      [plan.ts, inchangé]
4. B-rolls (nouveau)   : bibliothèque de « beats » Remotion paramétrés, tirés des gabarits Prompt Motion,
                         rendus dans AutoEdit comme les scènes actuelles (pas de nouvel export par B-roll)
5. Export (existant)   : worker + encodage AAC FFmpeg                          [render.ts, render-worker.mjs]
6. Contrôle (étendu)   : verifyExport + planche d'images, écart A/V, gels, première/dernière image, sonie
clients/<id>/          : direction-artistique.json (palette, polices, LUT, musique, styles de sous-titres)
                         + SKILL.md (ton, règles éditoriales, interdits) lus par Claude à l'étape 2
```
Règle : Claude décide (fichier `decisions.json`), le moteur exécute toujours de la même façon (déterministe).

## E. À fournir
1. **La vidéo de référence** (coupes, cadrage, sous-titres) : fichier introuvable sur le disque.
2. Une ou plusieurs vidéos brutes de test **non sensibles**, idéalement 2 à 3 prises pour tester l'assemblage.
3. Un brief type (objectif, public, ton, durée cible, plateforme).
4. Pour un premier client : palette, polices (fichiers + licence), logo (SVG), LUT(s) `.cube`, musiques et SFX avec
   licence.
5. Les B-rolls prioritaires à créer (3 à 5 types d'explication fréquents : chiffre clé, étapes, comparaison
   avant/après, citation, schéma de processus…) et, si possible, des exemples visuels.
6. Décision sur la mémoire (rendu à 1 onglet, fermeture des applications pendant les exports).

## F. Plan progressif
1. **Montage test de bout en bout, 1 vidéo, sans nouvelle fonction** : décisions écrites dans un fichier, appliquées
   par le moteur actuel, exportées et contrôlées. Critère : MP4 conforme + planche validée par vous. Dépend de E1–E3.
2. Schéma `decisions.json` + point d'entrée dossier/brief (lecture seule du moteur existant). Critère : même MP4 que
   l'étape 1 produit à partir du dossier.
3. Direction artistique client sur disque (`clients/<id>/`). Critère : deux clients → deux habillages sans code.
4. Trois premiers B-rolls « beats » verticaux tirés des gabarits Prompt Motion, validés image par image.
5. Plusieurs vidéos brutes par montage. 6. Contrôle qualité visuel automatisé. 7. Élargir la bibliothèque de B-rolls.
