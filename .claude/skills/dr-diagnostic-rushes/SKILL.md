---
name: dr-diagnostic-rushes
description: Analyser les rushes d'une production DR STUDIO avant le montage — mesures ffprobe (format, durée, fps, rotation, son), sonie de la voix, planche d'images, défauts de cadrage ou de son — et consigner les résultats au journal. À utiliser à l'étape 2 de la procédure standard, avant tout import dans DOTENDI.
---

# Diagnostic des rushes

**Entrées** : fichiers de `workspace/productions/<production>/rushes/`. **Sortie** : tableau « Rushes » du journal
+ planches dans `controle/`. Commandes exactes : `studio/PROCEDURE-STANDARD.md` étape 2 (testées le 23/10).

## Procédure
1. `ffprobe` sur chaque fichier : largeur × hauteur, `r_frame_rate`, durée, codec, présence et format du son.
   Rotation : si la vidéo est enregistrée tournée (téléphone), le noter — DOTENDI en tient compte à l'import.
2. Sonie (`loudnorm=print_format=summary`) : intégrée et crête vraie. Repères : voix < −30 LUFS = très faible ;
   crête > −0,5 dBTP = risque de saturation déjà présente dans la source.
3. Planche 1 image/s : visage (visible, coupé, bord du cadre), lumière, fond, texte à l'écran, changements de plan.
4. Écouter le début, le milieu et la fin : bruit de fond, écho, coupures, souffle de micro.
5. Choisir le rush principal et justifier (journal).

## Critères de réussite
- Chaque valeur du tableau vient d'une mesure, pas d'une supposition.
- Les défauts qui changent le montage sont signalés : fps variable, résolution inférieure à la sortie, visage hors
  cadre, son saturé, musique déjà présente dans le rush.

## Erreurs à éviter
- Utiliser un ancien rush de test (ex. VIDEO 16) comme source d'une nouvelle production.
- Lancer une mesure lourde pendant une transcription ou un export.
- Envoyer un rush à un service en ligne pour l'analyser : tout reste local.
