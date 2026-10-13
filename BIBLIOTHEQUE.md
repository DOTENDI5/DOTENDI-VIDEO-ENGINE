# Bibliothèque de ressources DOTENDI

Catalogue local des effets sonores, musiques, B-rolls, animations Lottie, images et polices,
avec aperçus, packs thématiques et recommandations pour le montage. **Tout reste sur ce PC.**
Le logiciel n'invente jamais un fichier, une licence, une durée ou un contenu.

## Ouvrir la bibliothèque

```
npm run editor
```

Puis **http://localhost:3000/library**. L'éditeur (http://localhost:3000/editor) utilise la même
bibliothèque : onglet **Assistant** (suggestions de SFX et de B-roll) et onglet **Audio**
(choix de la musique avec volume recommandé).

## Ajouter une ressource à la main

1. Copier le fichier dans le bon dossier :

| Type | Dossier | Formats |
|---|---|---|
| Effets sonores | `public/assets/sound-effects/` | wav, mp3, ogg, m4a, aac, flac |
| Musiques | `public/assets/music/` | mp3, wav, ogg, m4a, aac, flac |
| Animations Lottie | `public/assets/lottie/` | json (Lottie) |
| B-rolls | `public/assets/videos/b-roll/` | mp4, mov, m4v, webm |
| Images | `public/assets/images/` | png, jpg, webp, gif, svg |
| Polices | `public/assets/fonts/` | ttf, otf (pas de WOFF/WOFF2) |
| LUTs (étalonnage) | `public/assets/luts/` | cube (LUT 3D uniquement) |

2. Actualiser le catalogue : bouton **« Actualiser le catalogue »** dans `/library`, ou :

```
npm run catalog
```

   Seuls les fichiers nouveaux ou modifiés sont analysés (durée, format, niveaux sonores,
   changements de plan, vignettes, tables de police…).

3. Ouvrir la ressource dans `/library` et compléter **ses métadonnées** : tags, ambiance, sujets
   visibles **vérifiés** (B-roll), rôle confirmé après écoute (SFX), licence, source.
   Elles sont enregistrées dans `public/assets/asset-metadata.json` (modifiable aussi à la main).

## Fichiers produits

| Fichier | Rôle | Modifier à la main ? |
|---|---|---|
| `public/assets/asset-catalog.json` | Catalogue généré (mesures + métadonnées) | Non, il est régénéré |
| `public/assets/asset-metadata.json` | Vos informations, par chemin de fichier | Oui |
| `public/assets/asset-packs.json` | Vos packs | Oui (ou via l'interface) |
| `public/assets/.cache/` | Vignettes vidéo | Non (ignoré par git) |

## Ce que le catalogue signale

- **Fichiers absents** : décrits dans `asset-metadata.json` mais introuvables.
- **Fichiers ignorés** : format non pris en charge ou fichier hors des dossiers de type.
- **Doublons** : même contenu sous deux noms.
- **Métadonnées incomplètes** : licence non documentée, aucun tag saisi, ambiance manquante,
  sujets non vérifiés, rôle sonore à confirmer.

## Comment sont faites les suggestions

- **Effets sonores** : à partir des événements visuels du montage (zoom rapide → whoosh juste
  avant, punchline → impact, transition de coupe → son de transition, compteur ou graphique →
  click/pop, mot-clé → pop discret). Le rythme de la parole limite le nombre de sons ; les longues
  pauses restent silencieuses. Chaque suggestion indique sa raison, sa durée utile et une confiance.
  Le rôle d'un son combine son nom (hypothèse) et une mesure du signal (montée, attaque,
  décroissance, périodicité). Écoutez avant de confirmer.
- **B-rolls** : correspondance entre les mots prononcés et les informations du clip ; un sujet
  vérifié compte plus qu'un mot du nom de fichier.
- **Musique** : jamais choisie automatiquement. Le volume proposé vise 12 dB sous la voix avec
  ducking (18 dB sans), d'après les niveaux mesurés (LUFS). Le curseur de volume est un facteur,
  pas un pourcentage de volume perçu.

Rien n'est appliqué au montage sans clic sur **Accepter**.

## Licences

Le catalogue n'invente aucune licence : une licence non saisie reste « inconnue ». Les polices
système Windows listées servent au rendu sur ce PC ; ne copiez pas leurs fichiers. Vérifiez la
licence de toute ressource sur sa page d'origine avant de l'ajouter et de publier.

## État actuel de la bibliothèque

5 effets sonores (copies de `public/audio/`, origine non documentée), 1 animation Lottie de
démonstration créée pour le projet, 7 polices système. **Aucune musique, aucun B-roll, aucune
image** : les packs correspondants sont vides et affichent des pistes de recherche.

## LUTs (étalonnage)

- Aucune LUT n'est téléchargée automatiquement. Les 3 LUTs présentes (`identite-test.cube`,
  `chaud-doux-demo.cube`, `froid-contraste-demo.cube`) ont été **générées pour ce projet**
  à titre de démonstration ; ce ne sont pas des looks professionnels.
- Pour ajouter une LUT : copier le `.cube` dans `public/assets/luts/`, lancer `npm run catalog`,
  puis renseigner **sa licence et sa source** dans `/library`. Vérifiez la licence d'une LUT
  achetée ou gratuite avant un usage commercial.
- Le catalogue refuse les fichiers invalides (LUT 1D, taille absente ou hors 2–129, nombre de
  valeurs incorrect) et affiche la raison.
- Catégorie : *conversion technique* (Log → Rec.709), *transformation de gamut* (P3, 2020, ACES)
  ou *créative*. La catégorie déduite du nom n'est qu'une **hypothèse** : confirmez-la. Une LUT
  technique s'applique à une vidéo tournée dans le profil Log correspondant, pas à une vidéo
  de téléphone ordinaire.

## Ressources de DR STUDIO (C:\DR_STUDIO_PUB\assets) — intégrées le 13/10/2026

Utilisées **sans copie ni modification** de `C:\DR_STUDIO_PUB` (empreinte des 56 fichiers
identique avant/après) :

| Ressource | Dans DOTENDI | Comment |
|---|---|---|
| 8 musiques (MUSIC) | `public\assets\music\dr-studio` | lien de dossier (jonction), 0 octet copié |
| 24 effets sonores (SOUND EFFECTS) | `public\assets\sound-effects\dr-studio` | jonction |
| 5 B-rolls Full HD (B-ROLLS) | `public\assets\videos\b-roll\dr-studio` | jonction |
| 13 familles de polices (FONTS, archives ZIP) | `public\assets\fonts\dr-studio\<famille>\` | TTF extraits avec leur `OFL.txt` (15 Mo) |
| 8 logos et images | `public\assets\images\dr-studio` | copiés (0,8 Mo) |

Ces dossiers sont ignorés par git. Si vous ajoutez un fichier dans `C:\DR_STUDIO_PUB\assets\MUSIC`
(ou SOUND EFFECTS, B-ROLLS), il apparaît après *Actualiser le catalogue*. Supprimer une jonction
(`rmdir public\assets\music\dr-studio`) ne supprime jamais les fichiers d'origine.

**Licences** : les 122 polices accompagnées d'un `OFL.txt` sont sous SIL Open Font License 1.1
(vérifié dans le fichier). `Playfair.ttf` n'a pas de licence jointe. Les fichiers `mixkit-…`
(musiques, SFX, B-rolls) viennent de Mixkit d'après leur nom, mais **aucun fichier de licence ne les
accompagne** : leur licence est marquée « non vérifiée » ; confirmez-la sur mixkit.co avant de publier.
