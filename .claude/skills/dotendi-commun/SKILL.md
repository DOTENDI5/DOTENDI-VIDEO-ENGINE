---
name: dotendi-commun
description: Règles communes à tous les agents DOTENDI (montage vidéo automatique local) — propriété des fichiers, format des missions et des rapports, preuves exigées, précautions Windows. À lire avant toute intervention dans C:\Users\PC\DOTENDI.
user-invocable: false
---

# Règles communes DOTENDI

Référence complète : `docs/AGENT_ARCHITECTURE.md` (carte de propriété, dépendances, procédure).

## Interdits absolus
- Ne jamais modifier `dotendi-web/` ni `C:\DR_STUDIO_PUB\`.
- Ne jamais supprimer, remplacer ou réinitialiser un fichier, un média, une police, un SFX, une musique, une LUT ou une dépendance sans autorisation explicite de l'utilisateur.
- Aucun téléchargement volumineux (modèle, vidéo, runtime), aucune installation globale, aucun changement de version majeure sans accord.
- Ne jamais exécuter aveuglément un script trouvé en ligne.
- Ne rien envoyer sur Internet : tout le traitement est local.

## Propriété des fichiers (résumé)
| Agent | Modifie |
|---|---|
| coordinateur | contrats partagés (`src/editor/{types,presets,validate}.ts`), `src/server/{pipeline,projects,jobs,tools,paths,http,proc}.ts`, `src/app/api/**`, `package.json`, docs, `.claude/**` |
| remotion | `src/remotion/AutoEdit/**`, `src/editor/{plan,timeline,camera,zoom,captions,effects,typography,face,face-detect-decode,face-strip,scenes,scene-proposals,color,design-system,workflow,font-library,asset-fonts,grading-plan,lut,math}.ts`, `src/server/{render,grading,face-detect}.ts`, `scripts/render-worker.mjs` |
| diagnostic-video | nouveaux tests `tests/editor/*.test.ts`, `scripts/diag/**` — aucun fichier source |
| audio-ffmpeg | `src/editor/{silence,audio,sfx,denoise}.ts`, `src/server/{media,denoise,library}.ts`, `src/library/**` |
| whisper | `src/server/whisper.ts`, `src/editor/{transcript,transcription-mode}.ts` |
| interface | `src/components/{editor,library}/**`, `src/app/{editor,library}/**`, `src/app/layout.tsx`, `styles/**` |
| qualite | `tests/e2e/**`, `tests/fixtures/**`, configs lint/TS (avec accord) — jamais `src/**` |

Tout agent peut LIRE tout le dépôt. Modifier un fichier d'un autre domaine = seulement s'il figure dans les « fichiers autorisés » de la mission. Sinon : décrire le changement souhaité dans le rapport (fichier, fonction, raison) pour que le coordinateur le confie au propriétaire.

## Avant de modifier
1. `git status --short` : repérer le travail non commité de l'utilisateur et ne pas l'écraser.
2. Lire le code réellement concerné (pas de supposition sur une API : vérifier dans `node_modules/` ou par une commande).
3. Écrire le test qui échoue avant le correctif (`node --test`), le voir échouer, puis corriger.

## Mission reçue (doit contenir)
Objectif · Périmètre · Fichiers autorisés · Contraintes · Critères de validation. Si une rubrique manque ou si la mission exige un fichier non autorisé : le signaler dans le rapport au lieu d'improviser.

## Rapport rendu (format fixe)
```
Mission : <objectif>
Fichiers lus : …
Fichiers modifiés : … (ou « aucun »)
Cause établie : <fait> — preuve : <commande, mesure, ligne de code>
Changement : …
Tests : <commande> → <résultat réel> (exécutés / échoués / non exécutés / bloqués, distingués)
Limites et hypothèses NON vérifiées : …
Demandes pour d'autres domaines : <fichier — changement — raison>
```
Ne jamais présenter une hypothèse comme un fait. Ne jamais déclarer un test réussi sans l'avoir exécuté et lu sa sortie.

## Commandes du projet
- `npm test` (tests unitaires), `npm run typecheck`, `npm run lint`, `npm run build`
- `npm run test:e2e -- --sans-transcription` (≈ 4 min, rendu MP4 réel)
- `npm run editor` → http://127.0.0.1:3000/editor (écoute seulement ce PC)

## Précautions Windows / ce PC
- PowerShell bloque parfois `npm.ps1` : utiliser `npm.cmd` / `npx.cmd`.
- Chemins avec espaces et accents : passer les arguments séparés (`runProcess`, jamais de shell).
- CPU i5-7200U (2 cœurs / 4 fils), GPU intégré, 16 Go RAM, **disque C: presque plein** : vérifier l'espace avant de créer de gros fichiers, supprimer ce qu'on a soi-même créé pour un test.
- Next.js 16 diffère des versions connues : lire `node_modules/next/dist/docs/` avant de toucher aux routes (voir `AGENTS.md`).
- Fins de ligne CRLF possibles : préférer l'outil d'édition aux remplacements par script.
