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


## Variété et B-roll (consigne de l'utilisateur, 26/10/2026)
- **Ne pas tout faire en cartes.** Appliquer les § 10 et 11 de `studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md` :
  cartes ≤ 1/3 des inserts, jamais deux de suite, au moins 2 types visuels par vidéo (3 au-delà de 25 s), test de poids.
  Choisir la scène signature qui correspond à l'idée (`depart`, `murCartes`, `manifeste`, `filConducteur`, `pageProfil`,
  `chrono`, `etapes`) avant de retomber sur `phrase` ou `titre`. Les prompts 9, 10, 11, 14, 15, 16, 17 sont éligibles :
  se référer à leur famille réelle et signaler « développement nécessaire » quand la technique n'existe pas.
- **B-roll = complément d'un insert, pas son remplaçant.** Le B-roll montre le concret (lieu, geste, objet, ambiance) ;
  l'insert animé structure l'idée (liste, départ, contraste). Les deux peuvent se suivre, jamais être la même chose.
- **Où chercher, dans cet ordre** : (1) bibliothèque locale (`asset-catalog.json`, `verifiedSubjects`, tags) ; (2) sources
  tierces libres de droit (Pixabay en priorité : images et vidéos) ; (3) rien d'adapté → facecam seule.
- **Après tout téléchargement tiers** : enregistrer le fichier dans la bibliothèque et l'inscrire au registre (voir
  `asset-intelligence` § 7), pour le retrouver sur un sujet voisin ; ne jamais re-télécharger ce qui existe déjà.
- **Mise en œuvre dans le logiciel** : `brolls[]` du projet (`mode` : `pleinEcran`, `incrustation` ou `fenetre` ;
  `linkedWordId` pour suivre les coupes ; `corner` pour ne pas couvrir le visage ; `keepAudio` false). Un clip de la
  bibliothèque se référence par `{kind:"builtin", path}`, un fichier téléchargé importé dans le projet (`saveAsset`,
  kind `broll`) ou placé dans la bibliothèque. Vérifier par image fixe que le visage n'est pas masqué sans raison.
- **Orientation** : la sortie est 9:16 ; un clip 16:9 en `pleinEcran` est recadré (`fit: cover`). Contrôler le cadrage.
- Au plus un B-roll toutes les 6 s environ, jamais le même clip à moins de 20 s (règles de `asset-intelligence`).
