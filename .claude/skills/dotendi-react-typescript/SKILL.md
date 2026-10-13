---
name: dotendi-react-typescript
description: Interface React/TypeScript de DOTENDI — structure de l'éditeur et de la bibliothèque, état React et rendus inutiles, types stricts, gestion d'erreurs, charte bleu nuit et jaune, sémantique des boutons, panneaux de réglages, Assistant. À utiliser pour toute modification d'écran.
---

# Interface React et TypeScript (DOTENDI)

## Quand l'utiliser
Ajouter ou modifier un panneau, un bouton, un état d'interface, la charte graphique, la bibliothèque `/library`, l'Assistant.

## Fichiers à examiner
- `src/components/editor/Workspace.tsx` (page projet : Player, onglets, tâches), `Panels.tsx` (panneaux), `ui.tsx` (Button, Section, Row, Toggle, Select, Badge, ProgressBar), `api.ts` (types et appels HTTP du client), `useProject.ts` (chargement, enregistrement, tâches), `AssistantPanel.tsx`, `ColorPanel.tsx`.
- `src/components/library/**`, `src/app/editor/page.tsx`, `src/app/library/page.tsx`.
- Charte : `styles/global.css` (jetons Tailwind v4 `night`, `night-raised`, `night-sunken`, `brand`, `brand-strong`, `brand-soft`).

## Règles de la charte (validées par l'utilisateur)
- Bleu nuit (`bg-night`) : fonds. Jaune (`brand`) : marque, titres de section, élément SÉLECTIONNÉ. Blanc/gris : textes, bordures.
- Boutons (`Button` de `ui.tsx`) : `primary` = vert (lancer l'action principale, valider) · `secondary` = bleu (action secondaire, navigation) · `danger` = rouge (annuler, supprimer) · `ghost` = neutre. Jamais de rose/magenta. Pas d'animation permanente : `loading` seulement pendant une action réellement en cours.
- Couleurs centralisées dans `styles/global.css` : ne pas écrire de couleur de marque en dur dans un composant.
- Les couleurs des VIDÉOS (thèmes de sous-titres) ne sont pas l'interface : ne pas les changer.

## Méthode
1. Les calculs vont dans `src/editor/` (fonctions pures testées), pas dans les composants.
2. Performance : ne jamais mettre à jour un état de tout l'éditeur à chaque image du Player (voir `Workspace.tsx` : position à 4 Hz) ; mémoriser (`useMemo`) ce qui est passé au Player.
3. Un nouveau champ de réglage = changement des contrats (`types.ts`, `presets.ts`, `validate.ts`) → demander au coordinateur.
4. Un bouton n'affiche jamais un succès sans opération réelle : l'état vient de la tâche serveur (`Job`).
5. Les textes de l'interface sont en français, avec les compromis dits honnêtement.

## Vérification
- `npm run typecheck`, `npm run lint`, puis contrôle visuel dans le navigateur (`npm run editor`, http://127.0.0.1:3000/editor) : survol, focus clavier, désactivé, chargement, erreur.
- Rechercher les restes de rose : `grep -rnE "pink|fuchsia|magenta" src/components src/app`.

## À rapporter
Format `dotendi-commun`, plus : écrans vérifiés (capture ou description précise), états testés.
