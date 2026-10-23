---
name: dr-sous-titres
description: Sous-titres d'une production DR STUDIO — transcription relue mot à mot, choix du style DOTENDI selon le profil, mots-clés, lisibilité téléphone, zone sûre, émojis (règles et limites actuelles du moteur). À utiliser à l'étape 3–4 de la procédure et au contrôle des sous-titres.
---

# Sous-titres

**Entrées** : transcription du projet, `profil.sousTitres`, `profil.emojis`, brief (noms propres, mots-clés).
**Sorties** : réglages `captions.*`, transcription corrigée, entrée au journal (style, taille, mots-clés, mots douteux).

## Procédure
1. **Transcription** : renseigner les noms propres avant de transcrire ; relire chaque mot dans l'éditeur et corriger.
   Un mot incertain (même entendu deux fois par Whisper) est listé au journal et confirmé par le client.
2. **Style** (`captions.style`) selon le profil ; styles existants : `simple`, `motParMot`, `karaoke`, `motsCles`,
   `bandeau`, `anime`, `createur`, `editorial` (petits mots, mot-clé géant en police d'accent, suite en italique).
3. **Mots-clés** : `captions.keywords` = `profil.sousTitres.motsCles` + mots du brief ; 1 par page au plus, sur les mots
   qui portent le sens (bénéfice, chiffre, action), jamais un mot-outil.
4. **Lisibilité** : `maxWordsPerPage` 2–4 pour un format vertical rythmé ; taille ≥ `tailleMinPx` ; `positionY` dans
   la zone sûre (le moteur la borne) ; contraste vérifié sur image fixe à l'endroit le plus clair de la vidéo.
5. **Lumière** : `lumiere` douce/forte → `captions.glow` ≈ 0,2 / 0,55 (+ `gloss`) pour les styles classiques.
   Le style `editorial` **ignore** `glow`/`gloss` (moteur au 23/10) : ne pas promettre d'effet lumineux avec lui.
6. Contrôle : aperçu image par image sur 3 pages au moins (début, mot-clé, fin) + lecture complète à vitesse normale.

## Émojis (état réel au 23/10)
- Le moteur **n'affiche pas** d'émojis dans les sous-titres. Seul l'effet « Émoji animé » (panneau Effets) en place un
  à un instant donné, en texte, avec la police système (Segoe UI Emoji) : rendu dans le MP4 **non vérifié**.
- Si `profil.emojis.actives` : proposer au plus `maxParMinute` émojis via cet effet, uniquement sur un mot de sens
  (`correspondances`), jamais dans `interdits` ; vérifier sur une image extraite du MP4 exporté ; sinon renoncer
  (repli = pas d'émoji) et l'écrire au journal. Aucun téléchargement de jeu d'émojis sans accord de l'utilisateur.

## Critères de réussite
- Zéro faute de transcription connue ; synchro mot à mot ; lisible sur téléphone ; jamais sous une scène plein écran.

## Erreurs à éviter
- `uppercase` laissé à `true` par un preset alors que le profil veut des minuscules.
- Des sous-titres qui répètent le texte d'une scène (le moteur les masque pour les scènes signature et les doublons
  si `graphics.dedupeCaptions`).
