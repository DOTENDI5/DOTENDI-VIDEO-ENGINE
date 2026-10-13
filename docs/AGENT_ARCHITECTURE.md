# Architecture multi-agents DOTENDI

Organisation de travail de Claude Code pour le logiciel de montage automatique DOTENDI
(`C:\Users\PC\DOTENDI`). Objectif : chaque agent a un domaine précis, un contexte limité, des
fichiers dont il est propriétaire et des critères de validation. Pas de dispersion, pas de
conflit de fichiers, pas de perte de contexte.

Hors périmètre, jamais modifiés : `C:\Users\PC\DOTENDI\dotendi-web\`, `C:\DR_STUDIO_PUB\`.

## 1. Audit (2026-10-13)

| Élément | Constat vérifié |
|---|---|
| Claude Code | 2.1.295, embarqué dans l'application de bureau (`%APPDATA%\Claude\claude-code\2.1.295\…\claude.exe`), absent du PATH |
| Agents | Format officiel : `.claude/agents/<nom>.md`, frontmatter YAML (`name`, `description` obligatoires ; `tools`, `skills`, `memory`, `color`…). Aucun agent existant avant cette mission |
| Skills | `.claude/skills/<nom>/SKILL.md`. Existant : `asset-intelligence` (bibliothèque de ressources), conservé |
| Skills Remotion officiels | Déjà présents : `.agents/skills/` (12 skills de `remotion-dev/skills`, verrouillés par `skills-lock.json`) et plugin `remotion` de l'application (`remotion:*`). **Non recopiés** (pas de doublon) : les skills DOTENDI y renvoient |
| CLAUDE.md | `@AGENTS.md` (règles Next.js). Hérité par les sous-agents, comme `AGENTS.md` |
| Mémoire d'agent | `memory: project` → `.claude/agent-memory/<agent>/` (versionnable). Dépend de la mémoire automatique de Claude Code |
| Limite importante | Un sous-agent **ne peut pas lancer d'autres sous-agents**. Le rôle de coordinateur est donc tenu par la **session principale** ; l'agent `dotendi-coordinateur` sert à planifier et relire (lecture seule) |
| Outils | Node 24.21.0, npm 11.19.0, Git 2.55.0, FFmpeg 9.0.1 (gyan.dev full), Remotion 4.0.526, whisper.cpp (avril 2024, `main.exe`), modèles `ggml-medium.bin` + `ggml-medium-q5_0.bin` |
| Contrôles | `npm test`, `npm run typecheck`, `npm run lint`, `npm run test:e2e`, `npm run build` |

## 2. Les agents

| Agent (fichier `.claude/agents/`) | Domaine | Skills préchargés |
|---|---|---|
| `dotendi-coordinateur` | Décomposer, ordonner, attribuer, relire, arbitrer. Lecture seule | `dotendi-commun` |
| `dotendi-remotion` | Compositions, plan de montage, timeline, caméra/zooms, sous-titres, polices, rendu | `dotendi-commun`, `dotendi-remotion-video` |
| `dotendi-diagnostic-video` | Saccades, phrases rejouées, sauts temporels, chevauchements, temps source/montage | `dotendi-commun`, `dotendi-video-debugging` |
| `dotendi-audio-ffmpeg` | Silences, niveaux, réduction de bruit, musique, ducking, SFX, bibliothèque de ressources | `dotendi-commun`, `dotendi-ffmpeg-audio`, `asset-intelligence` |
| `dotendi-whisper` | whisper.cpp, modèles, quantification, fils CPU, cache, progression, annulation | `dotendi-commun`, `dotendi-whisper-optimization` |
| `dotendi-interface` | React, charte bleu nuit/jaune, boutons, panneaux, Assistant, bibliothèque `/library` | `dotendi-commun`, `dotendi-react-typescript` |
| `dotendi-qualite` | Lint, TypeScript, build, tests, e2e, vérification MP4 et synchro | `dotendi-commun`, `dotendi-testing-release` |

Sept agents, comme demandé ; aucun agent supplémentaire.

## 3. Carte de propriété des fichiers

Règle : **un seul propriétaire par fichier pendant une tâche**. Tout agent peut LIRE tout le
dépôt ; il ne MODIFIE que ses fichiers, sauf délégation explicite du coordinateur écrite dans la
mission (« fichiers autorisés »).

| Propriétaire | Fichiers |
|---|---|
| Coordinateur (contrats partagés, intégration) | `src/editor/types.ts`, `src/editor/presets.ts`, `src/editor/validate.ts`, `src/server/pipeline.ts`, `src/server/projects.ts`, `src/server/jobs.ts`, `src/server/tools.ts`, `src/server/paths.ts`, `src/server/http.ts`, `src/server/proc.ts`, `src/app/api/**`, `package.json`, `package-lock.json`, `CLAUDE.md`, `AGENTS.md`, `docs/**`, `.claude/**`, `EDITEUR.md`, `BIBLIOTHEQUE.md` |
| Remotion | `src/remotion/AutoEdit/**`, `src/editor/{plan,timeline,camera,zoom,captions,effects,typography,face,face-detect-decode,face-strip,scenes,scene-proposals,color,design-system,workflow,font-library,asset-fonts,grading-plan,lut,math}.ts`, `src/server/{render,grading,face-detect}.ts`, `scripts/render-worker.mjs` |
| Diagnostic vidéo | Aucun fichier source. Écrit seulement des tests de régression `tests/editor/*.test.ts` **nouveaux** et des scripts `scripts/diag/**` ; le correctif est fait par le propriétaire (ou délégué explicitement) |
| Audio et FFmpeg | `src/editor/{silence,audio,sfx,denoise}.ts`, `src/server/{media,denoise,library}.ts`, `src/library/**`, `public/audio/**`, `public/assets/*.json` |
| Whisper | `src/server/whisper.ts`, `src/editor/{transcript,transcription-mode}.ts`, réglages dans `whisper.cpp/` (jamais les binaires ni les modèles) |
| Interface | `src/components/editor/**`, `src/components/library/**`, `src/app/editor/**`, `src/app/library/**`, `src/app/layout.tsx`, `styles/**` |
| Qualité | `tests/e2e/**`, `tests/fixtures/**`, `eslint.config.mjs`, `tsconfig.json` (avec accord du coordinateur). Ne modifie jamais `src/**` |

Tests unitaires : un fichier de test appartient au propriétaire du code qu'il teste
(`tests/editor/denoise.test.ts` → Audio). Le diagnostic peut AJOUTER un test, pas en modifier un.

Hors périmètre sans demande explicite : ancien modèle Next/Remotion (`src/app/page.tsx`,
`src/components/*.tsx` hors `editor`/`library`, `src/compositions/`, `src/lambda/`,
`src/remotion/` hors `AutoEdit`), `dotendi-web/`, `whisper.cpp/*.exe|*.bin`, `workspace/`.

## 4. Dépendances entre domaines

```
types.ts / presets.ts / validate.ts (coordinateur)
        │ contrats lus par tous
        ▼
silence.ts (audio) ──► timeline.ts (remotion) ──► plan.ts (remotion) ──► AutoEdit (remotion)
transcript.ts (whisper) ─────────────────────────▲          ▲
denoise.ts / sfx.ts / audio.ts (audio) ──────────┘          │
pipeline.ts (coordinateur) : orchestre silences → transcription → étalonnage → débruitage → rendu
components/editor (interface) : affiche le plan, appelle les routes src/app/api (coordinateur)
```

Conséquence : un changement de `types.ts` (nouveau réglage) passe par le coordinateur, qui
l'intègre AVANT de déléguer l'implémentation aux propriétaires.

## 5. Déléguer une mission

Toute mission confiée à un agent contient ces cinq rubriques (modèle complet dans le skill
`dotendi-commun`) :

1. **Objectif** — une phrase, résultat observable.
2. **Périmètre** — ce qui est dans / hors mission.
3. **Fichiers autorisés** — liste exacte (par défaut : les fichiers dont l'agent est propriétaire).
4. **Contraintes** — par ex. « pas de téléchargement », « ne pas toucher au rendu ».
5. **Critères de validation** — commandes à exécuter et résultat attendu.

Exemple :
> Agent `dotendi-whisper`. Objectif : afficher l'étape « extraction audio » séparément de la
> transcription. Périmètre : progression uniquement. Fichiers autorisés : `src/server/whisper.ts`.
> Contraintes : ne pas changer les arguments whisper.cpp. Validation : `npm test` vert,
> `npm run typecheck` sans erreur, message visible dans le journal d'un projet de test.

Chaque agent rend un rapport au format fixe (skill `dotendi-commun`) : fichiers lus/modifiés,
cause établie (preuve), changement, tests exécutés avec résultat, limites, hypothèses non
vérifiées.

## 6. Coordonner plusieurs agents

1. Le coordinateur (session principale) lit `git status` et protège le travail existant.
2. Il découpe la demande, identifie les fichiers touchés et leur propriétaire.
3. Ordre : contrats partagés (coordinateur) → producteurs (audio, whisper) → consommateurs
   (remotion) → affichage (interface) → qualité.
4. **Parallèle** seulement si les listes de fichiers autorisés sont disjointes ; sinon
   séquentiel. Jamais deux agents sur `pipeline.ts`, `types.ts` ou `Panels.tsx` en même temps.
5. Après chaque agent : le coordinateur relit le diff, lance `npm test` + `npm run typecheck`,
   puis commite (un commit par mission).
6. Conflit (deux agents veulent le même fichier) : le coordinateur tranche, consigne la décision
   dans le message de commit et redistribue.
8. Pendant une mission de validation (agent qualité), le coordinateur ne commite pas et ne
   modifie pas le dépôt : sinon les résultats ne portent plus sur l'état livré (constaté le
   2026-10-13). Ne jamais arrêter le processus d'un autre agent sans le prévenir.
7. Enquête (diagnostic) → rapport avec cause prouvée + test de régression rouge → mission de
   correction au propriétaire → test vert → qualité.

## 7. Validation de cette configuration

| Contrôle | Commande | Résultat attendu |
|---|---|---|
| Syntaxe agents et skills | `"%APPDATA%\Claude\claude-code\2.1.295\d2e29494ec83\claude.exe" plugin validate .claude --strict` | aucune erreur |
| Frontmatter | `node scripts/check-agents.mjs` | 7 agents, 7 skills DOTENDI, skills préchargés existants |
| Reconnaissance | redémarrer la session, puis demander « liste les agents disponibles » | les 7 `dotendi-*` apparaissent |
| Projet intact | `npm test`, `npm run typecheck`, `npm run lint` | verts |

Les dossiers `.claude/agents/` et de nouveaux skills sont détectés au **redémarrage** de la session
(documentation officielle : un nouveau dossier d'agents n'est pas surveillé avant redémarrage).
