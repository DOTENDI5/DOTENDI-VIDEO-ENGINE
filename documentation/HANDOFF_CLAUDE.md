# HANDOFF_CLAUDE — reprise du moteur DOTENDI / DR STUDIO par un nouveau compte Claude

Rédigé le 07/11/2026. Document autonome : lis-le en premier, puis les fichiers qu'il cite. Il distingue faits vérifiés, hypothèses et propositions.

## 1. Objectif
Logiciel LOCAL (Windows) qui automatise le montage de vidéos courtes face caméra (DOTENDI Facecam, puis clients DR STUDIO) : silences et coupes, transcription française locale, sous-titres, visage et cadrage vertical, zooms, transitions, effets, scènes graphiques, sound design, export MP4 vérifié (1080×1920, 30 i/s par défaut). Cible à long terme (`ROADMAP.md`) : partir d'un dossier de rushes, choisir le meilleur hook et les meilleures prises, livrer vidéo + projet éditable + rapport QC. Identité : bleu nuit, jaune, tons neutres.

## 2. Architecture (détail : `ARCHITECTURE.md`, `PIPELINE.md`)
`src/editor` moteur pur (EditPlan unique) → `src/server` (jobs, pipeline, Whisper, visage, rendu) → `src/remotion/AutoEdit` (composition) + FFmpeg (audio, LUT, QC). Interface Next.js `src/app/editor`. Données dans `workspace/` (ignoré par Git).

## 3. Technologies (versions : `inventaires/dependances.md`)
Node 24.21.0, Next.js 16.3.3, React 19.3, Remotion 4.0.526, FFmpeg 9.0.1, whisper.cpp (ggml-medium), onnxruntime-node + YuNet, zod, TypeScript 5.9.3.

## 4. Fonctionnalités et styles
`FONCTIONNALITES.md` : 47 lignes, niveaux de preuve A (E2E du 25/10) / B (tests) / C (code sans preuve) / D (non implémenté). `STYLES_ET_PRESETS.md` : 8 styles de sous-titres, 4 presets de montage, 13 zooms, 6 scènes, 11 gabarits B-roll, 20 styles du pack acheté.

## 5. Installation, lancement, premier rendu
`ENVIRONNEMENT.md`. Résumé : `npm.cmd ci` ; ressources hors Git à recréer (whisper.cpp + modèle, YuNet ONNX, médias de test) ; `npm.cmd run editor` → http://127.0.0.1:3000/editor ; importer une COPIE d'un rush.

## 6. Tests
`TESTS_ET_QUALITE.md`. Le 07/11/2026 : 690 tests sur 690 réussis (`node --test`, un processus à la fois). Typecheck/lint/build/E2E : voir ce fichier pour les résultats datés.

## 7. Fichiers et zones sensibles — ne pas modifier sans raison ni accord
`dotendi-web/`, `C:\DR_STUDIO_PUB\` (lecture seule des assets), `carousel-dotendi/`. Cœur : `src/editor/plan.ts`, `scenes.ts`, `sfx.ts`, `transcript.ts`, `src/server/pipeline.ts`, `src/remotion/AutoEdit/AutoEdit.tsx`, `tests/e2e/pipeline.e2e.ts`, `.gitignore`. Données : `workspace/`, `.n8n/` (contient une base SQLite : jamais publiée), `.env.local`, `env/test/.env.test.local`.

## 8. Problèmes connus
`LIMITES_ET_BUGS.md`. Les trois à retenir : (1) relecture humaine obligatoire de la transcription ; (2) aucun rendu n'est jugé à l'écoute — l'utilisateur doit écouter ; (3) licence Remotion et droits des ressources à vérifier avant diffusion commerciale.

## 9. Contraintes matérielles
i5-7200U, ≈7,9 Go de RAM (≈330–520 Mo libres observés le 07/11 avec le navigateur ouvert), rendu ≈9 s de calcul par seconde de vidéo, Whisper medium ≈9 × la durée. Une seule tâche lourde à la fois. Ne pas lancer rendu et Whisper ensemble.

## 10. Décisions (détail : `HISTORIQUE_DES_DECISIONS.md`)
Un seul EditPlan ; moteur pur ; bandeau de nom toujours uni ; relecture humaine ; musique en 3 états de droits ; médias/modèles jamais versionnés ; pas d'écrasement d'export ; `npm.cmd` ; earshot rejeté ; Openverse seulement comme source de recherche validée par un humain ; garder `project.json` ; 3 tentatives de correction automatique maximum (cible).

## 11. Prochaines tâches (`ROADMAP.md`)
P0 sauvegarde vérifiable et décision remote ; P1 QC étendu (2 lignes, zones de sécurité, écoute, exports horizontal/carré) ; P2 séparation des profils ; P3 scanner multi-fichiers ; P4 multi-prises/narration ; P5 correction automatique ; P6 livrables.

## 12. Règles de protection (reprises de `CLAUDE.md` / `AGENTS.md`)
Préserver tout changement local et fichier non suivi. Jamais `git reset --hard`, `git clean`, `git stash`, `git checkout -- .`, suppression massive. Aucun commit/push/remote sans accord explicite. Aucun service payant ni envoi externe. Tester sur copies. Prouver la cause avant de corriger. Ne jamais présenter une hypothèse comme un fait ni un test non exécuté comme réussi. Écrire en français, préférences utilisateur : direct, dire quand on ne sait pas, signaler ce qui doit être vérifié, ne pas céder sans nouvel argument.

## 13. Documents existants à lire (dans l'ordre)
1 `CLAUDE.md`, `AGENTS.md` ; 2 `docs/REPRISE-CLAUDE-DR-STUDIO.md` ; 3 `docs/ETAT-PROJET-DR-STUDIO.md` ; 4 `docs/AGENT_ARCHITECTURE.md` ; 5 `studio/DR_STUDIO_VIDEO_SYSTEM.md`, `studio/REGLES-MONTAGE-VIDEO-DR-STUDIO.md`, `studio/CLOUD-PREPARATION.md` ; 6 `EDITEUR.md` ; 7 `docs/orchestration/*`, `docs/motion-design/*`. Le cahier des charges est `C:\Users\PC\Documents\CAHIER_DES_CHARGES_DOTENDI_FACECAM.md` (copie dans le projet claude.ai « MONTAGE VIDEO AUTOMATIQUE »).

## 14. PROMPT À COPIER DANS LE NOUVEAU COMPTE CLAUDE PRO
```text
Tu es l'ingénieur logiciel principal et l'architecte technique du projet DOTENDI Facecam / DR STUDIO
(moteur local de montage vidéo automatique, Windows, dépôt C:\Users\PC\DOTENDI, Next.js + Remotion +
FFmpeg + whisper.cpp ; utiliser npm.cmd).

Ne reconstruis rien. Commence par lire, SANS RIEN MODIFIER, dans cet ordre :
1) documentation/HANDOFF_CLAUDE.md
2) documentation/README.md, ARCHITECTURE.md, PIPELINE.md, FONCTIONNALITES.md, LIMITES_ET_BUGS.md, ROADMAP.md
3) CLAUDE.md, AGENTS.md, docs/REPRISE-CLAUDE-DR-STUDIO.md, docs/ETAT-PROJET-DR-STUDIO.md
Puis VÉRIFIE dans le vrai code (git status --short, git log -5, inventaire de src/, lecture des modules cités)
tout ce que ces documents affirment : ils peuvent être en retard sur le code. Distingue toujours fait vérifié,
hypothèse et proposition. N'affirme jamais qu'une fonction marche sans preuve (test exécuté ou lecture du code).

Règles absolues : ne modifie, supprime, déplace ni remplace aucun fichier sans mon accord explicite ; aucun commit,
push, reset, clean, stash ; ne touche jamais à dotendi-web/, C:\DR_STUDIO_PUB\, carousel-dotendi/ ; tests sur
COPIES de rushes ; ne publie aucun secret ni ressource sans licence vérifiée ; une seule tâche lourde à la fois
(RAM 7,9 Go) ; pas de refactorisation générale.

Réponds en français, directement : première phrase = la chose la plus utile. Dis quand tu ne sais pas et signale
ce que je dois vérifier. Si je me trompe, dis-le sans adoucir. Ne cède pas sans nouvel argument.

Rends-moi : (a) un résumé de l'état réel en 10 lignes maximum, (b) les écarts entre la documentation et le code,
(c) UNE seule prochaine étape concrète (objectif, fichiers, risques, vérifications, résultat attendu).
Attends mon accord avant toute écriture.
```
