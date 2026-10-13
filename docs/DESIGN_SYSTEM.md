# Système de design DOTENDI (créations vidéo)

Registre unique : `src/editor/design-system.ts` (calculs de couleur partagés : `src/editor/color.ts`).
Il concerne **les vidéos produites** (sous-titres et scènes graphiques). Le thème de l'interface du
logiciel (bleu nuit et jaune) n'en dépend pas et n'a pas été modifié.

Les tableaux ci-dessous sont **générés à partir du code** (mêmes valeurs que l'aperçu et l'export).

## Principes appliqués

- **Rôles choisis par le contraste, pas par l'ordre des couleurs fournies.** Sous-titres posés sur la
  vidéo (fond inconnu) : texte clair, contour sombre ≥ 4,5:1 avec le texte, mot important ≥ 3:1 avec
  le contour et distinct du texte. Scènes : le fond est la couleur qui offre le meilleur contraste
  avec une autre ; une couleur trop proche du fond ne sert qu'aux formes.
- **Couleur « dérivée »** : quand la palette fournie ne permet pas un rôle lisible (ex. Orange Red sur
  Peach Puff = 2,6:1), une couleur est ajoutée (encre neutre `#111111`, ou teinte claire de la couleur
  sombre de la palette) et **signalée** comme dérivée, dans l'interface et ci-dessous.
- **Personnaliser sans modifier l'original** : appliquer une palette copie ses couleurs dans le projet ;
  toute couleur reste modifiable ; « Réinitialiser » réapplique les valeurs du registre.
- **Lisibilité vérifiée en continu** : les couleurs de sous-titres réglées à la main sont contrôlées
  (avertissement si le texte < 4,5:1 sur le contour ou le bandeau, si le mot important < 3:1, ou si
  la taille est < 44 px en 1080 de large).
- **Sobriété** : le dégradé du projet ne s'applique qu'aux titres, chiffres et mots-clés ; phrases,
  cartes et étapes restent sur fond uni (chaque scène peut changer ce choix). Aucune animation
  permanente : une scène entre, reste immobile, sort.
- **Aucun retraitement inutile** : changer de palette, de dégradé, de grille ou de police ne modifie
  que les réglages ; ni Whisper, ni l'étalonnage, ni la réduction de bruit ne sont relancés (testé).

## Incohérence signalée

**Palette graphique 06** : le nom « Flamboyant Red » est fourni avec le code `#36D2FF`, qui est un
**bleu cyan**, presque identique à Aquatic Frost (`#58D4F9`). Le code fourni est conservé tel quel,
rien n'a été corrigé. Dans cette palette, l'accent et le texte sont donc deux cyans très proches.

Autre remarque : « Lime Yellow » (palette 6) et « Muted Yellow Beige » (palette 8) ont le même code
`#FFD662`.

## Palettes de sous-titres (14)

| Palette | Couleurs fournies | Texte | Mot important / mot en cours | Contour et bandeau | Contraste texte / mot | Remarques |
|---|---|---|---|---|---|---|
| Milk & Plum | Milk `#FFF3E6`, Plum `#381932` | `#FFF3E6` | `#CDC5CC` *(dérivée)* | `#381932` | 14,2:1 / 9,2:1 | — |
| Golden Yellow & Bright Red | Golden Yellow `#FDD20E`, Bright Red `#C72D1B` | `#FFFFFF` *(dérivée)* | `#FDD20E` | `#C72D1B` | 5,5:1 / 3,8:1 | — |
| Ghost & Persian | Ghost `#F7F7FF`, Persian `#27187E` | `#F7F7FF` | `#C9C5DF` *(dérivée)* | `#27187E` | 13,0:1 / 8,3:1 | — |
| Night & Kiwi | Night `#222222`, Kiwi `#89E900` | `#FFFFFF` *(dérivée)* | `#89E900` | `#222222` | 15,9:1 / 10,4:1 | — |
| Light Warm Gray & Rich Dark Red | Light Warm Gray `#FCF6F5`, Rich Dark Red `#990011` | `#FCF6F5` | `#E6BFC3` *(dérivée)* | `#990011` | 8,3:1 / 5,3:1 | — |
| Lime Yellow & Dark Purple | Lime Yellow `#FFD662`, Dark Purple `#422057` | `#FFFFFF` *(dérivée)* | `#FFD662` | `#422057` | 13,3:1 / 9,5:1 | — |
| Sand & Cyprus | Sand `#F0EDE5`, Cyprus `#004643` | `#F0EDE5` | `#B2C7C7` *(dérivée)* | `#004643` | 9,2:1 / 6,1:1 | — |
| Muted Yellow Beige & Royal Blue | Muted Yellow Beige `#FFD662`, Royal Blue `#00539C` | `#FFFFFF` *(dérivée)* | `#FFD662` | `#00539C` | 7,7:1 / 5,5:1 | même code jaune (#FFD662) que « Lime Yellow » : seule la couleur associée change |
| Orange Red & Peach Puff | Orange Red `#FF4500`, Peach Puff `#FFDAB9` | `#FFDAB9` | `#FF4500` | `#111111` *(dérivée)* | 14,4:1 / 5,5:1 | contour neutre #111111 : #FF4500 ne contraste pas assez avec le texte (2.6:1) |
| Blue & Aqua | Blue `#0000FF`, Aqua `#00FFFF` | `#FFFFFF` *(dérivée)* | `#00FFFF` | `#0000FF` | 8,6:1 / 6,9:1 | mot important peu distinct du texte par la couleur seule : la mise en gras ou en majuscules aide |
| White & Misty Rose | White `#FFFFFF`, Misty Rose `#FFE4E1` | `#FFFFFF` | `#FFE4E1` | `#111111` *(dérivée)* | 18,9:1 / 15,7:1 | contour neutre #111111 : #FFE4E1 ne contraste pas assez avec le texte (1.2:1) ; mot important peu distinct du texte par la couleur seule : la mise en gras ou en majuscules aide |
| Powder Blue & Rebecca Purple | Powder Blue `#B0E0E6`, Rebecca Purple `#663399` | `#FFFFFF` *(dérivée)* | `#B0E0E6` | `#663399` | 8,4:1 / 5,9:1 | — |
| Silver & Maroon | Silver `#C0C0C0`, Maroon `#800000` | `#C0C0C0` | `#FFFFFF` *(dérivée)* | `#800000` | 6,0:1 / 10,9:1 | — |
| Black & Gainsboro | Black `#000000`, Gainsboro `#DCDCDC` | `#DCDCDC` | `#FFFFFF` *(dérivée)* | `#000000` | 15,3:1 / 21,0:1 | — |

## Palettes graphiques des scènes (8)

| Palette | Couleurs fournies | Fond | Texte | Accent | Formes | Contraste texte / accent | Remarques |
|---|---|---|---|---|---|---|---|
| Graphique 01 — Ocean, Ice, Orange | Dark Ocean Blue `#002B4C`, Ice Effect `#C0EBFF`, Summer Orange `#F59E71` | `#002B4C` | `#C0EBFF` | `#F59E71` | `#F59E71` | 11,4:1 / 6,9:1 | — |
| Graphique 02 — Orange Grove, White, Maroon | Orange Grove `#E88C2B`, Calming White `#FEFBF3`, Dark Maroon `#4E0401` | `#4E0401` | `#FEFBF3` | `#E88C2B` | `#E88C2B` | 15,1:1 / 6,1:1 | — |
| Graphique 03 — Fluorescent, Thin Air, Charcoal | Fluorescent Blue `#50E8F4`, Thin Air `#C7F8FE`, Blue Charcoal `#001619` | `#001619` | `#C7F8FE` | `#50E8F4` | `#50E8F4` | 16,2:1 / 12,6:1 | — |
| Graphique 04 — Romantic Orange, Peach, Chocolate | Romantic Orange `#FAAA48`, Peach Glow `#FFDDAC`, Chocolate Melange `#2F0F03` | `#2F0F03` | `#FFDDAC` | `#FAAA48` | `#FAAA48` | 13,6:1 / 9,2:1 | — |
| Graphique 05 — Midnight, Turquoise, Pastel Orange | Midnight Edition `#071317`, Traditional Turquoise `#02A0A0`, Pastel Orange `#FFBD65` | `#071317` | `#FFBD65` | `#02A0A0` | `#02A0A0` | 11,4:1 / 5,9:1 | — |
| Graphique 06 — « Flamboyant Red », Aquatic Frost, Liberty Blue | Flamboyant Red `#36D2FF`, Aquatic Frost `#58D4F9`, Liberty Blue `#0C1433` | `#0C1433` | `#58D4F9` | `#36D2FF` | `#36D2FF` | 10,5:1 / 10,2:1 | Incohérence signalée : le nom « Flamboyant Red » est associé au code #36D2FF, qui est un bleu cyan. Le code fourni est conservé tel quel ; il est presque identique à Aquatic Frost (#58D4F9). |
| Graphique 07 — Black Cherry, Carousel Pink, Perfect Rose | Black Cherry `#2A0C1B`, Carousel Pink `#FFE0EB`, Perfect Rose `#BE2C55` | `#2A0C1B` | `#FFE0EB` | `#BE2C55` | `#BE2C55` | 14,7:1 / 3,2:1 | — |
| Graphique 08 — Forest, Yippie Yellow, Orange Popsicle | Pitch Black Forest `#012F25`, Yippie Ya Yellow `#FAF2A0`, Orange Popsicle `#FC7D14` | `#012F25` | `#FAF2A0` | `#FC7D14` | `#FC7D14` | 12,7:1 / 5,6:1 | — |

## Dégradés (9)

| Dégradé | Arrêts | Type | Texte choisi | Pire contraste | Usage |
|---|---|---|---|---|---|
| Ocean Rose | `#AA4B6B` → `#3B8D99` | linéaire 160° | `#FFFFFF` | 3,8:1 | titres courts seulement (ombre légère ajoutée) |
| Cyber Bloom | `#FF0099` → `#493240` | linéaire 160° | `#FFFFFF` | 3,7:1 | titres courts seulement (ombre légère ajoutée) |
| Neon Pulse | `#8A2387` → `#E94057` → `#F27121` | linéaire 160° | `#FFFFFF` | 2,9:1 | titres courts seulement (ombre légère ajoutée) |
| Mint Eclipse | `#1F4037` → `#493240` | radial | `#FFFFFF` | 11,4:1 | tous textes |
| Sunrise Sorbet | `#C6FFDD` → `#FBD786` → `#F7797D` | linéaire 170° | `#111111` | 7,2:1 | tous textes |
| Aurora Dust | `#B993D6` → `#8CA6DB` | linéaire 150° | `#111111` | 7,4:1 | tous textes |
| Lime Crush | `#F9F586` → `#A1FFCE` | linéaire 150° | `#111111` | 15,9:1 | tous textes |
| Solar Pop | `#FF6A00` → `#FFD500` | linéaire 165° | `#111111` | 6,6:1 | tous textes |
| Berry Frost | `#B24592` → `#F15F79` | radial | `#111111` | 3,7:1 | titres courts seulement (ombre légère ajoutée) |

## Grilles (6)

| Grille | Usage | Choisie automatiquement pour |
|---|---|---|
| Ligne de base | Plusieurs lignes de texte : rythme vertical régulier. | phrases (pause éditoriale), étapes en style Chronologie |
| Hiérarchique | Titre, chiffre ou concept qui doit capter l'attention immédiatement. | titres, chiffres, mots-clés, cartes en vertical, toute scène de moins de 1,6 s |
| Radiale | Un concept central et quelques informations autour. | étapes (3 à 6) avec un concept central, scène ≥ 2,5 s ; si la zone est trop basse : modulaire |
| Axiale | Titres et révélations construits autour d'un axe. | mot-clé avec entrée « révélation » |
| Modulaire | Étapes, listes courtes, chiffres et comparaisons. | étapes et listes courtes |
| En colonnes | Image et texte, ou plusieurs informations côte à côte. | carte avec image en 16:9 (deux colonnes dès le carré si choisie) |

### Marges de sécurité (fractions de la hauteur et de la largeur)

| Format | Haut | Droite | Bas | Gauche |
|---|---|---|---|---|
| 9:16 | 0.11 | 0.14 | 0.2 | 0.07 |
| 16:9 | 0.07 | 0.06 | 0.1 | 0.06 |
| 1:1 | 0.08 | 0.08 | 0.12 | 0.08 |

## Polices

### Polices demandées (aucune téléchargée)

| Nom demandé | Identité vérifiée | Licence | Alternative libre utilisée | Sources |
|---|---|---|---|---|
| Comming | Comming, sans-serif ultra-condensée (Craftedtype Studio) | Démo usage personnel ; licence commerciale payante (Creative Fabrica) | Anton | <https://www.dafontfree.io/comming-font/> <https://befonts.com/comming-font.html> |
| Godplan | Godplan, sans-serif condensée grasse (Craftedtype Studio) | Abonnement Creative Fabrica ; sources contradictoires sur l'usage commercial | Anton | <https://www.creativefabrica.com/product/godplan> <https://befonts.com/godplan-font.html> |
| Branche | BRANCHE Display (TypoBureau Studio) | Commerciale (Creative Market) ; les copies gratuites ne sont pas légitimes | Archivo Expanded | <https://creativemarket.com/TypoBureauStudio/6118401-BRANCHE-Display-font> |
| Sigana | Sigana Condensed (nénjo / Andria Fitriani) | Usage personnel gratuit ; commercial à partir de 14 $ | Archivo ExtraCondensed | <https://creativemarket.com/nenjo/5320743-Sigana-Condensed> <https://nenjo.gumroad.com/l/cIKJT> |
| Tungsten | Tungsten (Hoefler&Co.) | Commerciale payante | Anton | <https://www.typography.com/fonts/tungsten/overview> |
| Kirgina | Kirgina, condensée 6 graisses (Dharmas Studio, 2024) | Commerciale (Fontspring, à partir de 13,30 $) ; démo usage personnel | Archivo Condensed | <https://www.fontspring.com/fonts/dharmas-studio/kirgina> <https://creativemarket.com/dharmas/92066148-Kirgina-6-Condensed-Font> |

### Polices disponibles (fichiers présents dans `publicassetsonts`)

| Famille | Style | Licence | Usages recommandés | Sous-titres |
|---|---|---|---|---|
| Anton | Sans condensée, une graisse | SIL OFL 1.1 | Mots-clés, titres courts, typographie dynamique | oui |
| Archivo | Sans, 9 graisses + italiques | SIL OFL 1.1 | Textes, chiffres, sous-titres | oui |
| Archivo Condensed | Sans condensée, 9 graisses | SIL OFL 1.1 | Sous-titres compacts, listes | oui |
| Archivo ExtraCondensed | Sans très condensée | SIL OFL 1.1 | Titres hauts et étroits | non (titres) |
| Archivo Expanded | Sans large | SIL OFL 1.1 | Titres larges | non (titres) |
| Playfair Display | Serif à fort contraste | À VÉRIFIER : Playfair.ttf est livré sans fichier de licence (la famille est sous SIL OFL 1.1 sur Google Fonts, mais l’origine de ce fichier n’est pas prouvée) | Titres éditoriaux, citations | non (titres) |
| Cinzel | Capitales romaines | SIL OFL 1.1 | Titres premium courts | non (titres) |

## Où le trouver dans le logiciel

- **Onglet Transcription & sous-titres → Palette de couleurs** : 14 aperçus réels (texte, mot
  important et contour dessinés comme au rendu, sur un fond mi-clair mi-sombre), réinitialisation,
  avertissements de lisibilité. Un preset typographique (Clean, Bold…) ou une couleur modifiée à la
  main détache la palette (« couleurs personnalisées »).
- **Onglet Scènes** : style et palette du projet (8 palettes d'origine + 8 palettes graphiques, avec
  pastilles), dégradé du projet (9 aperçus réels + « Fond uni »), « Réinitialiser le style du
  projet » ; pour chaque scène : fond (règle du projet / uni / dégradé), grille (automatique ou
  imposée), « Réinitialiser le style » ; **Prévisualiser** une proposition avant de l'accepter (elle est
  ajoutée à l'aperçu seulement, rien n'est enregistré).

## Vérifications faites

- Codes HEX : comparés un par un aux codes fournis par un test automatique.
- Contraste : les 14 palettes de sous-titres et les 8 palettes graphiques passent les seuils (tests).
- Rendu réel (composition Remotion de l'export) : les 6 grilles en 9:16, 16:9 et 1:1, deux dégradés
  (Mint Eclipse, Lime Crush), un logo réel. Défauts trouvés et corrigés : grille radiale qui se
  chevauchait en 16:9 et 1:1 (passée en ellipse, avec repli en modules si la place manque), grille en
  colonnes qui débordait sur les sous-titres en 1:1, mot central qui débordait du cercle.
- Export MP4 réel avec un dégradé : vérifié par le test de bout en bout (scène sur Mint Eclipse,
  fichier contrôlé, durée et sonie identiques à l'export sans scène, image extraite du MP4 conforme).
  Un premier essai avait échoué (« No frame found ») pendant qu'une transcription Whisper tournait
  en parallèle dans l'éditeur ; machine au repos, l'erreur ne s'est pas reproduite (cause non
  établie, concurrence probable).
- Non vérifié : le bouton « Prévisualiser » n'a pas été cliqué dans le
  navigateur (aucune proposition ouverte sur le projet de test sans le modifier).
