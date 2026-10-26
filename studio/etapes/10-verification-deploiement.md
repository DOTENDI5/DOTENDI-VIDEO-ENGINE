# Étape 10 — Vérification finale et déploiement

Appliquer le skill `dr-verification-etapes` : repasser sur CHAQUE étape 1 à 9 avec une preuve, corriger, puis livrer.

| Étape | Preuve exigée |
|---|---|
| 1 Brief/rush | mesures ffprobe + planche regardée |
| 2 Transcription | liste des mots douteux + corrections consignées |
| 3 Silences | plan : coupes, durée ≤ rush ; images autour des coupes |
| 4 Zooms | images début/fin de chaque zoom, visage entier |
| 5 Sous-titres | images : ≤ 2 lignes, lisibles sur chaque fond, zone sûre |
| 6 Motion | scène différente des autres vidéos du lot ; 1re image de scène non vide |
| 7 B-rolls | chaque B-roll compris en 1 s ; crop 9:16 vérifié |
| 8 Son | loudnorm, pic ≤ −1,5 dBTP, studio-sfx-verif, musique présente |
| 9 Export | ffprobe 1080×1920/30, nom unique, plan JSON |

Règles :
1. Chaque case non prouvée = non faite → on la fait ou on la déclare « non faite ».
2. Au plus 3 boucles de correction automatiques ; ensuite on demande à l'utilisateur.
3. Rapport final : ce qui est vérifié (preuve), ce qui ne l'est pas (écoute humaine, droits), versions obsolètes.
4. Livraison : dossier final + RAPPORT-MONTAGE.md mis à jour.
5. Demander validation avant d'enchaîner la vidéo suivante d'un lot.

## À éviter
- Dire « vérifié » sans preuve. Livrer avec une case ouverte non signalée.
