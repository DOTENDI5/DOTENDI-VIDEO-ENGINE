---
name: dr-motion-inserts
description: Créer les inserts visuels (B-roll explicatif, animation, visualisation) d'une production DR STUDIO à partir du catalogue Prompt Motion (studio/prompts-motion/CATALOGUE.md) et des scènes DOTENDI, calés sur les mots du discours. À utiliser à l'étape 5 de la procédure, jamais pour remplacer un insert par une vidéo stock générique.
---

# Inserts Prompt Motion

**Entrées** : phrases à illustrer (brief + transcription), `profil.motion` (prompts autorisés, intensité, notes),
`studio/prompts-motion/CATALOGUE.md`. **Sorties** : scènes dans `graphics.scenes`, tableau « Inserts » du journal.

**Avant ce skill** : la sélection (quels passages animer, quel prompt et pourquoi) se fait avec l'instruction
`studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md`, qui produit `<P>/selection-inserts.md`. Ce skill
réalise ensuite les inserts de ce plan (adaptation puis exécution).

## Procédure (pour chaque insert)
1. **Idée** : une phrase précise du discours → une idée visuelle (énumération, chiffre, contraste avant/après, lieu,
   étapes, appel à l'action). Pas d'insert sans idée.
2. **Prompt** : choisir dans `profil.motion.promptsAutorises` (liste vide = proposer à l'utilisateur, pas imposer).
   Lire son statut dans le catalogue : seul ce qui est « intégré » est réalisable sans développement.
3. **Scène DOTENDI** : `titre`, `motCle`, `phrase`, `chiffre`, `etapes`, `carte`, `nom`, ou scènes signature
   `murCartes` (adaptation CSS 3D de pm-02), `pageProfil`, `manifeste`, `chrono`. Attention : les scènes signature
   contiennent des textes propres à VIDEO 16 écrits en dur (« il cherche… », PUBLICATIONS / PHOTO DE PROFIL /
   WHATSAPP, « secondes ») — ne les utiliser que si ces textes conviennent, sinon le noter comme développement à faire.
4. **Calage** : `fromWordId` / `toWordId` = mots exacts ; `itemWordIds` = mot de chaque élément (apparition sur le mot).
5. **Contrôle** : plan (commande de l'étape 4 de la procédure) puis images fixes dans l'aperçu (entrée, chaque
   élément, sortie). Texte lisible ≥ 1 s ; couleurs et polices du profil.
6. Journal : prompt utilisé, ce qui est repris, ce qui est abandonné (WebGL, curseur, interface réelle…).

## Hors portée sans développement (le dire, ne pas simuler)
Interface réelle reconstruite, curseur qui clique, capture de site, three.js/WebGL, 60 i/s, API d'images payante.
Les films autonomes (`/motion` : sting, showreel) ne sont pas des inserts de montage : exportés à part si demandés.

## Critères de réussite
- Chaque insert illustre une idée précise, au bon mot, dans la direction artistique du client.

## Erreurs à éviter
- Présenter un prompt « documenté » comme fonctionnel ; affirmer qu'un insert est validé sans image de contrôle.
- Utiliser un B-roll stock générique à la place d'un insert illustratif.
- Trop d'inserts : le visage du client doit rester présent (la vidéo VIDEO 16 était à ~50 % d'inserts, jugé élevé).
