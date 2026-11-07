# Ressources, modèles et outils locaux

Inventaire du 07/11/2026 (lecture du disque). « Versionné » = suivi par Git. Les droits sont ceux connus dans les documents du dépôt ; **aucun n'a été revérifié juridiquement ici**. Vérifie ça avant toute publication.

## Modèles
| Ressource | Chemin | Taille | Versionné | Provenance / licence connue | Réinstallation |
|---|---|---|---|---|---|
| Whisper medium q5_0 (mode rapide) | `whisper.cpp/ggml-medium-q5_0.bin` | 514 Mo | Non (`/whisper.cpp/`, `*.bin`) | Poids Whisper convertis ggml ; licence MIT d'OpenAI Whisper à vérifier | télécharger depuis le dépôt ggml de whisper.cpp (modèle `medium`, quantisation q5_0) |
| Whisper medium q8_0 | `whisper.cpp/ggml-medium-q8_0.bin` | 785 Mo | Non | idem | idem (q8_0) |
| Whisper medium complet | `whisper.cpp/ggml-medium.bin` | 1 463 Mo | Non | idem | idem |
| Exécutables whisper.cpp | `whisper.cpp/main.exe`, `server.exe`, `stream.exe`, `bench.exe`, `quantize.exe`… + `whisper.dll`, `SDL2.dll` | ≈ 5 Mo | Non | whisper.cpp (licence MIT à vérifier) | binaires Windows de la release whisper.cpp |
| YuNet (détection de visage) | `models/face_detection_yunet_2023mar.onnx` | 232 589 o | Non (`*.onnx`) | OpenCV Zoo (licence MIT à vérifier) | télécharger depuis OpenCV Zoo ; `scripts/inspect-face-model.ts` inspecte le modèle |

## Outils
Node 24.21.0, npm 11.19.0, FFmpeg/ffprobe 9.0.1 (libx264), Git, Chromium de Remotion. Voir `dependances.md`.

## Polices (`public/assets/fonts/dr-studio/`, jonction vers `C:\DR_STUDIO_PUB\assets`, ignorées)
Disponibles : Anton (OFL.txt présent), Archivo (toutes graisses et largeurs, familles Condensed/Expanded/ExtraCondensed/SemiCondensed), Playfair Display, Cinzel. Demandées mais **non téléchargées** (licences commerciales) : Comming, Godplan, Branche, Sigana, Tungsten, Kirgina ; alternatives codées (Anton, Archivo Expanded/Condensed/ExtraCondensed). Police Inter SemiBold utilisée pour Beauty Station (hors dépôt).

## Audio
| Ressource | Chemin | Versionné | Droits |
|---|---|---|---|
| 5 WAV génériques (chime, impact, riser, tick, whoosh) | `public/audio/*.wav` | Oui | Provenance à confirmer ; `studio/CLOUD-PREPARATION.md` cite « 10 WAV suivis de provenance inconnue » |
| SFX Superforce (EarnEdits `ee-*`, `sf-*`) | `public/assets/sound-effects/superforce/` (≈ 80 fichiers listés) | Non (ignoré) | **Licence NON confirmée** (`superforce-sources.json`) |
| Rôles SFX | `public/assets/sfx-roles.json` (45 Ko), généré par `scripts/build-sfx-roles.ts` | Oui | Données dérivées du projet |
| Musiques DR STUDIO | `public/assets/music/dr-studio/` (jonction) | Non | Trois états : `verifiee`, `autorisee_proprietaire`, `non_autorisee` (`src/library/musique.ts`) ; voir `docs/MUSIQUE-AUTORISATION-2026-11-01.md` |

## Vidéos B-roll tierces (ignorées)
`public/assets/videos/b-roll/tiers/pexels` (16 fichiers) et `pixabay` (≈ 26 fichiers, versions normale et « sombre »). Registre : `public/assets/tiers-registre.json` (28 Ko, suivi). Les licences Pexels/Pixabay autorisent en général l'usage commercial mais interdisent la revente en l'état ; **vérifier chaque fichier avant publication**.

## Autres actifs
LUT : `public/assets/luts/chaud-doux-demo.cube`, `froid-contraste-demo.cube`, `identite-test.cube` (suivis). Lottie : `public/assets/lottie/demo-cercle-pulse.json`. Catalogues suivis : `asset-catalog.json` (714 Ko), `asset-metadata.json`, `asset-packs.json`, `superforce-catalogue.json`, `superforce-sources.json`.

## Pack « Motion Video Director 3.5.2 » (acheté)
Copié à l'identique dans `workspace/bibliotheque-motion/original` ; licence mono-utilisateur sans diffusion. 20 styles + 55 effets sonores lus par `src/motion-pack/catalogue.ts`. **Jamais publié.** Les 20 aperçus `workspace/apercus-styles/*.mp4` en dérivent.

## Skills et agents du projet
`.claude/agents/` : dotendi-audio-ffmpeg, coordinateur, diagnostic-video, interface, qualite, remotion, whisper (7). `.claude/skills/` : 30 dossiers (asset-intelligence, dotendi-* ×7, dr-* ×13, ext-* ×9). `.agents/skills/` : skills Remotion (remotion-best-practices, captions, create, docs, interactivity, maps, markup, multimedia, render, saas, studio, upgrade). `skills-lock.json` suivi.

## Gros dossiers locaux (non versionnés) et sauvegardes connues
`workspace/` ≈ 6,9 Go ; `.next/` ≈ 1,35 Go ; `carousel-dotendi/` 66 Mo (hors projet) ; `Claude outputs/` (BEAUTY_STATION_v1.mp4 et un zip de carrousels) ; sauvegardes du 25/10 dans `C:\Users\PC\sauvegardes-claude\dotendi-20261025\` (archive tar 1,47 Go, manifeste SHA-256).
