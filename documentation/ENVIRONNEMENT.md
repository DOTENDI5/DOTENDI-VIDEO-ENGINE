# ENVIRONNEMENT : installation, lancement, premier rendu

Version de la machine observée par `docs/ETAT-PROJET-DR-STUDIO.md` (25/10/2026) et revérifiée partiellement le 07/11/2026 : Windows 10, Intel i5-7200U, 8 281 864 Ko de RAM visibles (≈7,9 Go), disque C: avec Claude/Windows. **RAM libre mesurée le 07/11 : ≈ 331 Mo** (autres programmes ouverts) — ne lancer ni rendu ni Whisper dans cet état.

## Prérequis
1. Windows 10/11. 2. Node.js 24.x (observé 24.21.0). 3. npm (observé 11.19.0). 4. Git. 5. FFmpeg + ffprobe (observé 9.0.1 avec libx264) accessibles par le PATH, par `DOTENDI_FFMPEG`/`DOTENDI_FFPROBE`, ou via le paquet `@ffmpeg-installer/ffmpeg`. 6. Environ 15 Go libres : `.next` 1,35 Go, `whisper.cpp` 2,7 Go, `workspace` 6,9 Go à la date.

## Installation depuis zéro
```powershell
git clone <URL_DU_DEPOT> DOTENDI        # ou copier le dossier existant
cd DOTENDI
npm.cmd ci                              # reproduit package-lock.json (utiliser npm.cmd, PowerShell peut bloquer npm.ps1)
```
Ressources NON versionnées à recréer (voir `inventaires/ressources-modeles.md`) :
- `whisper.cpp/` avec au moins `ggml-medium-q5_0.bin` (mode rapide) ou `ggml-medium.bin`, plus les exécutables `main.exe`, `server.exe` ;
- `models/face_detection_yunet_2023mar.onnx` (232 589 octets) ;
- médias de test (`public/video-source.mp4`, absent du dépôt) ;
- polices et musiques DR STUDIO : liens vers `C:\DR_STUDIO_PUB\assets` (jonctions ; ce dossier ne doit jamais être modifié) ;
- pack Motion acheté (optionnel).
Copier `.env.example` vers `.env.local` (noms seulement ; le modèle complet proposé est `documentation/.env.example.propose`).

## Lancement
| Commande | Effet |
|---|---|
| `npm.cmd run editor` | Éditeur en mode développement sur http://127.0.0.1:3000/editor |
| `npm.cmd run editor:reseau` | Idem, écoute sur 0.0.0.0 (accès depuis un téléphone du même Wi-Fi) |
| `npm.cmd run editor:rapide` ou double-clic sur `Lancer-editeur.cmd` | Build puis serveur de production sur 127.0.0.1:3000 |
| `npm.cmd run remotion` | Studio Remotion |
Port utilisé : 3000. Un lanceur `site-mvp-test` (port 3100) est défini dans `.claude/launch.json` mais concerne un AUTRE projet.

## Premier rendu (procédure vérifiable)
1. Lancer l'éditeur, créer un projet, importer une COPIE d'un rush (sources : ne jamais utiliser l'original).
2. Détecter les silences, transcrire (≈ 9 × la durée en mode medium sur ce PC), relire la transcription (mots douteux signalés < 0,6).
3. Régler le preset (facecam-dynamique par défaut), vérifier l'aperçu, lancer le rendu final.
4. Contrôler le MP4 : `ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of compact "<MP4>"`.
Alternative automatisée : `npm.cmd run test:e2e -- --sans-transcription` (long ; copier l'ancien rendu avant car le dossier est effacé).

## Diagnostics rapides
| Symptôme | Piste |
|---|---|
| `npm.ps1 ... UnauthorizedAccess` | utiliser `npm.cmd` |
| FFmpeg introuvable | `GET /api/editor/tools` (`checkTools`) ; définir `DOTENDI_FFMPEG` |
| Whisper trop lent / mémoire | utiliser le mode rapide (q5_0) ; fermer le navigateur ; une seule tâche lourde |
| `no space left` pendant un rendu | `checkDiskSpace` dans `src/server/render.ts` ; libérer `workspace/` |
| Chemins avec accents/espaces | supportés (testés E2E) |
| Rendu très lent | normal : ≈9 s de calcul par seconde de vidéo |

## Secrets
Aucun secret n'est requis pour monter localement. Les clés (ElevenLabs, AWS, clés d'orchestrateur) ne vont que dans `.env.local` (ignoré). Voir `inventaires/variables-env.md`.
