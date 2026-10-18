# Validation de la branche `perf/video-rendu-media` (commit 54247a0)

But : vérifier sur un projet réel plus long, avec des coupes, que le décodage par Chrome (`<Video>` de
`@remotion/media`) donne le même résultat que la référence (`<OffthreadVideo>`), avant toute fusion.

## Méthode
- Projet réel : « VIDEO 23 » (dossier DR STUDIO, 49,2 s, H.264 1080×1920, yuv420p, BT.709),
  importé par l'éditeur, mode « Dynamique », silences détectés, transcription « Rapide ».
- Deux rendus FINAUX du **même plan** par la fonction de production `renderPlan` (mêmes réglages
  d'export) : A = chemin actuel (Chrome) ; B = référence, forcée en retirant seulement les métadonnées de
  couleur du plan (cas déjà renvoyé par `browserDecodableSource` vers `<OffthreadVideo>`). Aucun code modifié.
- Comparaison : durées et nombre d'images (ffprobe), PSNR image par image (ffmpeg `psnr`), audio
  A−B en fenêtres de 0,25 s, décalage par intercorrélation à 48 kHz avec interpolation.
  Scripts : dossier de travail de la session (`valid-perf/`), à recréer si besoin.

## Résultats (18/10/2026) — essai 1 : 4 coupes, 48,2 s
| Mesure | A (Chrome) | B (référence) |
|---|---|---|
| Durée / images / audio | 48,213 s / 1445 / 48,213 s | 48,213 s / 1445 / 48,213 s |
| Temps de rendu | 432,7 s (bundle reconstruit compris) | 703,6 s |
| PSNR A/B | moyenne 44,2 dB, minimum 43,5 dB, 0 image sous 35 dB, rien d'anormal aux 4 coupes | — |
| Audio | identique (résidu −33 à −38 dB après alignement) ; décalage 0 avant la 2e coupe, puis 0,06 à 0,42 ms après certaines coupes : inaudible (< 1/80 d'image) | — |
| Synchronisation avec la source | même décalage constant pour A et B (−42 à −57 ms, mesuré à 8 kHz, préexistant) | idem |

Piège de mesure : à 8 kHz, un décalage de 0,4 ms donnait un résidu trompeur (−3,2 dB) ; la mesure à
48 kHz avec interpolation montre que le contenu est identique.

## Reste à faire avant fusion
- **Essai 2 (stress)** : même vidéo, 18 coupes (seuil de silence 0,15 s, en mémoire seulement),
  même comparaison. Annulé le 18/10 (consigne : pas de rendu complet pendant l'audit), à relancer en phase F.
- Le décalage constant de −42 à −57 ms entre l'audio exporté et la source (A comme B) est à examiner
  séparément : préexistant, non introduit par la branche.
