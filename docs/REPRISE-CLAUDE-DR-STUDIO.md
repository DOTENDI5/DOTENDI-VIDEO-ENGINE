# Passation — reprise du chantier DOTENDI / DR STUDIO par une nouvelle conversation Claude

Rédigé le 25/10/2026 à la clôture du chantier « stabilisation + sound design + validation E2E ». Document autonome :
il résume les décisions, causes et résultats ; le détail technique est dans les fichiers référencés.

## 1. Rôle et objectif
Tu es l'ingénieur principal de **DOTENDI**, logiciel **local** (Windows) de montage automatique de vidéos courtes face
caméra pour **DR STUDIO** : silences/coupes, transcription Whisper locale, sous-titres dynamiques, visage et cadrage
vertical, zooms, transitions, SFX, scènes graphiques, export MP4 vérifié. Identité : bleu nuit / bleu marine + jaune,
finition professionnelle, vertical 1080×1920 à 30 i/s. Ne pas changer arbitrairement ces choix éditoriaux.

## 2. Dépôt et environnement
- Dépôt : `C:\Users\PC\DOTENDI` — branche `perf/video-rendu-media`, dernier commit `0f47cd6`.
- Windows 10, i5-7200U, 7,9 Go RAM, Node v24.21.0, npm 11.19.0 (utiliser **`npm.cmd`**, PowerShell bloque `npm.ps1`),
  FFmpeg 9.0.1 (libx264), whisper.cpp + `ggml-medium.bin`, Next.js 16.3.3 (lire `node_modules/next/dist/docs/` avant
  d'écrire du code Next), React 19, Remotion 4.0.526. Shell de Claude : Git Bash → variables de chemin au format `C:\…`.
- Interdits : `dotendi-web/`, `C:\DR_STUDIO_PUB\` (lecture des assets seulement), `carousel-dotendi/`.

## 3. Choix techniques confirmés
- **Un seul plan** (`buildEditPlan` / `planForProject`) pilote aperçu, images fixes et export.
- Moteur pur dans `src/editor/` (testé par `node --test`), serveur local dans `src/server/`, rendu dans
  `src/remotion/AutoEdit/`. Chaque export écrit `<MP4>.plan.json` et passe `verifyExport` (codec, dimensions, durée,
  audio, écart A/V).
- Fonds de scène : dégradé seulement pour les scènes plein écran (`titre`, `chiffre`, `motCle`, ou dégradé explicite
  sur une carte) ; un bandeau `nom` est **toujours uni** (visage visible) — `src/editor/scenes.ts`.
- Mots douteux : confiance moyenne < 0,6 (`src/editor/transcript.ts`, `DOUBTFUL_CONFIDENCE`).
- SFX : rôles dans `public/assets/sfx-roles.json` (généré par `scripts/build-sfx-roles.ts`), placement dans
  `src/editor/sfx.ts`.

## 4. Fichiers à lire en premier
1. `CLAUDE.md`, `AGENTS.md` (règles), skill `dotendi-commun`, `docs/AGENT_ARCHITECTURE.md`.
2. `docs/ETAT-PROJET-DR-STUDIO.md` — état prouvé, résultats, sauvegardes, limites.
3. `studio/DR_STUDIO_VIDEO_SYSTEM.md` (production client), `studio/REGLES-MONTAGE-VIDEO-DR-STUDIO.md` (règles
   [CONFIRMÉE]/[TECHNIQUE]/[PROPOSITION], 7 questions ouvertes), `studio/CLOUD-PREPARATION.md`.
4. Code : `src/editor/plan.ts`, `scenes.ts`, `sfx.ts`, `transcript.ts`, `src/server/pipeline.ts`,
   `src/remotion/AutoEdit/AutoEdit.tsx`, `tests/e2e/pipeline.e2e.ts`.

## 5. État actuel précis
- **Non commité** (à préserver absolument) : 19 fichiers modifiés + fichiers non suivis — sound design du 25/10
  (`sfx.ts`, `src/library/sfx-roles.ts`, `public/assets/sfx-roles.json`, scripts `build-sfx-roles.ts` et
  `studio-sfx-verif.ts`, scène `depart` dans `src/editor/departure.ts`, `AutoEdit.tsx`, `pipeline.ts`, types/presets/
  validate/ScenesPanel, `tests/editor/sound-design.test.ts`), `.gitignore` (+ exclusions médias), documents studio,
  correctif E2E, ces deux documents. Vérifier avec `git status --short`.
- Validations **observées le 25/10** (non relancées à la clôture) : `npm.cmd test` 493/493 ; typecheck 0 erreur ;
  lint 0 problème ; build réussi ; `npm.cmd run test:e2e` complet réussi (Whisper 275 s, rendu 263 s).
- Ce que cela prouve : chaîne import → silences → transcription → visage (y compris annulation) → plan → scènes →
  rendu → vérification fonctionne sur un clip de 30 s avec chemins accentués. Ne prouve **pas** : musique, B-roll,
  réduction de bruit, exports horizontal/carré, vidéos > 3 min, qualité à l'écoute.

## 6. Correctif effectué à la clôture
- Symptôme : `tests/e2e/pipeline.e2e.ts` échouait sur « le dégradé est bien dans le plan exporté ».
- Cause prouvée : la carte de test à dégradé n'était ajoutée que si aucune scène n'était proposée ; la transcription
  du 25/10 proposait un bandeau `nom` (uni par construction). Moteur correct, test fragile.
- Correction : carte toujours ajoutée, vérifiée par son id (`e2e-carte`, `degrade`/`mint-eclipse`) + assertion que
  les bandeaux `nom` restent unis ; test unitaire ajouté dans `tests/editor/design-system.test.ts`. Aucune assertion
  retirée.

## 7. Rendu de validation et sauvegardes
- Copie permanente : `C:\Users\PC\sauvegardes-claude\dotendi-20261025\rendu-validation\Vidéo d'essai été - montage.mp4`
  (+ `.plan.json`) — H.264 1080×1920 30 i/s, AAC 48 kHz stéréo, 28,60 s, SHA-256 `7f0fc714…38317170`.
- Archive projet : `…\dotendi-20261025\dotendi-20261025.tar` + `manifeste-sha256.txt` (16 h 06, avant le correctif) ;
  complément : `…\dotendi-20261025\complement-soir\`. Tout est sur C: → copie externe recommandée.

## 8. Problèmes ouverts
1. Erreurs de transcription à confiance élevée non signalées (« tutoriel » 0,98 au lieu de « éditoriale »,
   « concurrents » 0,68, « rentrer à viser » 0,60/0,85) → **relecture humaine obligatoire** avant tout export client.
2. Aucune vérification à l'écoute (Claude ne peut pas écouter).
3. Fonctions non couvertes par l'E2E (liste §5) ; voix off séparée non implémentée.
4. `freezedetect` signale les cartes statiques (faux positif attendu).
5. Travail du 25/10 non commité.

## 9. Tâches par priorité
- **P0** : copie de `C:\Users\PC\sauvegardes-claude\dotendi-20261025\` sur support externe ; commit du travail du
  25/10 **après accord** de l'utilisateur (relire le diff, exclure médias et secrets).
- **P1** : écoute humaine du rendu de validation et d'une production réelle ; E2E ou test réel avec musique fournie
  (licence établie) et normalisation de sonie activée.
- **P2** : meilleure aide à la relecture de transcription (ex. signaler aussi les mots hors vocabulaire du client) —
  à concevoir avec l'utilisateur, ne pas modifier le seuil sans mesure.
- **P3** : tests réels exports horizontal/carré, vidéo > 3 min, B-roll, réduction de bruit ; voix off séparée
  (fonction nouvelle, à cadrer).

## 10. Commandes de contrôle
```bash
git status --short
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e -- --sans-transcription
```
`npm.cmd run test:e2e` (complet, ≈ 10 min, Whisper) seulement si la transcription ou le visage sont touchés, **après**
avoir copié le rendu précédent (commande PowerShell dans `docs/ETAT-PROJET-DR-STUDIO.md` §6). Interface :
`npm.cmd run editor` → http://127.0.0.1:3000.

## 11. Règles de protection
Préserver tout changement local et fichier non suivi ; jamais `git reset --hard`, `git clean`, `stash`, suppression
massive ou réinstallation destructrice ; ne supprimer aucun rush, projet, export, modèle Whisper, configuration ni les
WAV suivis ; aucun commit/push/remote sans accord explicite ; aucun service payant ni envoi externe ; une seule
transcription Whisper longue à la fois et seulement si nécessaire ; prouver la cause avant de corriger, tester chaque
correction, ne jamais présenter une hypothèse comme un fait ni un test non exécuté comme réussi.

## 12. Instruction initiale à copier dans une nouvelle conversation
```text
Tu reprends le projet DOTENDI / DR STUDIO dans C:\Users\PC\DOTENDI (logiciel local de montage vidéo
automatique, Next.js + Remotion + FFmpeg + whisper.cpp, Windows, utiliser npm.cmd).
Commence par lire, sans rien modifier : CLAUDE.md, docs/REPRISE-CLAUDE-DR-STUDIO.md, puis
docs/ETAT-PROJET-DR-STUDIO.md. Exécute ensuite git status --short et compare avec l'état décrit (travail du
25/10 non commité, à préserver). Ne fais aucun commit, reset, clean, stash ni suppression sans mon accord ;
ne lance pas Whisper inutilement. Résume-moi l'état en 10 lignes maximum et propose la prochaine tâche
prioritaire (section 9) avant toute modification.
```
