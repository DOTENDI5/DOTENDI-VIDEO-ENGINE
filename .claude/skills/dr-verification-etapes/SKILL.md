---
name: dr-verification-etapes
description: Use before delivering or announcing any DR STUDIO montage video as finished, and after each re-render, to audit every pipeline step with evidence and fix omissions.
---

# Vérification étape par étape avant livraison

Principe : **aucune étape n'est « faite » sans preuve fraîche.** Lire `studio/etapes/10-verification-deploiement.md` et repasser les étapes 1 à 9 (`studio/etapes/01…09`).

## Boucle
1. Pour chaque étape : relire ses règles, produire la preuve (commande, mesure, image extraite du MP4 final).
2. Case non prouvée ou règle violée → corriger → réexporter sous un nouveau nom → revérifier l'étape touchée **et** les suivantes.
3. Maximum 3 boucles automatiques ; ensuite demander à l'utilisateur.

## Preuves minimales
- ffprobe : 1080×1920, 30 i/s, durée ≤ rush, audio présent.
- Planche du MP4 final (1 i/s) + images autour de chaque coupe, zoom, scène, B-roll.
- Sous-titres : ≤ 2 lignes, lisibles sur chaque fond, jamais coupés.
- Motion : scène signature différente des autres vidéos du lot ; 1re image non vide.
- B-rolls : chacun compris en 1 s, crop 9:16 net.
- Son : loudnorm, crête ≤ −1,5 dBTP, `studio-sfx-verif`, musique présente du début à la fin.
- Nom unique, plan JSON présent, anciennes versions intactes.

## Rapport final (toujours)
Vérifié (avec preuve) / non vérifié (écoute humaine, droits, mots douteux) / défauts restants / versions obsolètes. Interdit : « parfait » ou « validé » pour le son sans écoute humaine.

## Red flags
« Ça devrait être bon » ; vérifier le plan au lieu du MP4 ; juger sur un seul cadre ; sauter une étape « évidente » ; enchaîner la vidéo suivante sans validation.
