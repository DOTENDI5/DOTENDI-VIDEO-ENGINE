# TESTS ET QUALITÉ

## Commandes
| Commande (Windows : `npm.cmd`) | Portée | Durée observée |
|---|---|---|
| `npm.cmd test` | `node --test --no-warnings` sur `tests/editor`, `server`, `library`, `creatif`, `missions`, `motion-pack`, `voix`, `commandes`, `relais` | voir ci-dessous |
| `npm.cmd run typecheck` | `tsc --noEmit --incremental false` | voir ci-dessous |
| `npm.cmd run lint` | `eslint .` | non rejoué le 07/11 |
| `npm.cmd run build` | build Next.js de production | non rejoué (111 s le 25/10) |
| `npm.cmd run test:e2e` | import → silences → Whisper → visage → plan → scènes → rendu → vérification | 556 s le 25/10 (Whisper 275 s, rendu 263 s) ; non rejoué le 07/11 |
| `npm.cmd run test:e2e -- --sans-transcription` | idem avec transcription de référence de 12 s | non exécuté |

## Résultats RÉELS du 07/11/2026 (exécutés pendant l'archivage)
**Tests unitaires** : commande équivalente à `npm.cmd test` avec `--test-concurrency=1` (un seul processus, car ≈ 460 Mo de RAM libre). Début 23:23:22, fin 23:24:53 (heure locale du PC).
Résultat : **690 tests, 156 suites, 690 réussis, 0 échec, 0 annulé, 0 ignoré**, code de sortie 0, durée du lanceur 90,6 s. Sortie complète conservée localement : `workspace/test-run.out` (143 Ko).
Interprétation : le nombre est supérieur aux 493 du 25/10 parce que des modules (missions, motion-pack, voix, commandes, relais) ont été ajoutés depuis et que le comptage du 25/10 ne couvrait que `editor`, `server`, `library`. Les tests de voix utilisent des réponses simulées (aucun appel facturé).
Limites : ces tests prouvent la logique pure et les modules testés ; ils ne prouvent PAS la qualité audiovisuelle d'un rendu.

**Typecheck** (`tsc --noEmit --incremental false`, 1,5 Go de mémoire max) : début 23:25:10, fin 23:25:56, code de sortie 0, sortie vide = **0 erreur**.
**Lint** (`eslint .`) : fin 23:26:44, code de sortie 0, sortie vide = **0 erreur, 0 avertissement**.
**Non exécutés le 07/11** : `build`, `test:e2e` (long, lourd pour la RAM ; derniers résultats datés du 25/10 ci-dessus).

## Couverture par domaine (nombre de tests comptés par expression régulière dans les fichiers — approximation)
| Domaine | Tests (approx.) | Fichiers marquants |
|---|---|---|
| editor | 434 | `scenes` 34, `stabilisation` 30, `design-system` 26, `face-detect` 26, `transcription-mode` 26, `silence-timeline` 23, `manual-cuts` 23, `zoom-sfx-audio-plan` 20 |
| server | 46 | `paths-process` 10, `passerelle-webhooks` 10 (non suivi), `studio-paquet` 11, `studio-selection` 8, `qc-video` 4, `motion-export` 3 |
| library | 40 | `analysis` 12, `recommend` 10, `superforce` 9, `musique` 4, `catalog` 4 |
| creatif / missions | 40 / 22 | `schemas` 10, `qc` 11, `noyau` 17 |
| motion-pack | 13 | |
| relais / commandes / voix | 39 / 17 / 16 | modules NON suivis par Git |
Le comptage par fichier (667 au total) est un décompte textuel ; le chiffre fiable est celui de l'exécution (690).

## Scénarios NON couverts
Voir `LIMITES_ET_BUGS.md` §Fonctionnelles et §Qualité : export horizontal/carré, > 3 min, B-roll, débruitage, musique en E2E, qualité à l'écoute, contrôle des 2 lignes de sous-titres, séparation des profils.

## Rendu de référence
Rendu de validation du 25/10 : `workspace/tests e2e/Dossier d'essai é à/exports/Vidéo d'essai été - montage.mp4` (+ `.plan.json`), copié dans `C:\Users\PC\sauvegardes-claude\dotendi-20261025\rendu-validation\` avec SHA-256 identique (MP4 `7f0fc714…38317170`). H.264 1080×1920 30 i/s, AAC 48 kHz stéréo, 28,60 s, −15,6 LUFS, −1,2 dBTP, aucun écran noir. Écoute humaine non faite.

## Règles de test du projet
Prouver la cause avant de corriger ; tester chaque correction ; une seule transcription Whisper longue à la fois ; tests sur copies de rushes ; ne jamais présenter un test non exécuté comme réussi.
