# Préparation du projet cloud DR STUDIO (Claude Code cloud)

État au 25/10/2026. **Rien n'a été publié, aucun remote n'existe.** Les commandes de ce document sont des exemples à
exécuter plus tard, après validation de l'utilisateur. Sources : audit de sécurité du 25/10 (conversation), `.gitignore`,
`git status`, `git check-ignore`, `node_modules/remotion/LICENSE.md`, `public/assets/asset-catalog.json`.

## 1. État Git connu
| Point | Valeur |
|---|---|
| Dépôt | `C:\Users\PC\DOTENDI\.git`, 66 commits (19/09 → 24/10/2026), aucun tag, aucun stash |
| Branche active / HEAD | `perf/video-rendu-media` / `0f47cd6` |
| Autres branches | `main` (`d63fb45`), `auto-editor`, `detection-visage`, `dr-studio-editor`, `interface-pro`, `scenes-graphiques` — toutes fusionnées dans HEAD |
| Remote | aucun |
| Travail non commité | 16 fichiers modifiés + 6 nouveaux (sound design et motion design du 25/10), plus `.gitignore` et ces deux documents (mission du 25/10) |
| Secrets | aucun trouvé dans l'arbre suivi ni dans l'historique (motifs de clés et jetons, URL à identifiants, entropie) ; seul `.env.example` |
| Gros objets dans l'historique | aucun objet > 1 Mo |

## 2. Contenu prévu du dépôt privé
- Code : `src/`, `scripts/`, `tests/`, `types/`, `styles/`, configurations (`package.json`, `package-lock.json`,
  `tsconfig.json`, `eslint.config.mjs`, `remotion.config.ts`, `next.config.js`, `postcss.config.mjs`, `.gitattributes`,
  `.gitignore`, `.npmrc`, `.prettierrc`, `.env.example`).
- Système de production : `studio/` (sauf `studio/paquets/*`), dont `DR_STUDIO_VIDEO_SYSTEM.md`,
  `REGLES-MONTAGE-VIDEO-DR-STUDIO.md`, `PROCEDURE-STANDARD.md`, `NOUVELLE-MISSION.md`, profils clients.
- Instructions Claude : `CLAUDE.md`, `AGENTS.md`, `.claude/agents/`, `.claude/skills/`, `.claude/launch.json`,
  `.claude/agent-memory/`, `.agents/skills/` + `skills-lock.json`.
- Documentation : `docs/`, `README.md`, `EDITEUR.md`, `BIBLIOTHEQUE.md`.
- Données légères : `public/assets/*.json` (catalogues, `sfx-roles.json`), `public/assets/luts/`, `public/assets/lottie/`.

## 3. Exclusions (vérifiées par `git check-ignore -v` le 25/10)
`workspace/` (rushes copiés, productions, exports, caches), `node_modules/`, `.next/`, `out/`, `whisper.cpp/`,
`models/`, `dotendi-web/`, `carousel-dotendi/`, `bundle-projet/`, `.superpowers/`, `.claude/settings.local.json`,
`.env*`, `*.pem`, les dossiers `public/assets/*/dr-studio`, et tout nouveau média ou archive (`*.mp4`, `*.mov`, `*.wav`,
`*.mp3`, `*.zip`, `*.7z`, `*.onnx`, `*.bin`…) quel que soit son dossier. Ces règles ne retirent rien de ce qui est déjà
suivi.

## 4. Jonctions Windows : ressources absentes d'un clone
| Dossier du dépôt | Cible locale | Dans un clone cloud |
|---|---|---|
| `public/assets/music/dr-studio` | jonction → `C:\DR_STUDIO_PUB\assets\MUSIC` (8 musiques) | absent |
| `public/assets/sound-effects/dr-studio` | jonction → `C:\DR_STUDIO_PUB\assets\SOUND EFFECTS` (24 SFX) | absent |
| `public/assets/videos/b-roll/dr-studio` | jonction → `C:\DR_STUDIO_PUB\assets\B-ROLLS` (5 B-rolls) | absent |
| `public/assets/fonts/dr-studio/` | copie (129 entrées de catalogue, dont Cinzel, Cormorant Garamond) | absent (ignoré) |
| `public/assets/images/dr-studio/` | copie (monogramme, logos SVG/PNG) | absent (ignoré) |
Conséquences : 17 des 20 sons de `public/assets/sfx-roles.json` sont dans une jonction ; le moteur ignore les fichiers
absents (`existsSync`), il ne resterait que les 3 sons racine de licence inconnue. Sans polices ni logo, un rendu cloud ne
respecterait pas l'identité DR STUDIO. Les tests ne lisent que des fichiers suivis : ils devraient passer dans un clone
(**hypothèse forte, non vérifiée par un clone réel**).

## 5. Ressources nécessaires à un rendu cloud
FFmpeg (version locale : 9.0.1), Chrome headless de Remotion, polices DR STUDIO, logo, musiques et SFX autorisés,
whisper.cpp + modèle ggml (≈ 1,5 Go pour medium) pour transcrire, modèle de visage YuNet. **Ce que fournit l'environnement
cloud n'a pas été vérifié.** Voie réaliste : le cloud pour le code, les tests et la documentation ; la transcription et le
rendu restent sur le PC local tant qu'un stockage privé des ressources n'existe pas.

## 6. Risques de licences et de contenu
| Élément | Constat (fichiers de licence existants seulement) | Gravité |
|---|---|---|
| `public/audio/*.wav` et `public/assets/sound-effects/*.wav` (10 fichiers suivis, 5 paires identiques) | entrés au commit `6fce02d` (11/10) ; aucun script générateur, aucun document de licence ; catalogue : « inconnue » | **bloquant pour publier l'historique** |
| Musiques et SFX Mixkit (`C:\DR_STUDIO_PUB\assets`) | provenance déduite du nom de fichier, licence non confirmée | non publiés (exclus) |
| Polices | 8 dossiers avec `OFL.txt` + `Playfair-OFL.txt` (local, non publiés) | faible |
| Remotion 4.0.526 | `LICENSE.md` : gratuit pour un particulier ou une entreprise ≤ 3 employés ; sinon « Company License » | à vérifier pour DR STUDIO |
| Next 16.3.3, React 19.3 | MIT | — |
| whisper.cpp, modèle YuNet | aucun fichier de licence présent localement (non publiés) | à documenter |
| `.agents/skills/` | source `remotion-dev/skills` (skills-lock.json), aucun fichier LICENSE | à vérifier |
| `docs/motion-library/sources/document-prompt-motion/` | prompts visant la galerie « Prompt Motion » (contenu tiers probable) | dépôt **privé** obligatoire |
| `package.json` (`author`), catalogues JSON, 8 documents | e-mail et chemins `C:\Users\PC` | faible en privé, à nettoyer pour un dépôt public |

## 7. Deux voies
| | A. Publier l'historique existant | B. Dépôt cloud propre à partir d'une copie validée |
|---|---|---|
| Principe | ajouter un remote au dépôt local et pousser `main` | copier l'arbre validé dans un nouveau dossier, `git init`, premier commit, pousser |
| Historique | 66 commits conservés dans le cloud | historique propre (1 commit) ; les 66 commits restent dans le dépôt local intact |
| WAV de licence inconnue | publiés via l'historique tant qu'ils ne sont pas résolus (les retirer plus tard ne les efface pas de l'historique) | non copiés |
| Prérequis | provenance des 10 WAV établie | aucun blocage technique ; copie contrôlée |
| Risque | réécriture d'historique nécessaire si les WAV doivent disparaître | deux dépôts à synchroniser ensuite (local → cloud) |

**Recommandation : voie B maintenant**, parce que les 10 WAV d'origine inconnue sont dans l'historique depuis le
11/10 et que les règles interdisent de publier un média aux droits inconnus. La voie A redevient possible si leur
provenance est établie (alors historique complet, plus simple à maintenir).

## 8. Procédure future (NE PAS exécuter sans validation)
Prérequis communs : commiter localement le travail du 25/10 (chemins explicites, jamais `git add -A`), puis
`npm test`, `npm run typecheck`, `npm run lint` verts.

Voie B (copie propre) :
```bash
git clone --no-hardlinks C:/Users/PC/DOTENDI C:/Users/PC/dotendi-cloud
```
```bash
cd C:/Users/PC/dotendi-cloud && rm -rf .git && rm -f public/audio/*.wav public/assets/sound-effects/*.wav
```
```bash
git init -b main && git add . && git status --short
```
Relire la liste (aucun média, aucun secret), puis `npm ci && npm test` dans la copie (le code de secours
`BUILTIN_SFX` qui cite `public/audio/*.wav` devra être relu : sans ces fichiers, ces sons sont simplement absents),
puis premier commit. Créer sur github.com un dépôt **privé** vide (ex. `dotendi-dr-studio`), sans README :
```bash
git remote add origin https://github.com/<compte>/dotendi-dr-studio.git
```
```bash
git push -u origin main
```
Connexion : claude.ai/code → connecter GitHub (application GitHub de Claude, accès limité à ce dépôt) → choisir
`dotendi-dr-studio` → ajouter comme documents de référence `studio/DR_STUDIO_VIDEO_SYSTEM.md`,
`studio/REGLES-MONTAGE-VIDEO-DR-STUDIO.md`, `studio/PROCEDURE-STANDARD.md`, `studio/prompts-motion/CATALOGUE.md`.

Voie A (si les WAV sont résolus) : `git switch main`, `git merge --ff-only perf/video-rendu-media`, puis remote et push
comme ci-dessus.

## 9. Blocages restants avant GitHub
1. Provenance des 10 WAV suivis (bloque la voie A).
2. Commit local du travail en cours (accord de l'utilisateur).
3. Nom et compte GitHub ; dépôt privé.
4. Éligibilité à la licence Remotion.
5. Stockage privé des ressources (Mixkit, polices, logos) si l'on veut rendre dans le cloud.
