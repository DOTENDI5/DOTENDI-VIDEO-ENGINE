---
name: validation-concurrente
description: During a DOTENDI validation, the coordinator may commit/modify files concurrently; tie every result to a commit hash and recheck HEAD before reporting
metadata:
  type: feedback
---

Associer chaque résultat de contrôle au commit exact (`git rev-parse --short HEAD` + `git status --short` juste avant), et revérifier HEAD avant de rédiger le rapport.

**Why:** le 2026-10-13, pendant une validation de référence lancée sur ae3e9d3, le coordinateur a commité 3 commits (jusqu'à 9b09226), modifié `src/**` et `eslint.config.mjs`, et arrêté un lint en cours. Les premiers résultats (tests, types) ne portaient plus sur l'état final de la branche.

**How to apply:** si HEAD ou le statut a bougé en cours de mission, relancer les contrôles rapides (tests ≈ 10 s, types ≈ 25 s) sur le nouvel état et le signaler dans le rapport. Ne jamais tuer un processus d'un autre agent. Lancer les contrôles l'un après l'autre (2 cœurs). Un lint qui dépasse largement sa durée indicative signale des dossiers non ignorés : comparer avec `npx.cmd eslint src tests scripts`.
