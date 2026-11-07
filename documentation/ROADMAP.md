# ROADMAP

Reprise de l'ordre de priorité validé dans le cahier des charges (`C:\Users\PC\Documents\CAHIER_DES_CHARGES_DOTENDI_FACECAM.md`, doc du projet claude.ai). Rien ici n'est réalisé sauf mention explicite.

## P0 — Préserver (avant toute nouvelle fonction)
1. Faire approuver puis exécuter la sauvegarde vérifiable des fichiers modifiés et non suivis (le commit `documentation/` n'en tient pas lieu : les modules `relais`, `commandes`, `managers`, `voix` restent NON suivis tant qu'ils ne sont pas commités avec accord).
2. Copie externe des sauvegardes du 25/10 (`C:\Users\PC\sauvegardes-claude\dotendi-20261025\` est sur C:).
3. Décider du remote GitHub (dépôt PRIVÉ) et de la politique des WAV de provenance inconnue.

## P1 — Contrôle qualité étendu
- Vérifier/ajouter le contrôle des sous-titres à 2 lignes maximum et des zones de sécurité par plateforme (`captions.ts`, `qc-captions.ts`).
- Écoute humaine d'un rendu réel complet (voix, SFX, musique) ; normalisation de sonie activée.
- Rendus de test : export horizontal, carré, vidéo > 3 min, B-roll, débruitage.

## P2 — Séparation des profils
Concevoir DOTENDI Facecam vs DR STUDIO Clients : profils, espaces de travail, ressources, paramètres, journaux, historiques. Ne pas casser `studio/clients/*` ni les projets existants. Examiner la portabilité de `project.json`.

## P3 — Scanner d'entrées multi-fichiers
Classement automatique (prises, voix off, logos, musiques, B-rolls), signalement des manquants, originaux préservés, provenance et licence tracées.

## P4 — Montage multi-prises et narration
Meilleur hook réellement présent, ordre logique du discours préservé, meilleures prises, retrait des répétitions, J/L-cuts.

## P5 — Orchestration et correction automatique
Boucle de correction (3 tentatives maximum), journal des traitements, versions des règles.

## P6 — Livrables et plateformes
Miniature, métadonnées suggérées, profils par plateforme, rapport QC, tests de bout en bout sur copies.

## Dettes à traiter en parallèle
Licence Remotion (R6 de `LIMITES_ET_BUGS.md`), droits des ressources, relecture du `README.md` racine, tests de `SignatureScenes.tsx`.

## Contraintes permanentes
Une tâche lourde à la fois ; aucune modification sans accord explicite ; tests sur copies ; pas d'écrasement d'export ; `npm.cmd`.
