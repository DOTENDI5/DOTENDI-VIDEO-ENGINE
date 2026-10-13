---
name: dotendi-testing-release
description: Tests et qualité DOTENDI — tests unitaires node --test, lint, TypeScript, build Next.js, test de bout en bout avec export MP4 réel, vérification audio-vidéo, rapport de validation distinguant exécuté, réussi, échoué, non exécuté et bloqué.
---

# Tests, qualité et validation (DOTENDI)

## Quand l'utiliser
Avant chaque commit d'intégration, après la mission d'un autre agent, avant de déclarer une version prête.

## Contrôles disponibles (scripts réels de package.json)
| Contrôle | Commande | Durée indicative |
|---|---|---|
| Tests unitaires (`tests/editor`, `tests/server`, `tests/library`) | `npm test` | ≈ 25 s |
| Types | `npm run typecheck` | ≈ 40 s |
| Lint | `npm run lint` | ≈ 30 s |
| Build production | `npm run build` | 1–2 min |
| Bout en bout sans Whisper (import → silences → rendu MP4 → vérification) | `npm run test:e2e -- --sans-transcription` | ≈ 4 min |
| Bout en bout complet (avec Whisper) | `npm run test:e2e` | ≈ 10 min ou plus |

Sous PowerShell : `npm.cmd …` si `npm` est bloqué. Rediriger les sorties longues dans un fichier et lire la fin.

## Méthode
1. `git status --short` puis `git diff --stat` : savoir ce qui est testé.
2. Lancer d'abord les contrôles rapides (tests, types, lint), puis e2e si le rendu ou l'audio sont touchés.
3. Ne pas lancer de mesure de performance pendant d'autres calculs (résultats faussés).
4. L'e2e vérifie automatiquement codec, dimensions, durée, écart audio/vidéo et sonie (`verifyExport` dans `src/server/media.ts`).
5. Un échec : rapporter la sortie exacte et le fichier fautif au coordinateur. Ne JAMAIS modifier une fonctionnalité ou affaiblir un test pour le faire passer.

## Règles
- Cet agent ne modifie pas `src/**`. Il peut ajouter ou corriger un test e2e ou une fixture.
- Ne pas déclarer « vérifié » ce qui n'a pas été exécuté. L'écoute audio réelle est impossible pour un agent : le dire.
- Fichiers créés pour un test (vidéos synthétiques, projets de test) : les supprimer ensuite (disque presque plein). L'e2e écrit dans `workspace/tests e2e/`.

## Rapport de validation (format fixe)
```
Version : <commit>
Exécutés et réussis : …
Exécutés et échoués : … (sortie exacte)
Non exécutés : … (raison)
Bloqués : … (raison)
Vérifications manuelles restantes : …
```
