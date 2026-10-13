# Boîte à outils de développement DOTENDI

Référence de l'environnement de développement. Organisation des agents : `docs/AGENT_ARCHITECTURE.md`.

## Outils détectés (vérifiés le 13/10/2026)

| Outil | Version | Emplacement / commande de vérification |
|---|---|---|
| Claude Code | 2.1.295 | embarqué dans l'application de bureau : `%APPDATA%\Claude\claude-code\2.1.295\…\claude.exe --version` (absent du PATH) |
| Node.js | 24.21.0 | `node -v` (exécute directement le TypeScript des tests) |
| npm | 11.19.0 | `npm.cmd -v` (utiliser `npm.cmd` si PowerShell bloque `npm.ps1`) |
| Git | 2.55.0.windows.5 | `git --version` |
| FFmpeg / FFprobe | 9.0.1 full (gyan.dev, WinGet) | `ffmpeg -version` ; filtres : `ffmpeg -hide_banner -filters` |
| Remotion | 4.0.526 (+ @remotion/player, renderer…) | `node -e "console.log(require('remotion/package.json').version)"` |
| Next.js | 16.3.3 | lire `node_modules/next/dist/docs/` avant de toucher aux routes (`AGENTS.md`) |
| whisper.cpp | binaires d'avril 2024 (`main.exe`, `quantize.exe`) | `whisper.cpp\main.exe -h` (options réelles) |
| Modèles Whisper | `ggml-medium.bin` 1,53 Go · `ggml-medium-q5_0.bin` 539 Mo (créé localement) | `ls whisper.cpp\*.bin` |
| onnxruntime-node | 1.30.0 | détection du visage (en pause), modèle `models\face_detection_yunet_2023mar.onnx` 232 Ko |

Filtres FFmpeg audio utiles présents : `afftdn`, `anlmdn`, `afwtdn`, `agate`, `highpass`,
`lowpass`, `adeclick`, `loudnorm`, `dynaudnorm`, `speechnorm`, `silencedetect`, `arnndn`
(ce dernier sans aucun modèle `.rnnn` installé).

## Skills et agents

| Ressource | Origine | Emplacement | Statut |
|---|---|---|---|
| Skills Remotion officiels (12) | `remotion-dev/skills` | `.agents/skills/` (+ `skills-lock.json`) | présents ; lus par les skills DOTENDI, non dupliqués |
| Plugin Remotion | plugin de l'application Claude | skills `remotion:*` | disponible dans les sessions de l'application |
| 7 skills DOTENDI | créés pour ce projet | `.claude/skills/dotendi-*/SKILL.md` | chargés (vérifié dans la liste des skills) |
| `asset-intelligence` | existant | `.claude/skills/asset-intelligence/` | conservé, préchargé par l'agent audio |
| 7 agents `dotendi-*` | créés pour ce projet | `.claude/agents/` | reconnus par Claude Code après redémarrage |

## Commandes de vérification

```
npm test                                  # tests unitaires (≈ 25 s)
npm run typecheck                         # TypeScript
npm run lint                              # ESLint (dossiers hors logiciel exclus)
npm run build                             # build Next.js de production
npm run test:e2e -- --sans-transcription  # rendu MP4 réel + vérification (≈ 4 min)
node scripts/check-agents.mjs             # agents, skills, propriété des fichiers
node --no-warnings scripts/inspect-face-model.ts   # entrées/sorties du modèle de visage
```
Validateur officiel : `"%APPDATA%\Claude\claude-code\2.1.295\d2e29494ec83\claude.exe" plugin validate .claude --strict`.

## Procédures de diagnostic éprouvées
- **Lecture de l'aperçu** : espion `seeking`/`waiting` injecté dans la page + `PerformanceObserver('longtask')` (skill `dotendi-video-debugging`).
- **Vitesse Whisper** : extrait de 8 s en WAV 16 kHz, machine au repos, comparer temps ET texte (skill `dotendi-whisper-optimization`).
- **Bruit** : RMS pendant les silences détectés via `aselect` + `astats` (skill `dotendi-ffmpeg-audio`).

## Précautions propres à cette machine
- CPU i5-7200U (2 cœurs / 4 fils) : whisper.cpp est plus rapide avec 2 fils qu'avec 4.
- GPU intégré Intel HD 620 : aucune accélération CUDA ; pas de runtime GPU à installer.
- **Disque C: presque plein** (≈ 6 Go libres) : un rendu exige 2 Go ; supprimer les fichiers de test créés.
- Fins de ligne CRLF dans certains fichiers : préférer l'outil d'édition aux remplacements par script.
- Ne jamais lancer une mesure de performance pendant un autre calcul lourd.

## Ce qui reste à évaluer (rien n'a été téléchargé)
| Option | Gain attendu | Coût | Décision |
|---|---|---|---|
| Modèle RNNoise `.rnnn` pour `arnndn` | débruitage spécialisé voix | ≈ 1 Mo, licence à vérifier | à demander à l'utilisateur |
| whisper.cpp récent (avec VAD) | sauter les silences, plus rapide | binaire ≈ 5 Mo, retests | à évaluer avec mesure |
| Modèle `large-v3-turbo` quantifié | meilleure précision | ≈ 0,5–1,6 Go, plus lent sur ce CPU | non recommandé ici |
| Mise à jour de Remotion | correctifs du Player | changement de version : tests complets | seulement si un bug l'exige |
