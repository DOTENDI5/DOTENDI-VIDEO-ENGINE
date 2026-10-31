---
name: dr-sources-libres
description: Use when a DR STUDIO vertical video needs B-roll, SFX, background music or images that the local library lacks, when a B-roll found is landscape while the video is 9:16, or when SFX and music levels must follow an emotional curve.
---

# Sources libres de droits : chercher, cadrer, sonoriser

Consigne de DOTENDI (26/10/2026) : ces quatre sources sont celles à utiliser en permanence pour dynamiser le montage.
L'utilisateur autorise de chercher et télécharger dans ces sources pour ses montages ; chaque fichier se note au journal.

## 1. Les quatre sources

| Source | Quoi | Licence (à relire sur la page de chaque fichier) |
|---|---|---|
| Pexels (pexels.com) | photos, vidéos, audio | usage commercial gratuit, attribution non exigée |
| Pixabay (pixabay.com) | images, vidéos, musiques, SFX | licence Pixabay : usage commercial sans redevance ; pas de marque ni logo reconnaissable, pas d'usage trompeur |
| Freesound (freesound.org) | SFX, bruits, ambiances | **fichier par fichier** : CC0 = libre ; CC-BY = citer l'auteur ; **CC-BY-NC = interdit** pour une vidéo client. Préférer CC0 |
| Wikimedia Commons (commons.wikimedia.org) | images, illustrations, archives, vidéos, sons | libres mais souvent **CC-BY ou CC-BY-SA** (auteur à citer, partage à l'identique) ; domaine public sinon |

Une licence que l'on n'a pas lue sur la page n'existe pas : ne jamais la déduire de la source.

## 2. Procédure

1. Bibliothèque locale puis `public/assets/tiers-registre.json` (réutiliser avant de télécharger).
2. Sinon chercher avec le navigateur intégré (pas de clé d'API, pas de CAPTCHA contourné : en cas de CAPTCHA, le dire).
3. Relever sur la page : auteur, licence, URL. Refuser : marque ou logo reconnaissable, visage identifiable dans un contexte
   trompeur, licence NC, licence illisible.
4. Télécharger sous `assets/videos/b-roll/tiers/<source>/`, `assets/music/tiers/<source>/` ou `assets/sfx/tiers/<source>/`
   (sans rien écraser), nom `<sujet>-<id>.<ext>`.
5. Inscrire dans `tiers-registre.json` : fichier, URL, auteur, licence relevée, date, sujet vérifié (ce que l'on voit ou
   entend), mots-clés, durée, dimensions, vidéos qui l'utilisent ; puis `npm run catalog`.
6. Juger avec le skill `dr-broll-pertinence` (test d'une seconde). Rien de pertinent : motion design, pas de clip approximatif.

## 3. B-roll paysage dans une vidéo 9:16 : le cadre

Un clip paysage ne se recadre pas au hasard (sujet coupé, zoom flou). Il se **présente encadré** :

1. Fond plein bleu nuit `#0A1F44` sur tout l'écran (jamais de bandes noires).
2. Clip 16:9 centré, largeur ≈ 88 % de l'écran (≈ 950 px sur 1080), bordure **jaune `#E8C547` de 8 à 12 px**,
   coins légèrement arrondis (≈ 16 px).
3. Sous-titres lisibles (placés hors du cadre si le clip est clair).
4. Clip portrait natif ou très bien recadrable (sujet entier, net, éclairé) : plein cadre, sans cadre.
5. Fichiers préparés en 1080×1920/30 avant import, variante nommée `-cadre`. Contrôle : une image du rendu final.

## 4. SFX et musique : une courbe d'émotion

Un montage qui sonne « chargé » ou « plat » est un montage sans courbe. Planifier le son comme le discours :

- **Départ** (hook) : musique basse (≈ 12 dB sous la voix entre les phrases), SFX rares, un seul accent à la promesse.
- **Montée** (développement) : plus de SFX de structure (pop sur les éléments d'une liste, whoosh sur les changements de scène).
- **Pic** (un par vidéo, entre 60 et 80 % de la durée, au point fort du propos) : impact, éventuellement riser qui y aboutit ;
  c'est le seul moment où les SFX dépassent nettement les autres.
- **Descente** (CTA) : SFX discrets, musique qui baisse (fondu de sortie ≥ 1,5 s), un « pop » doux sur l'envoi du message.
- Niveaux : SFX entre 0,4 et 0,7 (`sfx.volume`) selon le pic mesuré ; crête finale ≤ −1,5 dBTP ; voix −14 LUFS.
  Mesurer (`loudnorm`, `studio-sfx-verif.ts`), puis dire ce qui est mesuré et ce qui reste à écouter.
- Pas de SFX sur chaque mot. Au plus un son téléchargé nouveau par scène, toujours après lecture de sa licence.

## 5. Erreurs fréquentes
Licence CC-BY-NC acceptée par erreur ; CC-BY sans l'auteur au journal ; clip paysage zoomé plein cadre ; bandes noires ;
même impact à chaque mot-clé ; pic audio > 0 dBTP ; musique sans fondu ; télécharger sans enregistrer au registre.
