# DOTENDI / DR STUDIO — audit opérationnel du 20/10/2026

Branche `perf/video-rendu-media`. Dernier commit `d096524` (Motion Library, sting, showreel, commités avec accord).
Les corrections de cet audit ne sont **pas commitées** (liste au § I). Un dossier `carousel-dotendi/` non suivi est
apparu pendant la session : il n'est pas de cet audit et n'a pas été touché.

Légende des preuves : **[T]** test automatique, **[E]** export réel par l'application et fichier inspecté,
**[V]** inspection visuelle d'images, **[M]** mesure (FFmpeg, chronomètre, mémoire). Sans mention : non vérifié.

## A. État général et architecture réelle
- Environnement mesuré : Windows 10, i5-7200U, **7,9 Go de RAM** (les commentaires du code disaient 16 Go :
  corrigés), Node 24.21, npm 11.19, Next 16.3.3, React 19.3, Remotion 4.0.526, FFmpeg 9.0.1 (libx264, AAC),
  whisper.cpp `main.exe` + modèles medium (complet, q8_0, q5_0), modèle de visage YuNet. Tous détectés par
  `/api/editor/tools` [M].
- Parcours : interface Next (`/editor`) → routes `/api/editor/...` → file de tâches (une tâche lourde à la fois) →
  FFmpeg (silences, sonie), whisper.cpp (transcription), worker Remotion séparé (`scripts/render-worker.mjs`) pour
  l'export. Un seul plan de montage (`buildEditPlan`) sert à l'aperçu (Player) et au rendu.
- Motion Library (`/motion`) : références archivées, un preset paramétrable, deux prototypes exportables.

## B. Fonctionnalités opérationnelles (avec preuves)
| Fonction | Preuve |
|---|---|
| Démarrage, pages `/`, `/editor`, `/motion`, `/library` (HTTP 200 ; 1re compilation de `/` : 26 s) | [M] |
| Import d'une vidéo (route utilisée par l'interface) | [E] projet `20261020-1117-7f36eb` |
| Détection des silences (17 silences en 0,5 s), modes Prudent (0 coupe) / Dynamique (7 coupes, −5 %) | [E][M] |
| Transcription locale whisper.cpp (79 mots, 221 s pour 30,6 s d'audio, mode rapide) | [E][M] |
| Sous-titres karaoké dans la zone sûre, mot prononcé surligné | [E][V] |
| Scène graphique « Énumération » insérée depuis la bibliothèque, éléments révélés sur la parole | [E][V][T] |
| Export final MP4 par le bouton : 1080×1920, 30 i/s, 868 images, 28,93 s, H.264 + AAC, vérification interne OK | [E][M] |
| Limiteur anti-saturation automatique (crête −0,27 → −1,79 dBTP) | [E][M] |
| Synchronisation son/image de l'export : **+5 ms** (avant correction : +42,6 ms) | [E][M] |
| Fichiers temporaires : brut `.mov` supprimé, liste des dossiers Remotion restants vide | [M] |
| Export Motion Library par le bouton de `/motion` : sting (60 s), showreel avec flou tmix (280 s) | [E] |
| Annuler / rétablir, coupes manuelles, timeline, profils, palettes, B-roll : couverts par leurs tests | [T] seulement |

## C. Partiellement opérationnel / limites
- **Transcription** : erreurs typiques du mode rapide (« Le SUE DOTENDI », « stratégie littoriale », « création de
  concurrents », « rentrer à viser ») ; correction manuelle possible dans l'interface. Durée réelle 221 s pour une
  estimation de 129 s (cause non confirmée ; mémoire libre ~2 Go à ce moment).
- **Scènes graphiques** : aucune n'est proposée automatiquement après la transcription (choix assumé : « rien n'est
  ajouté sans votre accord ») ; l'utilisateur doit les insérer depuis la bibliothèque.
- **Mise en page des scènes plein écran** : quand une page de sous-titres chevauche le début d'une scène, la zone
  réservée aux sous-titres est gardée pendant toute la scène : la composition reste dans la moitié haute.
- **Fondu d'ouverture au noir** (réglage du profil) : la première image exportée est noire (mauvaise miniature sur
  les réseaux). Réglage, pas défaut ; à décider.
- Catégories B-roll « Produit & 3D » et « UI & technologie » marquées « bientôt ».

## D. Erreurs confirmées, causes, corrections, résultats
| # | Symptôme | Cause confirmée | Correction | Résultat |
|---|---|---|---|---|
| 1 | Son en retard de 40–43 ms sur l'image dans **tous** les exports | Remotion encode l'AAC en ADTS (`compress-audio.js`, `-f adts`) : le préambule de l'encodeur n'est pas signalé dans le MP4 (mesuré : WAV Remotion 0 ms, AAC Remotion +43 ms, AAC FFmpeg 0 ms) | Rendu brut `.mov` à audio PCM (`audioCodec: "pcm-16"`, option du worker, AAC par défaut inchangé), puis AAC encodé par FFmpeg (`encodeAudioAac`) ; `tmix` encode aussi l'AAC | [E][M] montage +5 ms ; Motion Library 0 ms ; durées audio exactes (12,000 s au lieu de 12,053 s) |
| 2 | « Phrase ciblée (coupée du montage) » sur une phrase conservée ; « Aperçu » des modèles désactivé ; clic sur un mot : « Ce passage a été coupé » | Début approximatif du mot (Whisper : 17,48 s) dans la marge d'un silence coupé (17,29–17,69 s) ; `srcToEdit(début)` déclarait toute la phrase coupée | `srcToEditForward(début, fin)` : premier instant conservé de l'intervalle (bibliothèque B-roll, clic sur un mot) | [T] cas réel ; [V] interface : « Phrase ciblée (0:16.6) » |
| 3 | Énumération « J'analyse, j'identifie…, je construis… et je mesure… » non reconnue | Règle limitée au même premier mot ou aux déterminants ; « et » non découpé | Pronoms sujets (je/j', tu, nous…) acceptés ; « et/puis » + pronom ouvre une proposition ; « et » retiré de l'élément | [T] ; [V] 4 éléments justes |
| 4 | Timeline « 6 coupes », panneau « 7 coupes » | Coupe finale (silence jusqu'à la fin) non représentée dans la timeline | Coupes de début et de fin affichées et restaurables | [T] |
| 5 | Scène d'énumération petite, en haut, sans hiérarchie (aspect diapositive) | Gabarit générique des listes | Mise en page dédiée : texte sous masque, élément en cours au premier plan, rail de progression, grand numéro en contour, deux lignes par élément | [V][E] |
| 6 | Libellé « q5_0 s'il est installé » alors que q8_0 est utilisé au-delà de 10 s | Texte non mis à jour après le choix q8_0 | Libellé exact | — |
| 7 | Flash à l'image 159 du sting (session précédente) | Voile 0,9 + flash 0,85 + flou 24 px | Voile plafonné 0,45 / 0,35, flou 10 px | [T][V][E] (export 20261020-010706, revalidé 11:55 : même image, PSNR 71 dB) |

## E. Défauts encore présents et tests non effectués
- **Mémoire** : pendant l'export (2 onglets Chrome), mémoire libre tombée à **372 Mo** puis 490 Mo [M]. Risque
  d'échec ou de swap sur une vidéo longue. Non testé : vidéo > 1 min, concurrence 1.
- Fondu d'ouverture au noir (§ C) ; zone des sous-titres réservée pendant toute la scène (§ C).
- 11 dossiers `remotion-v*` dans le dossier temporaire Windows, probablement laissés par les scripts de contrôle
  d'images (hypothèse) : non supprimés.
- **Non testés dans ce parcours** : débruitage, étalonnage, détection du visage, musique et ducking, écoute des SFX,
  coupes manuelles et annuler/rétablir *dans l'interface* (testés seulement en unitaire), fluidité de lecture de
  l'aperçu (non mesurée), B-roll vidéo, animations Lottie, export de l'aperçu rapide 50 %.
- Prompt Motion (https://prompt-motion.com/) : non consulté dans cette session ; seuls les prompts archivés du
  document fourni servent de référence.

## F. Parcours complet (vidéo de 30,6 s, projet `20261020-1117-7f36eb`)
Démarrage ✓ → import ✓ → silences ✓ → transcription ✓ (erreurs de mots) → coupes ✓ → sous-titres ✓ → scène
graphique ✓ (insertion manuelle) → aperçu (lecteur présent, fluidité non mesurée) → export final ✓
(`workspace/exports/E2E audit 2026-10-20 - montage (2).mp4`, 231 s) → vérification ✓ (durée, format, image, son,
synchronisation). Aucun script de démonstration : import par la route de l'interface (le sélecteur de fichiers
Windows n'est pas pilotable), tout le reste par l'interface.

## G. Qualité visuelle par rapport à la référence premium
- **Référence** : la « vidéo de présentation animée appréciée dans l'interface » n'est pas nommée. Candidats trouvés :
  `StingProduit` et `ShowreelBoucle` (`/motion`), `DrStudioFinal` et le gabarit `MyComp` (page `/`),
  `DrStudioIntro` (aucune page). La vidéo du projet « Présentation DOTENDI été » est un tournage face caméra, pas une
  animation. **Hypothèse retenue** : le sting (seule présentation animée de ce niveau, validation demandée ensuite).
  `DrStudioFinal` et `DrStudioIntro` sont nettement en dessous (écrans vides, logo quasi immobile).
- **Montage automatique** : sous-titres et énumération repensée corrects ; l'ensemble reste en dessous du sting :
  pas de transitions de plan travaillées, scènes moins composées, première image noire, scène confinée en haut.
- **Prototypes** : sting et showreel au niveau visé (mouvements exponentiels, flous, verre, morphing, 3D, rythme).

## H. Matériel et performance
Transcription 7,2 s de calcul par seconde d'audio ; export du montage ~8 s par seconde de vidéo (1080×1920) ;
sting 12 s : 60 s ; showreel 15 s en sous-images : 280 s. Mémoire libre au plus bas : 0,37 Go. WebGL, rendus
parallèles et 60 i/s généralisé : non réalistes sur cette machine.

## I. Fichiers modifiés (non commités) et raisons
- `scripts/render-worker.mjs` : option `audioCodec` (AAC par défaut) — correction 1.
- `src/server/render.ts`, `src/server/pipeline.ts`, `src/server/media.ts` (`encodeAudioAac`),
  `src/server/motion-export.ts`, `src/motion/fx/tmix.ts` — correction 1 ; commentaires de RAM corrigés.
- `src/server/jobs.ts` — commentaire de RAM.
- `src/editor/timeline.ts` (`srcToEditForward`), `src/components/editor/BrollLibrary.tsx`, `Workspace.tsx`,
  `Panels.tsx` — correction 2.
- `src/editor/broll-library.ts` — correction 3. `src/editor/timeline-view.ts` — correction 4.
- `src/remotion/AutoEdit/Scenes.tsx` (`SpokenList`) — correction 5. `src/editor/transcription-mode.ts` — correction 6.
- Tests : `timeline-forward.test.ts` (nouveau), `enumeration.test.ts`, `timeline-view.test.ts`,
  `showreel-boucle.test.ts`.

## J. Résultats
- Tests automatiques : **428 exécutés, 428 réussis** ; `npm run typecheck` : 0 erreur ; `npm run lint` : aucun problème.
- Exports réels : montage ×2 (le 2e après toutes les corrections), sting ×1 (après la correction audio).
- Validations visuelles : planches dans `workspace/qa/e2e-audit-2026-10-20/` et
  `workspace/qa/references-candidates-2026-10-20/`.

## K. Ce qui peut se faire, et ce qui ne le peut pas
- **Maintenant** : commit de ces corrections ; vidéo longue (2–3 min) pour mesurer la mémoire ; tests interface des
  coupes manuelles et d'annuler/rétablir ; aperçu : mesure de fluidité.
- **Décision de l'utilisateur** : référence premium exacte (§ G) ; fondu d'ouverture par défaut ; scènes proposées
  automatiquement ou non ; concurrence de rendu 1 (plus lent, plus sûr) ou 2.
- **Services externes** : aucun nécessaire pour le parcours ; Prompt Motion seulement si consultation autorisée.
- **Non réaliste ici** : WebGL/3D temps réel, 60 i/s sur tous les exports, rendus parallèles.

## L. Plan priorisé
1. **Commit des corrections** — critère : 428 tests verts, exports reproduits. Dépend : accord.
2. **Stabilité mémoire** — export d'une vidéo de 2–3 min, mémoire suivie ; si < 0,5 Go, concurrence 1 quand la RAM
   totale < 12 Go. Critère : export réussi sans swap marqué.
3. **Zone des scènes** — ne réserver la bande des sous-titres qu'aux instants où ils sont visibles. Critère : énumération
   centrée dans l'écran sur le projet d'audit ([V]).
4. **Transitions de plan au niveau du sting** (entrées/sorties de scènes, coupes rythmées). Critère : comparaison
   image par image avec le sting, validée par l'utilisateur.
5. **Adapter les références** une par une à partir du standard validé (sting, showreel), jamais en série.

## Annexe — état de la Motion Library
| Élément | Référence documentaire | Prototype prévisualisable | Paramétrable | Exportable par l'application | Validé (export + inspection) |
|---|---|---|---|---|---|
| Références 1–10 (prompts archivés, SHA vérifiés) | oui | — | — | — | — |
| Preset « Recette en étapes » | — (maison) | oui (`/motion`) | oui | **non** (composition `MotionPreset` acceptée par le worker, mais aucun bouton d'export) | rendu de contrôle seulement (18/10) |
| Prototype « Sting produit » (réf. 3) | réf. 3 | oui | non (textes par défaut) | oui (bouton `/motion`) | **oui** (20/10, 01:07 et 11:55) |
| Prototype « Showreel en boucle » (réf. 1) | réf. 1 | oui | non | oui (bouton, flou tmix) | **oui** (20/10, 01:37) ; son revalidé par mesure sur le chemin tmix |
Le worker accepte une liste fermée (`AutoEdit` par défaut, `MotionPreset`, `StingProduit`, `ShowreelBoucleSousImages`).
