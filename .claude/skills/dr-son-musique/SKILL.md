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
- Catégories autorisées (`profil.son.sfx.categoriesAutorisees`) → `sfx.categories` ; plafond → `sfx.maxPerMinute`.
- État du moteur au 23/10 : les SFX automatiques ne suivent que les zooms (swoosh avant, impact à la fin de l'entrée),
  les effets et les coupes avec transition ; **aucun son sur les scènes**. Un son sur une entrée de scène ou un élément
  qui apparaît = SFX manuel (`sfx.manual`, instant en secondes du montage) placé sur l'image où l'action se voit.
- Éviter la répétition : varier les fichiers (le moteur fait tourner les fichiers d'une catégorie).
- Licences : 5 sons racine « inconnue », Mixkit « à vérifier » (inventaire). Pas de remplacement sans accord.

## Sonie
`audio.normalize` true, `audio.targetLufs` = `son.lufsCible` (−14 pour les réseaux), crête −1,5 dBTP. Mesure finale
au contrôle qualité (loudnorm summary sur le MP4).

## Critères de réussite
- Voix intelligible partout ; musique audible sans gêner ; SFX sur une action visible ; sonie dans la cible ± 1 LU.

## Erreurs à éviter
- Déclarer la musique intégrée sans l'avoir entendue ; laisser `music.enabled` false.
- SFX sur une syllabe importante ; même impact répété à chaque mot-clé (constaté sur VIDEO 16).
- Supposer que le mix sort en pistes séparées : le logiciel exporte une seule piste mixée.
