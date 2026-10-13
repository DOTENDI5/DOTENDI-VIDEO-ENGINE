# DOTENDI — Éditeur vidéo automatique (version locale)

Transforme une vidéo face caméra en vidéo courte montée : silences coupés, transcription
française, sous-titres animés, zooms, effets, sons, musique, export MP4 vérifié.
**Tout se passe sur ce PC** : aucune vidéo n'est envoyée sur Internet.

## Lancer l'éditeur

Dans un terminal ouvert dans `C:\Users\PC\DOTENDI` :

```
npm run editor
```

Puis ouvrir **http://localhost:3000/editor** dans le navigateur.

`npm run editor` n'écoute que sur ce PC (127.0.0.1). La commande `npm run dev` du modèle
d'origine écoute aussi sur le réseau Wi-Fi : à éviter pour l'éditeur.

## Utilisation pas à pas

1. **Importer** : glisser la vidéo dans la zone d'accueil. Le fichier est *copié* dans le projet ;
   l'original n'est jamais modifié.
2. **Profil & silences** : choisir un profil (Facecam dynamique, pédagogique, Publicité courte,
   Montage sobre ou un profil enregistré), puis **Détecter les silences**. La barre verte/rouge
   montre ce qui est gardé/coupé. Si vous changez le seuil (dB), relancez la détection.
3. **Transcription & sous-titres** : choisir le **mode** (Rapide ou Précis, voir version 1.3) puis
   **Transcrire avec Whisper**. La durée estimée s'affiche et se met à jour avec les mesures réelles
   de ce PC. Cliquez un mot pour l'écouter et le corriger. On peut aussi importer un fichier SRT/VTT.
4. **Zooms & effets**, **Audio**, **B-roll**, **Thème** : réglages appliqués immédiatement à
   l'aperçu (lecteur à gauche).
5. **Rendu** : *Aperçu rapide* (résolution réduite) pour vérifier, puis *Exporter le MP4 final*.
   Après chaque rendu, le fichier est contrôlé automatiquement : codec, dimensions, durée,
   écart audio/vidéo, sonie (LUFS).

Les réglages sont enregistrés automatiquement. Un projet raté n'est pas perdu : corrigez le
réglage et relancez seulement l'étape concernée.

## Où sont les fichiers

| Quoi | Où |
|---|---|
| Projets (copie de la source, analyses, transcription, médias, journal) | `workspace\projects\<id>\` |
| Exports finaux (par défaut) | `workspace\exports\` (ou le dossier choisi dans l'onglet Export) |
| Aperçus rapides | `workspace\projects\<id>\renders\` |
| Journal technique | `workspace\projects\<id>\logs\projet.log` (bouton « Journal technique ») |
| Profils personnalisés | `workspace\presets.json` |

Le dossier `workspace\` est ignoré par git.

## Effets sonores

Les sons fournis sont dans `public\audio\` (whoosh, impact, tick, riser, chime). Pour ajouter les
vôtres : onglet **Audio → Importer un SFX** en choisissant la catégorie. Une catégorie sans fichier
est simplement ignorée : le logiciel n'invente jamais de son.

## Vérifications pour les développeurs

```
npm test            # 200 tests unitaires (coupes, timestamps, sous-titres, zooms, visage, SFX, audio, bruit, polices, Whisper…)
node scripts/check-agents.mjs   # configuration multi-agents (.claude/) et propriété des fichiers
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run test:e2e    # import → silences → transcription Whisper → rendu → vérification (≈ 10 min)
npm run test:e2e -- --sans-transcription   # même chose avec une transcription enregistrée (≈ 4 min)
```

## Outils utilisés (déjà présents, rien à réinstaller)

- **FFmpeg / FFprobe** (dans le PATH) : analyse, extraction audio, silences, sonie, normalisation.
- **whisper.cpp** : `whisper.cpp\main.exe` + `whisper.cpp\ggml-medium.bin` (mode Précis) et
  `whisper.cpp\ggml-medium-q5_0.bin` (mode Rapide, créé sur ce PC avec `quantize.exe`, 539 Mo).
  Si ce fichier est supprimé, le mode Rapide utilise le modèle medium en décodage simple.
- **Remotion** (navigateur Chrome headless déjà téléchargé) : rendu des images et encodage H.264.
- **Détection du visage** : `models\face_detection_yunet_2023mar.onnx` (YuNet, OpenCV Model Zoo,
  licence MIT, 227 Ko) exécuté par `onnxruntime-node`. Si le fichier manque, seul le mode
  Automatique du visage est indisponible.

Chemins modifiables par variables d'environnement : `DOTENDI_FFMPEG`, `DOTENDI_FFPROBE`,
`DOTENDI_WHISPER_BIN`, `DOTENDI_WHISPER_MODEL`, `DOTENDI_FACE_MODEL`, `DOTENDI_WORKSPACE`.

## Architecture du code

| Dossier | Rôle |
|---|---|
| `src/editor/` | Moteur pur (sans Node ni React) : silences, timeline, transcription, sous-titres, zooms, effets, SFX, audio, presets, plan de montage. Utilisé par l'aperçu ET le rendu. |
| `src/server/` | Côté serveur : appels FFmpeg/Whisper sans shell, projets, file de tâches, rendu, vérification. |
| `src/app/api/editor/` | Routes HTTP de l'éditeur. |
| `src/app/editor/`, `src/components/editor/` | Interface en français. |
| `src/remotion/AutoEdit/` | Composition Remotion qui dessine le montage à partir du plan. |
| `scripts/render-worker.mjs` | Processus de rendu séparé (annulable). |
| `tests/` | Tests unitaires et test de bout en bout. |

## Réglages ajoutés (version 1.1)

- **Export** : bouton *Parcourir…* qui ouvre la fenêtre Windows de choix de dossier (elle peut
  apparaître derrière le navigateur).
- **Zooms & effets** : transition aux coupes (petit zoom ou glissement flouté, avec son), effets
  *Impact*, *Encadré*, *Texte animé*, *Graphique* (saisir les valeurs : `30, 55, 80`).
- **Audio** : durée de la musique, baisse de la musique sur les punchlines, protection
  anti-saturation (limiteur appliqué seulement si la crête mesurée dépasse l'objectif),
  import d'un **dossier** de SFX (catégorie devinée d'après le nom du fichier).
- **B-roll** : import d'un **dossier** de médias, choix du coin de l'incrustation pour ne pas
  couvrir le visage.

## Cadrage, étalonnage et typographie (version 1.2)

### Zooms centrés sur le visage
- Les zooms avant et arrière suivent une courbe douce (vitesse nulle au début et à la fin) ;
  un zoom arrière refait exactement le chemin inverse du zoom avant. Deux zooms qui se
  chevauchent sont fondus (0,5 s) au lieu de sauter.
- Le cadrage ne laisse jamais de bande noire, garde le front et le menton dans l'image et
  limite le grossissement si le visage est déjà grand.
- La position du visage vient soit de la **détection automatique** (voir « Détection
  automatique du visage » plus bas), soit de repères posés à la main : onglet *Zooms & effets* → *Cadrage sur le visage* → **Marquer le
  visage**, puis cliquer sur le visage dans l'aperçu (un repère à chaque moment où la personne
  bouge). Entre deux repères, la position est interpolée et lissée. Sans repère, le zoom se
  centre sur le point d'ancrage réglé.
- Réglages : douceur, recentrage (0 = aucun, 1 = visage au centre), hauteur des yeux visée,
  taille du visage.

### Étalonnage (LUT)
- Onglet **Étalonnage** : choisir une LUT de la bibliothèque, régler l'intensité
  (0 % = image d'origine, 100 % = look complet), comparer avant/après avec le curseur.
  Chaque B-roll a son propre réglage. *Réinitialiser* remet l'image d'origine.
- L'aperçu d'une image est calculé dans le navigateur ; le rendu final est fait par FFmpeg
  avec la même formule (écart mesuré ≤ 1 niveau sur 255). *Préparer l'aperçu étalonné* permet
  de voir la vidéo étalonnée dans le lecteur (environ 100 s pour 30 s de vidéo sur ce PC).
- Les versions étalonnées sont mises en cache dans le dossier `graded/` du projet ;
  l'original n'est jamais modifié.

### HDR et espaces colorimétriques
- Tout le pipeline est **SDR Rec.709, 8 bits**. Une LUT créative est un *look*, pas du HDR.
- Les métadonnées couleur de chaque vidéo sont lues (matrice, transfert, primaires, plage,
  profondeur). Une source HDR (PQ / HLG) ou Rec.2020 est **refusée** pour l'étalonnage, avec
  un message, plutôt que de produire de fausses couleurs.
- Un vrai export HDR demanderait : encodage 10 bits (HEVC Main10 ou ProRes), métadonnées
  PQ/HLG et Rec.2020, conversion de tons (tone mapping) et de gamut, et une composition en
  10 bits — Remotion compose en 8 bits. Non prévu à ce stade.

### Typographie
- Presets : **Clean**, **Bold**, **Cinematic**, **Futuristic Gloss** (brillance discrète) et
  **Glam Gloss** (plus brillant, à choisir explicitement). Palette marine, jaune, blanc, gris ;
  aucun rose imposé (l'ancien thème rose reste disponible au choix).
- Réglables : police des mots-clés, couleur et épaisseur du contour, ombre, lueur, reflet.
  Toute modification manuelle passe le preset en *Personnalisé*.
- Seules des polices installées sur ce PC sont proposées ; un badge signale une police absente.
  Au rendu, une police manquante est signalée dans le journal (« Police indisponible au rendu »).

## Corrections et nouveautés (version 1.3, nuit du 13 octobre 2026)

### Aperçu : phrases qui revenaient en arrière (corrigé)
Sur une vidéo longue (8 min 17 s, 124 coupes), l'aperçu rejouait des morceaux de phrase : la
vidéo était ramenée de 0,7 à 0,9 s en arrière environ toutes les 1,2 s. Cause mesurée : l'éditeur
entier se ré-affichait à chaque image, ce qui saturait le navigateur ; le lecteur recalait alors
la vidéo en arrière. Après correction : **0 retour en arrière** en 25 s de lecture, au début, au
milieu et à la fin, et lecture en temps réel. Le fichier exporté n'était pas concerné (le rendu
est calculé image par image). Une courte attente reste possible à certaines coupes dans l'aperçu.

### Transcription : mode Rapide ou Précis
| Mode | Réglage | Mesuré sur ce PC (extrait de 8 s) |
|---|---|---|
| Rapide (défaut) | modèle medium compressé (q5_0), décodage simple, 2 fils | 114 s |
| Précis | modèle medium complet, 5 hypothèses, 2 fils | 179 s |
Le texte obtenu était identique sur l'extrait testé, mais le mode Rapide peut moins bien reconnaître
des mots rares ou des noms propres : relisez la transcription. Une transcription n'est **jamais
relancée** pour un changement de couleur, de zoom, de police ou de thème : le bouton indique
« Retranscrire (forcer le recalcul) » quand rien n'a changé. Vos corrections de mots sont conservées.

### Réduction du bruit de fond (onglet Audio)
Désactivée / Modérée / Forte. Mesuré sur une voix avec un bruit de fond à −40 dB : le bruit
descend à −50 dB (modérée) ou −60 dB (forte), le niveau de la voix ne bouge presque pas.
*Préparer l'aperçu traité* crée une copie dans `denoised\` (l'image n'est pas réencodée,
quelques secondes) ; l'original n'est jamais modifié et « Désactivée » le rétablit aussitôt.
**À écouter** : une réduction forte peut adoucir les consonnes (s, ch, f).

### Musique
Liste fondée sur les fichiers réellement présents (importés dans le projet ou dans
`public\assets\music\` + *Actualiser le catalogue*). Pour la musique choisie :
*Suggérer un volume mesuré* mesure la sonie de la voix et de la musique (LUFS) et propose un volume
pour rester environ 12 dB sous la voix (18 dB sans ducking), avec l'explication du calcul ;
*Retirer du montage* enlève la musique sans supprimer le fichier. Si aucune musique n'existe,
l'interface le dit (rien n'est téléchargé).

### Polices des assets
Déposez des polices `.ttf` ou `.otf` (ou `.woff`/`.woff2`) dans `public\assets\fonts\`, puis
*Actualiser le catalogue* dans `/library`. Elles apparaissent dans les menus de police avec leurs
graisses et sont chargées dans l'aperçu comme dans l'export. Le dossier est vide aujourd'hui.

### Interface et export
- Charte bleu nuit et jaune ; boutons : vert = action principale, bleu = secondaire, rouge =
  annuler/supprimer, jaune = élément sélectionné.
- Le débit audio n'est plus réglable (AAC 192 kb/s à l'export, adapté aux réseaux sociaux).
- Onglet Assistant : explique ce qu'il analyse (le plan de montage, pas le sens de la vidéo),
  marqué expérimental, peut être masqué. Accepter ajoute réellement l'élément au montage.

### Détection automatique du visage
- Onglet *Zooms & effets* → *Cadrage sur le visage* → **Position du visage** :
  - **Manuel** (par défaut, et pour tout projet ou profil plus ancien) : repères cliqués, comme avant ;
  - **Automatique** : bouton **Détecter le visage** (puis *Relancer la détection*), avec une
    estimation de durée mesurée sur ce PC.
- L'analyse est faite en local : FFmpeg extrait 5 images par seconde, le modèle YuNet cherche le
  visage dans chacune. Aucune image ne quitte le PC. Elle peut être annulée : l'ancien résultat
  est alors conservé. C'est une tâche lourde : elle attend la fin d'une transcription ou d'un rendu.
- Résultat : « Visage trouvé sur P % des images ». Sous l'aperçu, une bande montre, dans la vidéo
  **montée**, où le visage est trouvé (vert) ou perdu (gris). Perdu : le zoom garde la dernière
  position une seconde, puis revient doucement au point d'ancrage.
- Le mode Automatique ne retombe jamais en silence sur les repères manuels : si l'analyse n'a pas
  été lancée ou n'a rien trouvé, un avertissement le dit et les zooms visent le point d'ancrage.
  Les repères manuels restent enregistrés et reviennent en mode Manuel.
- Vitesse mesurée sur ce PC (i5-7200U), vidéo verticale de 24,9 s : 14,2 s de calcul seul
  (≈ 34 s par minute de vidéo), 27,7 s lancée depuis l'éditeur ouvert (le lecteur utilise aussi
  le processeur). Résultat : visage trouvé sur 125 images sur 125. Test de bout en bout
  (vidéo de 30,6 s) : 153 images sur 153 en 13,4 s, soit ≈ 26 s par minute de vidéo.

### Scènes graphiques et pauses éditoriales (onglet Scènes)
Le montage peut alterner entre trois modes :
- **Visage** : la vidéo de la personne (par défaut), éventuellement avec un **bandeau de nom** ;
- **Scène graphique** : une composition plein écran remplace l'image de la personne (carte avec
  titre et logo, chiffre, étapes ou dates…) ;
- **Pause éditoriale** : une phrase courte ou un mot-clé, sobre, quand aucune illustration n'existe.

Pendant une scène, la vidéo continue dessous : **la voix n'est jamais coupée** et reste synchronisée,
la durée du montage ne change pas. Une scène est rattachée à des **mots** de la transcription : elle
suit les coupes de silence, et si ses mots sont coupés elle est retirée avec un avertissement.

**Propositions** — calculées à partir de la transcription existante (aucune nouvelle transcription,
aucun service en ligne). Ce sont des **règles simples**, pas une compréhension du sens :
« je m'appelle + Nom » → bandeau ; « lycée / école / entreprise… + Nom » → carte ; chiffres, dates,
suites d'étapes (« d'abord… ensuite… enfin ») ; question au spectateur, contraste (« pas seulement »,
« transforme »), conclusion (« voilà », « en résumé ») → pause éditoriale ; phrase émotionnelle → on
garde le visage. Chaque proposition affiche sa phrase, son intervalle (source et montage), sa règle et
sa confiance. Rien n'est ajouté sans **Accepter** ; **Rejeter** la retire ; **Garder le visage**
enregistre le choix sans afficher la scène. Pas une scène par phrase : 1,5 s minimum entre deux
scènes, 45 % du montage au plus, rien de plein écran pendant la première seconde.

**Images** — une image n'est proposée que si un fichier **local** porte le nom prononcé en entier
(ex. `lycee-x-logo.png` pour « lycée X ») ; sinon la carte est typographique. Aucun logo ni aucune
photo n'est inventé. Les images disponibles aujourd'hui sont celles de la bibliothèque (logos
DR STUDIO, Google, WhatsApp) et les logos importés dans le projet.

**Six styles** (familles de composition, pas des images) : Éditorial blanc, Premium sombre,
Information / éducation, Typographie dynamique, Chronologie / parcours, Carte illustrée. Polices
utilisées : Playfair Display, Cinzel, Anton, Archivo, Archivo Condensed (présentes dans
`public\assets\fonts`), chargées pour l'aperçu comme pour l'export.

**Palette** — une palette commune à toutes les scènes du projet (8 palettes proposées, ou 4 couleurs
au choix : fond, texte, accent, secondaire), modifiable scène par scène. Le contraste est vérifié
(texte ≥ 4,5:1, accent ≥ 3:1) ; un texte secondaire trop pâle prend automatiquement la couleur du texte.

**Modifier une scène** — mise en page, style, textes, étapes, image locale, entrée (fondu, montée
légère, révélation), sortie (fondu, rapide), couleurs propres, « Remplacer par une pause éditoriale »,
« Appliquer ce style aux scènes compatibles », « Supprimer ». Les scènes acceptées sont enregistrées
dans le projet : un nouveau calcul des propositions ne les efface pas, et un profil de montage ne les
touche pas. Une bande jaune sous l'aperçu montre les scènes dans le montage (clic = y aller).

**Cohabitation** — sous-titres masqués pendant une scène qui affiche déjà ≥ 70 % des mots prononcés
(réglable) ; sinon la composition se place au-dessus de la bande des sous-titres. Les effets dessinés
pour la vidéo (cadres, flèches, textes animés, Lottie) sont masqués pendant une scène plein écran,
avec un avertissement ; barre de progression et fondus restent. Une scène s'affiche au-dessus d'un
B-roll plein écran qui la chevauche (avertissement).

### Système de design (palettes, dégradés, grilles, polices)
Détail complet, tableaux générés depuis le code : [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).
- **Sous-titres** : 14 palettes avec aperçu réel ; les rôles (texte, mot important, contour, bandeau)
  sont choisis par le contraste ; une couleur ajoutée pour la lisibilité est signalée « dérivée ».
- **Scènes** : 8 palettes graphiques, 9 dégradés (seulement sur titres, chiffres et mots-clés par
  défaut), 6 grilles choisies selon le contenu, la durée et le format (ou imposées), marges de
  sécurité 9:16 / 16:9 / 1:1, aperçu d'une proposition avant de l'accepter.
- **Polices demandées** (Comming, Godplan, Branche, Sigana, Tungsten, Kirgina) : toutes commerciales,
  **aucune téléchargée** ; alternatives libres déjà présentes : Anton, Archivo Condensed /
  ExtraCondensed / Expanded. `Playfair.ttf` est identique au fichier officiel de Google Fonts ; sa licence
  (SIL OFL 1.1) est jointe : `Playfair-OFL.txt`.

### Interface (version 1.4)
- **Barre d'étapes** en haut des réglages : 1 Profil et coupes · 2 Sous-titres · 3 Habillage · 4 Export,
  avec l'état réel de chaque étape (✓ quand c'est fait). L'étape Habillage regroupe Zooms & effets,
  Scènes, B-roll, Polices, Audio, Étalonnage, Thème et Assistant.
- **Aperçu** et **Exporter le MP4** toujours accessibles dans l'en-tête du projet.
- **Polices** (étape Habillage) : les polices réellement présentes, avec aperçu réel, graisses, licence et
  usages conseillés ; boutons pour les sous-titres, les mots-clés, les titres et le texte des scènes ;
  taille, interligne, espacement et couleur des sous-titres réglés en direct.
- Téléphone : mise en page sans débordement ; zoom autorisé. Détail de l'audit : [docs/AUDIT-UX.md](docs/AUDIT-UX.md).

### Espace disque
Le disque C: est presque plein. Un rendu demande au moins 2 Go libres ; une copie débruitée a
la taille de la vidéo source.
