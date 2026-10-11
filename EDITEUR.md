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
3. **Transcription & sous-titres** : **Transcrire avec Whisper** (≈ 17 s de calcul par seconde de
   vidéo mesurées sur ce PC avec le modèle medium : une vidéo d'1 min ≈ 17 min ; l'estimation se met à jour). Cliquez un mot pour
   l'écouter et le corriger. On peut aussi importer un fichier SRT/VTT.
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
npm test            # 75 tests unitaires (coupes, timestamps, sous-titres, zooms, transitions, SFX, audio, chemins)
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm run test:e2e    # import → silences → transcription Whisper → rendu → vérification (≈ 10 min)
npm run test:e2e -- --sans-transcription   # même chose avec une transcription enregistrée (≈ 4 min)
```

## Outils utilisés (déjà présents, rien à réinstaller)

- **FFmpeg / FFprobe** (dans le PATH) : analyse, extraction audio, silences, sonie, normalisation.
- **whisper.cpp** : `whisper.cpp\main.exe` + `whisper.cpp\ggml-medium.bin`.
- **Remotion** (navigateur Chrome headless déjà téléchargé) : rendu des images et encodage H.264.

Chemins modifiables par variables d'environnement : `DOTENDI_FFMPEG`, `DOTENDI_FFPROBE`,
`DOTENDI_WHISPER_BIN`, `DOTENDI_WHISPER_MODEL`, `DOTENDI_WORKSPACE`.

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
