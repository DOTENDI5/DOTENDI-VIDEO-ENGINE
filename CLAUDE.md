@AGENTS.md

## DOTENDI — règles de travail
- Projet : logiciel local de montage vidéo automatique. Ne jamais modifier `dotendi-web/` ni `C:\DR_STUDIO_PUB\`.
- Agents spécialisés dans `.claude/agents/` (`dotendi-*`), rôles et propriété des fichiers : `docs/AGENT_ARCHITECTURE.md`. Règles communes : skill `dotendi-commun`.
- Lire le skill du domaine avant de modifier, prouver la cause avant de corriger, tester chaque correction (`npm test`, `npm run typecheck`, `npm run lint`), ne jamais présenter une hypothèse comme un fait.
- Préserver l'architecture existante et le travail non commité ; aucune suppression, installation globale ou téléchargement volumineux sans accord.
