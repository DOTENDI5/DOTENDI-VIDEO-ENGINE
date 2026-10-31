---
name: dr-son-musique
description: Son d'une production DR STUDIO dans DOTENDI — voix, musique de fond obligatoire (fichier fourni, licence), ducking, fondus, SFX selon le profil, normalisation de sonie et vérification à l'écoute. À utiliser à l'étape 6 de la procédure et au contrôle sonore.
---

# Son, musique et SFX

**Entrées** : `profil.son`, `<P>/musique/` (fichier + licence), `studio/inventaire/INVENTAIRE-RESSOURCES.md`.
**Sorties** : réglages `music.*`, `sfx.*`, `audio.*` ; tableau « Sources sonores » du journal. Détails techniques
FFmpeg : skill `dotendi-ffmpeg-audio` ; choix dans la bibliothèque : skill `asset-intelligence`.

## Musique (obligatoire sauf `son.musique.obligatoire: false`)
1. Fichier fourni dans `<P>/musique/` avec sa licence. **Ne jamais inventer un fichier** ; aucune musique adaptée →
   bloquer et demander. Le moteur ne l'exige pas (musique désactivée par défaut) : c'est à ce skill de le faire.
2. Pour l'utiliser dans le logiciel : importer le fichier dans le projet (panneau Musique) ; une musique de la
   bibliothèque (`assets/music/...`) n'est permise que si sa licence est confirmée (inventaire : « à vérifier »).
3. Réglages : `music.enabled` true, `volume` (profil ou mesure : le panneau propose un volume calculé depuis la sonie
   de la voix et de la musique), `ducking` true, `duckLevel` ≈ 0,35, fondus selon le profil.
4. Écouter l'aperçu : premières secondes, une phrase longue, un moment fort, la fin.

## SFX
- **Catalogue des rôles sonores** (25/10) : `public/assets/sfx-roles.json`, régénéré par
  `node --no-warnings scripts/build-sfx-roles.ts` après `npm run catalog`. Chaque fichier a une fonction (impact,
  accent, whoosh-court, whoosh-long, zoom, pop, révélation, riser, ambiance), un gain qui ramène sa crête à −3 dBFS, la
  position de son transitoire et une durée utile avec fondu. Les fichiers inaudibles ou hors sujet sont exclus avec la
  raison (table `ROLE_RULES` de `src/library/sfx-roles.ts` : l'éditer pour classer un nouveau son ; sons NON écoutés).
- Événements sonorisés automatiquement : entrée d'insert (transition), chaque élément d'une scène (pop), départ
  (whoosh), retour à la facecam (whoosh discret), zoom punchline visible (swoosh + impact, un impact au plus toutes les
  8 s, fichiers alternés), carte de fin (riser qui aboutit sur la révélation du logo, puis accent de révélation). Le
  transitoire de chaque fichier est placé SUR l'image. Niveaux par rôle : `SFX_LEVELS` (`src/editor/sfx.ts`).
- Nappe d'ambiance sous les scènes plein écran : `sfx.ambianceUnderScenes` (désactivée par défaut ; à écouter).
- **Vérifier dans le MP4** (sans écoute) : `node --no-warnings scripts/studio-sfx-verif.ts <id> "<MP4>"` — présence
  (corrélation), synchronisation (ms) et niveau par rapport à la voix de chaque SFX. Ne remplace pas l'écoute.
- Catégories autorisées (`profil.son.sfx.categoriesAutorisees`) → `sfx.categories` ; plafond → `sfx.maxPerMinute`.
- Licences : sons racine « inconnue », Mixkit « à vérifier » (inventaire). Pas de remplacement sans accord.

## Sonie
`audio.normalize` true, `audio.targetLufs` = `son.lufsCible` (−14 pour les réseaux), crête −1,5 dBTP. Mesure finale
au contrôle qualité (loudnorm summary sur le MP4).

## Critères de réussite
- Voix intelligible partout ; musique audible sans gêner ; SFX sur une action visible ; sonie dans la cible ± 1 LU.

## Erreurs à éviter
- Déclarer la musique intégrée sans l'avoir entendue ; laisser `music.enabled` false.
- SFX sur une syllabe importante ; même impact répété à chaque mot-clé (constaté sur VIDEO 16).
- Supposer que le mix sort en pistes séparées : le logiciel exporte une seule piste mixée.


## Consigne de l'utilisateur du 26/10/2026 (prime sur les points contraires ci-dessus)
- **Musique de fond : l'utiliser.** Prendre d'abord la bibliothèque (`assets/music/...`, Mixkit : l'utilisateur a
  confirmé le 26/10 que leur licence permet l'usage), puis Pixabay si rien ne convient à l'ambiance et au sujet. Après
  téléchargement tiers, enregistrer le fichier et son registre dans la bibliothèque (`asset-intelligence` § 7).
- **Réclamations de droits** : l'utilisateur indique que, pour des vidéos de moins de 40 s, il n'y a pas de risque de
  réclamation. Cette règle n'est pas vérifiée par une source officielle (la page de licence Pixabay ne parle pas de
  Content ID) : la noter dans le journal comme « affirmation de l'utilisateur » et garder la page de licence de chaque
  morceau.
- **Équilibre du mixage** : musique sous la voix (ducking actif, `duckLevel` ≈ 0,35, départ à 12 dB sous la voix selon
  `asset-intelligence` § 4), jamais devant les SFX. Les SFX doivent **se sentir** : les remonter nettement par rapport à
  la musique sans toucher à l'intelligibilité de la voix ; mesurer avec `studio-sfx-verif.ts` (niveau de chaque SFX par
  rapport à la voix) et le dire. Ne pas affirmer qu'ils sont audibles tant que ce n'est pas mesuré ; l'écoute finale reste
  à l'utilisateur.
- **Choix** : ambiance cohérente avec le sujet (pas de musique joyeuse sur un propos grave), durée ≥ durée de la vidéo
  ou boucle propre, fondu d'entrée/sortie. Indiquer fichier, source, licence et page d'origine dans le journal.
- **Bibliothèque d'abord** : les sons de la bibliothèque (80 effets classés dont 60 Superforce/EarnEdits, licence à confirmer : skill dr-superforce, rôles dans `sfx-roles.json`, nappes d'ambiance)
  doivent être exploités avant toute recherche externe ; `sfx.ambianceUnderScenes` peut être activé sous les scènes
  plein écran si l'écoute confirme que cela sert le propos.
