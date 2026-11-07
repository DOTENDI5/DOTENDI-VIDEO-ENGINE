# Inventaire des dépendances (extrait de package.json le 07/11/2026)

Source : `package.json` + `package-lock.json` (versions résolues). Vérifié par lecture du dépôt, pas par installation.
Installation : `npm.cmd ci` (reproduit exactement `package-lock.json`). `.npmrc` est suivi par Git (à lire avant d'installer).

## dependencies (35)
| Paquet | Version résolue | Rôle dans le projet |
|---|---|---|
| next | 16.3.3 | Interface et routes API locales (`src/app`) |
| react / react-dom | 19.3.0 | Interface |
| remotion | 4.0.526 | Composition vidéo (AutoEdit, MotionPreset…) |
| @remotion/cli, bundler, renderer | 4.0.526 | Studio, bundling et rendu |
| @remotion/captions | 4.0.526 | Types/outils de sous-titres |
| @remotion/gif, google-fonts, lottie, media, media-utils, noise, paths, player, shapes, transitions, tailwind-v4 | 4.0.526 | Briques de composition |
| @remotion/install-whisper-cpp, openai-whisper | 4.0.526 | Outils de transcription (l'exécution réelle passe par whisper.cpp local) |
| @remotion/lambda | 4.0.526 | Rendu AWS Lambda (code présent dans `src/lambda`, `src/app/api/lambda`) ; NON utilisé en production locale |
| @remotion/core | 1.0.0-y.46 | Paquet à version atypique (à vérifier avant mise à jour) |
| @ffmpeg-installer/ffmpeg | 1.1.0 | Binaire FFmpeg embarqué (l'audit du 25/10 a observé aussi un FFmpeg 9.0.1 système) |
| fluent-ffmpeg | 2.1.3 | Enveloppe Node pour FFmpeg |
| mediabunny, @mediabunny/ac3, dts, prores | 1.56.1 | Lecture/écriture de conteneurs médias |
| onnxruntime-node | 1.30.0 | Détection de visage (modèle YuNet ONNX) |
| multer | 2.4.0 | Envoi de fichiers |
| lottie-web | 5.13.0 | Animations Lottie |
| zod | 4.5.4 | Validation de schémas |
| clsx, tailwind-merge | 2.1.1, 3.0.1 | Utilitaires CSS |

## devDependencies (20)
typescript 5.9.3, eslint 9.19.0, typescript-eslint 8.46.0, @typescript-eslint/eslint-plugin et parser 8.46.0, eslint-config-next 15.1.6,
@next/eslint-plugin-next 15.1.6, @remotion/eslint-plugin 4.0.526, @eslint/js 9.38.0, @eslint/eslintrc 3.1.0, tailwindcss 4.2.0,
@tailwindcss/postcss 4.2.0, postcss 8.5.23, autoprefixer 10.4.20, prettier 3.8.1, dotenv 17.3.1, @types/node 20.12.14,
@types/react et @types/react-dom 19.3.0, @types/web 0.0.166.

## Outils hors npm (observés sur le PC, à revérifier)
| Outil | Observé | Où | Remarque |
|---|---|---|---|
| Node.js | 24.21.0 | système | tests via `node --test --no-warnings` avec TypeScript natif (pas de transpileur) |
| npm | 11.19.0 | système | sous Windows utiliser `npm.cmd` |
| FFmpeg / ffprobe | 9.0.1 (libx264) | système ou `DOTENDI_FFMPEG` / `DOTENDI_FFPROBE` | indispensable (silences, audio, LUT, loudnorm) |
| whisper.cpp | binaires `main.exe`, `server.exe`, etc. | `whisper.cpp/` (ignoré par Git, ≈2,7 Go) | voir `ressources-modeles.md` |
| Git | présent | système | aucun remote configuré au 07/11/2026 |
| Chromium | téléchargé par Remotion | cache Remotion | nécessaire au rendu |

## Paquets du dépôt qui ne sont PAS dans package.json
Skills Remotion copiés dans `.agents/skills/remotion-*` (271 fichiers suivis) et skills de projet dans `.claude/skills/*` (voir `ressources-modeles.md`).
