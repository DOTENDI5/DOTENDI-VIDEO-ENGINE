---
name: asset-intelligence
description: Choisir et recommander des ressources (SFX, musiques, B-rolls, polices, Lottie) de la bibliothèque DOTENDI à partir du catalogue public/assets/asset-catalog.json, sans jamais inventer de fichier, de licence, de durée ni de contenu. À utiliser avant toute proposition de son, de musique, de B-roll, de police ou d'animation pour un montage.
---

# Intelligence des ressources DOTENDI

Ce skill guide le raisonnement. Le code qui fait réellement le travail est dans le projet :
`src/library/` (catalogue, analyse, packs, recommandations), `src/server/library.ts` (API),
`src/components/library/` (interface `/library`), onglet **Assistant** de `/editor`.

## 1. Toujours partir du catalogue

1. Lire `public/assets/asset-catalog.json` (généré par `npm run catalog`). S'il est absent ou
   ancien, lancer `npm run catalog` avant toute recommandation.
2. Lire `report` : `missingFiles` (décrits mais absents), `unsupported`, `duplicates`, `errors`,
   `incomplete`. Mentionner ces points à l'utilisateur quand ils concernent la demande.
3. Ne proposer **que** des ressources dont l'`id` figure dans `assets[]`. Un fichier qui n'est pas
   dans le catalogue n'existe pas pour l'éditeur.

## 2. Distinguer ce qui est su de ce qui est supposé

Chaque tag porte une `source` :

| source | statut | comment en parler |
|---|---|---|
| `utilisateur` | vérifié par l'humain | « décrit comme… » |
| `mesure` / champs `audio`, `video`, `font`, `lottie` | mesuré par FFmpeg / analyse | « mesuré : … » |
| `nom-de-fichier` | hypothèse | « le nom suggère… (à vérifier) » |

- `verifiedSubjects` est la **seule** information fiable sur ce que montre un B-roll. Sans elle,
  ne jamais affirmer ce qu'un clip montre ; proposer de regarder les vignettes
  (`video.thumbnails`) ou de visionner.
- `license.status = "inconnue"` signifie : aucune licence documentée. Ne jamais en déduire une.
- Une durée `null` est inconnue : ne pas l'estimer.

## 3. Effets sonores : rôles et événements

`roleHypotheses` combine le nom du fichier (≤ 0,45) et la mesure du signal (≤ 0,45) :
- **rise / cinematic-rise** : pente positive, maximum en fin de son ;
- **impact / hit** : attaque immédiate puis chute rapide (grave = impact) ;
- **whoosh** : maximum au milieu, timbre bruité (périodicité faible) ;
- **pop / click** : très court, attaque nette ;
- **reveal** : timbre tonal qui décroît lentement.

Une confiance < 0,6 = un seul indice : le dire. Un rôle confirmé par l'utilisateur vaut 1.

Correspondance événement → son (voir `collectNeeds` dans `src/library/recommend.ts`) :
zoom rapide → whoosh 80 ms avant ; punchline → impact à la fin de l'entrée du zoom ; transition de
coupe → transition/whoosh 100 ms avant ; compteur/graphique → click/pop ; mot-clé mis en évidence →
pop discret. Pas de son sur les zooms lents ni sur chaque sous-titre.

Règles de sobriété : budget par minute selon le débit de parole (6 / 10 / 14), rien dans une pause de
plus de 1,2 s (sauf transition), pas deux sons du même rôle à moins de 0,5 s, signaler tout
empilement à moins de 0,15 s ou tout conflit avec un SFX déjà placé.

## 4. Musique : sous le contrôle de l'utilisateur

- Ne jamais choisir ni imposer une musique au rendu final. Proposer, faire écouter, laisser choisir.
- Volume : utiliser `recommendMusicVolume(voixLUFS, musiqueLUFS, ducking, duckLevel)`.
  Cible : 12 dB sous la voix entre les phrases avec ducking, 18 dB sans. Le curseur est un facteur
  linéaire (0,25 ≈ −12 dB), pas un pourcentage de volume perçu. Ne jamais amplifier (> 1).
- Sans mesure (voix ou musique), le dire et proposer « Mesurer la voix ».
- Le mixage n'est vérifié qu'après rendu : la sonie et la crête finales sont mesurées à l'export.

## 5. B-rolls : pertinence et variété

`recommendBroll` pondère : sujet vérifié 1,2 > tag 1 = mot-clé 1 > ambiance 0,4 > mot du nom 0,3
(confiance plafonnée à 0,35 et mention « vérifiez le clip »). Au plus un B-roll toutes les 6 s,
jamais le même clip à moins de 20 s. Une phrase sans correspondance reste sur le visage :
c'est un résultat valable, pas un manque à combler par un clip au hasard.

## 6. Polices

Données réelles dans `font` (lecture des tables de la police) : famille, graisse, empattements
(PANOSE), hauteur d'x, chasse, caractères français manquants. `mobileLegibility` est une
**heuristique documentée**, pas une mesure perceptive. Limite connue : certaines polices déclarent
une graisse qui ne reflète pas leur aspect (Impact déclare 400). Vérifier visuellement dans l'onglet
« Comparatif des polices ». Les polices système Windows ne doivent pas être copiées ni redistribuées.

## 7. Licences et redistribution

- Ne télécharger aucune ressource sans l'accord explicite de l'utilisateur.
- Suggérer des sources (Google Fonts, banques sous licence) avec des mots-clés de recherche, en
  rappelant de vérifier la licence sur la page de chaque ressource.
- Ne jamais copier une ressource sans licence documentée dans un livrable destiné à la publication
  sans le signaler.

## 8. Toujours dire ce qui manque

Lister les rôles SFX demandés mais absents (`missing`), les packs vides (`coverage: "vide"`) avec
leurs `searchKeywords`, les phrases sans B-roll (`uncovered`). Ne jamais présenter un pack, un fichier
ou une capacité qui n'existe pas.

## Commandes utiles

```
npm run catalog        # actualiser le catalogue + rapport
npm test               # inclut tests/library (absents, formats, licences, catalogue vide, chemins)
npm run editor         # interface : /library et onglet Assistant de /editor
```


## 9. Sources tierces et enregistrement dans la bibliothèque (consigne de l'utilisateur, 26/10/2026)
Cette section remplace, pour Pixabay, les interdictions du § 7 (« ne télécharger aucune ressource ») et du § 4 (« ne jamais
imposer une musique ») : l'utilisateur a autorisé ce fonctionnement le 26/10/2026 pour ses montages.

1. **Ordre** : bibliothèque locale d'abord ; si elle ne couvre pas l'idée ou l'ambiance, chercher sur Pixabay
   (https://pixabay.com : images, vidéos, musiques). Autres sources libres de droit seulement après vérification de leur
   licence. Le navigateur intégré peut chercher et lire les pages ; l'API officielle exige une clé gratuite et ne couvre
   pas la musique.
2. **Avant chaque téléchargement** : relever sur la page l'auteur, la licence et l'URL. Ne pas utiliser un contenu avec
   marque, logo ou personne reconnaissable dans un usage commercial ou trompeur (licence Pixabay). Pas de contournement de
   CAPTCHA : si Pixabay en demande un, le dire à l'utilisateur.
3. **Après chaque téléchargement** : copier le fichier dans la bibliothèque, sous `assets/videos/b-roll/tiers/pixabay/`,
   `assets/images/tiers/pixabay/` ou `assets/music/tiers/pixabay/` (dossiers à créer à la première fois, ne rien écraser),
   avec un nom explicite (`<sujet>-<id-pixabay>.<ext>`), puis inscrire dans `assets/tiers-registre.json` : nom du fichier,
   URL source, auteur, licence relevée, date de téléchargement, sujet vérifié (ce que l'on voit réellement), mots-clés,
   durée et dimensions mesurées, vidéos qui l'utilisent. Lancer `npm run catalog` pour qu'il apparaisse dans le
   catalogue. Ne jamais re-télécharger un fichier déjà au registre.
4. **Réutilisation** : avant de chercher, consulter `tiers-registre.json` par sujet et mots-clés.
5. **Limites** : respecter les limites de l'API et du site (pas de téléchargement en masse), ne pas stocker plus que
   nécessaire, signaler à l'utilisateur tout téléchargement fait (nom, source, taille) dans le journal de la production.
6. **Ce qui reste interdit** : saisir des identifiants, créer un compte, accepter des conditions au nom de l'utilisateur.
