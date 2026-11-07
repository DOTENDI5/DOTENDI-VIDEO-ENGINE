# DÉPENDANCES — synthèse

Le détail complet (35 dépendances, 20 devDependencies, versions résolues) est dans `inventaires/dependances.md`. Modèles, outils, polices, audio et pack acheté : `inventaires/ressources-modeles.md`. Variables d'environnement : `inventaires/variables-env.md`.

## Les dépendances essentielles (si l'un manque, rien ne se rend)
| Brique | Version | Pourquoi essentielle | Installation |
|---|---|---|---|
| Node.js | 24.21.0 observé | exécute tout, y compris les tests TypeScript natifs | installeur officiel |
| remotion + @remotion/bundler + @remotion/renderer + @remotion/cli | 4.0.526 | composition et rendu des images | `npm.cmd ci` |
| next, react, react-dom | 16.3.3, 19.3.0 | interface et API locales | `npm.cmd ci` |
| FFmpeg / ffprobe | 9.0.1 | silences, audio AAC, LUT, loudnorm, QC | PATH, `DOTENDI_FFMPEG`, ou `@ffmpeg-installer/ffmpeg` |
| whisper.cpp + modèle ggml-medium | q5_0 / q8_0 / complet | transcription locale | binaires + modèle à télécharger (hors Git) |
| onnxruntime-node + YuNet ONNX | 1.30.0 | détection de visage | `npm.cmd ci` + modèle (hors Git) |
| zod | 4.5.4 | validation des schémas | `npm.cmd ci` |

## Optionnelles
`@remotion/lambda` (rendu AWS, inutilisé), `@remotion/lottie` + `lottie-web` (animations), `@remotion/gif`, `@remotion/media`, `mediabunny` et ses codecs (lecture de conteneurs), `multer`, `@remotion/install-whisper-cpp`/`openai-whisper` (outils Remotion, le code réel appelle whisper.cpp).

## Services externes
| Service | Usage | Obligatoire | Coût |
|---|---|---|---|
| Aucun pour le montage de base | — | — | — |
| ElevenLabs | voix (module `src/voix`, non suivi) | non | payant |
| Claude / LLM (via `DOTENDI_CLAUDE_BIN`, `DOTENDI_LLM`) | cerveaux et missions | non | selon abonnement |
| n8n (local, `N8N_URL`) | relais d'événements | non | local |
| AWS Lambda | rendu distant | non | payant |
| Pexels / Pixabay | sources de B-roll (téléchargements manuels) | non | gratuit sous conditions |

## Scripts Python
Aucun script Python n'a été identifié dans le dépôt (les scripts sont en `.ts` et `.mjs`). La production Beauty Station a utilisé du Python dans un conteneur cloud séparé, hors dépôt.

## Reproduire l'installation
Voir `ENVIRONNEMENT.md` (section « Installation depuis zéro »). Tout ce que `npm.cmd ci` ne couvre pas est listé dans `inventaires/ressources-modeles.md` avec sa procédure de réinstallation.
