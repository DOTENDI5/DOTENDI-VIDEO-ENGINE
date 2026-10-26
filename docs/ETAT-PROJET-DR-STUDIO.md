# État du projet — logiciel de montage automatique DOTENDI / DR STUDIO

Mis à jour le 25/10/2026. Résultats **réellement exécutés** sur ce PC (Windows 10, i5-7200U, 7,9 Go de RAM, Node v24.21.0,
npm 11.19.0, FFmpeg 9.0.1, whisper.cpp `ggml-medium.bin`, libx264). Ce document distingue ce qui est prouvé de ce qui ne
l'est pas. Passation pour une nouvelle conversation : `docs/REPRISE-CLAUDE-DR-STUDIO.md`.

## 0. Objectif et architecture
Logiciel **local** qui automatise le montage de vidéos courtes face caméra pour DR STUDIO : silences et coupes,
transcription française, sous-titres dynamiques, détection du visage et cadrage vertical, zooms, transitions, SFX, scènes
graphiques, export MP4 vérifié. Identité de marque : bleu nuit / bleu marine et jaune, finition professionnelle ;
1080×1920 à 30 i/s pour le vertical.
- Interface Next.js 16 (`src/app`, `src/components/editor`), lancée par `npm.cmd run editor` → http://127.0.0.1:3000.
- Moteur pur et testable (`src/editor/*`) : `buildEditPlan` produit **un seul plan** utilisé par l'aperçu, les images
  fixes et l'export (pas de logique divergente).
- Serveur local (`src/server/*`) : projets, tâches annulables, FFmpeg, Whisper, visage, rendu (`pipeline.ts`).
- Rendu Remotion 4 (`src/remotion/AutoEdit/*`) + piste audio AAC par FFmpeg ; `verifyExport` contrôle chaque MP4 et un
  `<MP4>.plan.json` est enregistré à côté.
- Données : `workspace/` (non versionné) ; productions client dans `workspace/productions/` ; procédure studio dans
  `studio/DR_STUDIO_VIDEO_SYSTEM.md`.

## 1. Commandes de vérification
| Commande | Rôle | Résultat du 25/10 |
|---|---|---|
| `npm.cmd test` | tests unitaires (`tests/editor`, `tests/server`, `tests/library`) | **493 / 493 réussis** |
| `npm.cmd run typecheck` | TypeScript (`tsc --noEmit`) | **0 erreur** |
| `npm.cmd run lint` | ESLint | **0 erreur, 0 avertissement** |
| `npm.cmd run build` | build Next.js de production | **réussi** (compilation 111 s, 9 pages générées) |
| `npm.cmd run test:e2e` | import → silences → transcription Whisper → visage (dont annulation) → plan → scènes → rendu final → vérification | **réussi** (556 s, dont 275 s de transcription et 263 s de rendu) |
| `npm.cmd run test:e2e -- --sans-transcription` | idem avec la transcription de référence de 12 s (plus rapide) | non exécuté le 25/10 |
PowerShell peut bloquer `npm.ps1` : utiliser `npm.cmd`.

## 2. Défaut corrigé le 25/10 : « le dégradé est bien dans le plan exporté »
- **Symptôme** : `tests/e2e/pipeline.e2e.ts:124`, `actual: false`.
- **Cause établie** : le test n'ajoutait sa carte à dégradé explicite (`mint-eclipse`) que si **aucune** proposition de
  scène n'existait. Avec la transcription du 25/10, une proposition existait — un bandeau `nom` « DOTENDI » à 6 s —, la
  carte n'était donc pas ajoutée, et un bandeau `nom` n'est jamais plein écran, donc jamais en dégradé
  (`src/editor/scenes.ts` : `gid = !fullScreen || … ? null : …`). Le moteur se comportait correctement ; l'attente du test
  dépendait du hasard des propositions. Preuve : plan rejoué sur les artefacts de l'exécution en échec (projet
  `20261025-1657-44dcbe`) : propositions seules → `nom/uni` ; avec la carte → `nom/uni` + `carte/degrade`.
- **Correction** (aucune assertion retirée, une renforcée) :
  - `tests/e2e/pipeline.e2e.ts` : la carte est toujours ajoutée ; le test vérifie qu'elle est placée, que **son** fond est
    `degrade` avec l'identifiant `mint-eclipse`, et que tout bandeau `nom` reste `uni`.
  - `tests/editor/design-system.test.ts` : nouveau test unitaire « bandeau de nom : jamais de fond dégradé, même demandé ;
    une carte garde le sien ».
- **Vérifié** : test ciblé 46/46, suite 493/493, E2E réussi avec `scènes placées : … nom/…/uni … | e2e-carte carte/…/degrade`.

## 3. Rendu de test validé
`C:\Users\PC\DOTENDI\workspace\tests e2e\Dossier d'essai é à\exports\Vidéo d'essai été - montage.mp4` (+ `.plan.json`).
Source `public/video-source.mp4` non modifiée (taille vérifiée par le test). Ce dossier est **recréé à chaque E2E** (le test
l'efface au départ) : copier le MP4 ailleurs pour le garder.

| Contrôle (ffprobe / ffmpeg, indépendant du logiciel) | Résultat |
|---|---|
| Vidéo | H.264 High, 1080×1920, 30/1 i/s constant, yuv420p, 858 images |
| Audio | AAC LC, 48 kHz, stéréo |
| Durée | 28,60 s (source 30,60 s ; 9 segments après coupes) ; écart audio/vidéo 0 |
| Décodage complet | sans erreur |
| Écrans noirs (`blackdetect`) | aucun |
| Images figées (`freezedetect`, ≥ 1 s) | une à 25 s = carte graphique statique (attendu) |
| Sonie | −15,6 LUFS, crête −1,2 dBTP (normalisation désactivée dans le test) |
| Visuel (planche 1 i/s) | bandeau « DOTENDI » 6–8 s, carte en dégradé 23,7–26,9 s, sous-titres présents et dans le cadre |
| Écoute | **non faite** (Claude ne peut pas écouter) |

## 4. Fonctionnalités et niveau de preuve
| Fonction | Preuve |
|---|---|
| Import, copie de la source, chemins avec espaces et accents | E2E (25/10) |
| Silences et coupes (modes prudent / dynamique / personnalisé) | E2E + tests unitaires |
| Transcription Whisper locale + mots douteux signalés | E2E (78 mots, 4 passages signalés) |
| Correction manuelle d'un mot (identifiant et horodatages conservés) | tests unitaires ; utilisée sur VIDEO 24 (24/10) |
| Détection du visage, annulation sans écriture partielle | E2E (153/153 images, annulation vérifiée) |
| Plan, sous-titres, zooms, SFX, scènes et dégradés | E2E + tests unitaires |
| Rendu Remotion + AAC FFmpeg + vérification intégrée | E2E |
| Musique de fond | optionnelle ; **aucun fichier fourni dans l'E2E** (avertissement normal) ; testée sur VIDEO 16 et 24 avec un fichier de la bibliothèque |
| B-roll vidéo | non testé dans l'E2E |
| Voix off séparée | **non implémentée** (un projet = une source) |
| Réduction de bruit (afftdn) | implémentée ; non testée dans l'E2E ; écoute non faite |
| Export horizontal / carré | non testés en export réel |
| Vidéos > 3 min | non testées (2 min 33 testée le 21/10) |

## 5. Problèmes ouverts
1. **Erreurs de transcription non signalées** : sur l'E2E, « la stratégie du tutoriel » (confiance 0,98),
   « de concurrents » (0,68), « rentrer à viser » (0,60 / 0,85) apparaissent en sous-titres sans être signalées. La
   confiance Whisper ne détecte pas toutes les erreurs : **relecture humaine obligatoire** avant export. Les 4 passages
   signalés (« Je », « du », « des », « j'imagine ») sont à relire aussi.
2. **Aucune musique** dans l'E2E : voulu par le test ; pour une vraie production, fournir une musique dont les droits sont
   établis.
3. **Écoute humaine** de tout rendu (voix, SFX, musique) non faite.
4. Le contrôle `freezedetect` signale les cartes graphiques statiques : à interpréter, pas un défaut en soi.
5. Travail local non commité (sound design du 25/10, `.gitignore`, documents) : à commiter avec l'accord de l'utilisateur.

## 6. Reproduire un rendu de test
```bash
npm.cmd run test:e2e
```
Plus rapide (sans Whisper, transcription de référence de 12 s) :
```bash
npm.cmd run test:e2e -- --sans-transcription
```
Résultat dans `workspace\tests e2e\Dossier d'essai é à\exports\` ; journal du projet dans `projects\<id>\logs\projet.log`.
**Avant** de relancer l'E2E, copier le rendu précédent hors de ce dossier (il est effacé au départ), par exemple :
```powershell
$src = "C:\Users\PC\DOTENDI\workspace\tests e2e\Dossier d'essai é à\exports"
$dst = "C:\Users\PC\sauvegardes-claude\rendus-e2e\$(Get-Date -Format yyyyMMdd-HHmm)"
New-Item -ItemType Directory -Force $dst | Out-Null; Copy-Item "$src\*" $dst
```
Contrôle indépendant du MP4 :
```bash
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of compact "<MP4>"
```

## 7. Sauvegardes (vérifiées le 25/10 au soir)
| Élément | Emplacement | Preuve |
|---|---|---|
| Rendu de validation (copie permanente) | `C:\Users\PC\sauvegardes-claude\dotendi-20261025\rendu-validation\Vidéo d'essai été - montage.mp4` (+ `.plan.json`) | SHA-256 identique à l'original : `7f0fc714…38317170` (MP4), `25d4b1b0…4b652ff6` (plan) |
| Archive du projet (16 h 06) | `C:\Users\PC\sauvegardes-claude\dotendi-20261025\dotendi-20261025.tar` (1,47 Go) + `manifeste-sha256.txt` (513 lignes), `diff-fichiers-modifies.patch`, listes des fichiers modifiés / non suivis | antérieure au correctif E2E et aux documents du soir |
| Complément du soir | `…\dotendi-20261025\complement-soir\` : `tests/e2e/pipeline.e2e.ts`, `tests/editor/design-system.test.ts`, ce document, `diff-tests-soir.patch` | copies sans écrasement |
**Toutes ces copies sont sur le disque C:** : une copie sur support externe reste recommandée.

## 8. État Git et reprise
- Branche `perf/video-rendu-media`, dernier commit `0f47cd6`. **Aucun commit** du travail du 25/10 : 19 fichiers
  modifiés et 9+ non suivis (sound design, `.gitignore`, documents studio, correctif E2E, ce document, passation).
  Ne jamais lancer `git reset --hard`, `git clean`, `git stash` ou `git checkout -- .` : cela détruirait ce travail.
- Commit uniquement avec l'accord explicite de l'utilisateur.
- Risques connus : rendu lent sur ce PC (≈ 9 s de calcul par seconde de vidéo) ; RAM 7,9 Go (éviter rendu et Whisper
  en parallèle) ; le dossier E2E est effacé à chaque exécution ; 10 WAV suivis de provenance inconnue (voir
  `studio/CLOUD-PREPARATION.md`, à ne pas supprimer).
- Reprise : lire `docs/REPRISE-CLAUDE-DR-STUDIO.md`, puis `git status --short`, puis `npm.cmd test`.
