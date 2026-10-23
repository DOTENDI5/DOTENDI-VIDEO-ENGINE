---
name: dr-production
description: Démarrer ou reprendre une production vidéo DR STUDIO (montage d'un client avec DOTENDI) — charge le point d'entrée studio/DR_STUDIO_VIDEO_SYSTEM.md, impose UN seul profil client par production, ouvre le dossier de production et enchaîne les étapes de la procédure standard. À utiliser dès qu'on parle de nouvelle vidéo client, de brief, de rushes à monter ou de reprise d'une production.
---

# Production DR STUDIO — orchestration

## Charger, dans cet ordre (et rien d'autre au départ)
1. `studio/DR_STUDIO_VIDEO_SYSTEM.md` — règles et carte des fichiers.
2. `studio/PROCEDURE-STANDARD.md` — les 9 étapes avec critères.
3. Le profil désigné par l'utilisateur ou le brief : `studio/clients/<slug>/profil.json` — **un seul**.
4. Si la production existe : `workspace/productions/<production>/brief.md` puis la dernière entrée de
   `journal-decisions.md`, et reprendre à l'étape indiquée.

## Règle d'isolement des clients (non négociable)
- Ne lire aucun autre dossier de `studio/clients/` que celui du profil choisi (`_MODELE` seulement pour en créer un).
- Ne réutiliser aucun réglage, mot-clé, texte ou décision d'une production d'un autre client, même « comme exemple ».
- Profil absent ou invalide → s'arrêter : `node --no-warnings scripts/studio-paquet.ts <slug>` affiche les erreurs.
- Profil `brouillon` : utilisable, mais chaque décision fondée sur un champ vide est notée « à confirmer » au journal.

## Démarrage d'une nouvelle production
Suivre `studio/NOUVELLE-MISSION.md` étapes 1 à 3 (dossier `workspace/productions/<AAAA-MM-JJ>-<slug>-<sujet>/`,
profil, brief). Bloquer et demander si manquent : rush, musique (sauf `son.musique.obligatoire: false`), message,
plateforme/format.

## Enchaînement et skill par étape
| Étape | Skill |
|---|---|
| 2. Rushes | `dr-diagnostic-rushes` |
| 3–4. Import, transcription, réglages, coupes, zooms, sous-titres | `dr-direction-artistique`, `dr-montage-zooms`, `dr-sous-titres` |
| 5. Inserts | `dr-motion-inserts` |
| 6. Son | `dr-son-musique` (+ `asset-intelligence` pour choisir dans la bibliothèque) |
| 7–9. Rendu, QC, livraison | `dr-controle-qualite` |

## À chaque étape
- Écrire une entrée au journal (format dans `studio/modeles/JOURNAL-DECISIONS.md`) : décision, raison, preuve, statut.
- Critère non rempli → le dire, demander, ne pas passer à la suite.
- Une seule tâche lourde à la fois (transcription, visage, export). Pas de commit. Pas de modification du moteur :
  un défaut du logiciel se note au journal et se traite à part (skills `dotendi-*`).

## Fin de session
Dernière entrée du journal = où l'on s'est arrêté et la prochaine action exacte : une nouvelle session doit pouvoir
reprendre sans l'historique de la conversation.
