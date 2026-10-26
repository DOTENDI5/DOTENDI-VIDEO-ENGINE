# Étape 9 — Rendu et export

1. Dernier contrôle du plan (sans rendu) : durée ≤ rush, avertissements traités, musique présente.
2. Un rendu à la fois ; fermer les applications lourdes ; ne pas mettre en veille.
3. Export 1080×1920, 30 i/s, H.264 + AAC, nom explicite `VIDEO NN - <titre> DR STUDIO` ; jamais d'écrasement.
4. Le plan JSON est enregistré à côté du MP4 ; le conserver.
5. ffprobe du MP4 : dimensions, fps, durée, codecs, présence audio.
6. Livrer dans le dossier final ; ne pas toucher aux versions précédentes (v2, v3…).
7. Si un défaut est trouvé : corriger, réexporter sous un nouveau nom, signaler les versions obsolètes sans les supprimer.

## À éviter
- Exporter avec un avertissement ignoré. Deux rendus en parallèle. Remplacer un fichier existant.

## Étape suivante → `10-verification-deploiement.md`
