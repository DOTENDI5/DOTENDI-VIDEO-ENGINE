---
name: dr-superforce
description: Ressources Superforce dans DOTENDI — quels sons sont réellement chargés par le moteur, quels styles motion ne sont que des références, licences à respecter. À utiliser avant de choisir un SFX, un style d'animation ou de proposer une scène motion, et avant toute livraison qui utilise un son Superforce/EarnEdits.
---

# Superforce dans DOTENDI

Distinguer toujours : **chargé par le moteur** (le rendu le lit), **référence** (Claude ou l'utilisateur la consulte, rien ne l'exécute), **non intégré**. Une ressource présente dans un dossier n'est pas intégrée au logiciel.

## Ce que le moteur charge (prouvé le 27/10/2026)
- **60 sons** Superforce / EarnEdits copiés dans `public/assets/sound-effects/superforce/`, classés par rôle dans `src/library/sfx-roles.ts` (table `ROLE_RULES`), exportés dans `public/assets/sfx-roles.json`, lus par `src/server/pipeline.ts`. Ils s'ajoutent aux sons existants (80 classés au total) : la rotation de `src/editor/sfx.ts` alterne les fichiers d'un même rôle.
- Ajouter un son : le copier dans `public/assets/sound-effects/` → `npm.cmd run catalog` → ajouter sa règle dans `ROLE_RULES` (rôle, `maxSec`, `fadeOutSec`, note) → `node --no-warnings scripts/build-sfx-roles.ts` → `node --no-warnings scripts/build-superforce-catalogue.ts` → `npm.cmd test`.
- Index lisible : `public/assets/superforce-catalogue.json` (catégories, chemins, tags, usage, contraintes, licence, empreinte d'origine). Il décrit ; il ne pilote pas le rendu.

## Ce qui n'est que référence
- **15 styles motion** (art-deco, kinetic-type, split-flap, gradient-mesh, particles, glassmorphism, blueprint, isometric, wireframe-3d, neon-glow, holographic, liquid-morph, halftone, bauhaus, neo-brutalism) : modèles HTML + `render.py` (Playwright), **non chargés par Remotion**. Pour s'en servir au rendu il faut les porter en composition Remotion (non fait). Playwright n'est pas installé volontairement : aucun gain concret pour le pipeline actuel. Les trois plus proches de l'identité (art-deco, gradient-mesh, particles) sont les premiers candidats ; forcer bleu nuit `#0A1F44` + jaune `#E8C547`.
- **Skill motion-video-director** : méthode de direction motion design, à lire pour décider quand animer ; ses scripts ne sont pas exécutés par DOTENDI.
- Bibliothèque : `C:\Users\PC\Downloads\SUPER FORCE CLAUDE\SUPERFORCE-BIBLIOTHEQUE` (INDEX.md et MANIFEST.csv dans `00-LIRE-EN-PREMIER`). Sauvegarde d'origine vérifiée : `_SAUVEGARDE_ORIGINALE_2026-10-27`.

## Licences — à respecter
- **Motion Video Director** : licence mono-utilisateur. Usage privé et livrables clients autorisés ; **jamais** de dépôt public, partage, revente ni republication des fichiers du skill. Ne pas publier le dépôt DOTENDI s'il contient ces fichiers.
- **Sons Superforce et EarnEdits** : licence **non confirmée** (aucun texte dans les packs ; page officielle earnedits.com/rights-and-license-agreement/ non lisible le 27/10/2026). Vérifier avant de publier une vidéo cliente qui les utilise ; le noter dans le journal de production comme « à confirmer ». Les sons Mixkit ont leur propre statut (voir `dr-son-musique`).
- Tous les rôles sonores sont déduits du nom et des mesures : **sons non écoutés**. L'écoute finale reste à l'utilisateur.
