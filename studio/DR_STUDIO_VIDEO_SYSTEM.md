# DR STUDIO VIDEO SYSTEM — point d'entrée

Système de production vidéo de DR STUDIO, construit sur le logiciel local **DOTENDI** (ce dépôt). Ce fichier dit
**par où commencer**. Il ne remplace ni le code ni les skills : il indique où se trouve chaque chose.

## 1. Par où commencer
| Situation | Lire / faire |
|---|---|
| Nouvelle production | `studio/NOUVELLE-MISSION.md` (étapes 1 à 10, commandes exactes) |
| Production en cours | `workspace/productions/<production>/journal-decisions.md` (dernière entrée) puis `PROCEDURE-STANDARD.md` à l'étape indiquée |
| Transcription relue : décider quels passages animer et avec quel prompt | `studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md` (étape 4 de la procédure, avant tout insert) |
| Nouveau client | `studio/clients/_MODELE/LISEZMOI.md` |
| Conversation hors Claude Code | `NOUVELLE-MISSION.md` § « Autre conversation » : générer un paquet portable |
| Modifier le logiciel lui-même (bug, fonction) | `CLAUDE.md`, `docs/AGENT_ARCHITECTURE.md`, skills `dotendi-*` — **pas** ce système |

## 2. Règles qui s'appliquent à toute production
1. **Un seul profil client par production** : `studio/clients/<slug>/profil.json`, désigné dans le brief. Ne lire aucun
   autre dossier client. Ne jamais recopier une décision d'une production d'un autre client.
2. **Médias séparés** : rushes, musiques fournies, exports et images de contrôle vont dans
   `workspace/productions/<production>/` (hors Git). Rien de média dans `studio/`.
3. **Rien d'inventé** : fichier, licence, durée, police, chiffre, mot du discours. Une information manquante est
   demandée ou notée « à confirmer » dans le journal.
4. **Musique obligatoire** sauf si le profil dit `son.musique.obligatoire: false`. Sans fichier fourni : bloquer avant
   l'export et le demander. Le moteur ne l'impose pas encore (réglage par défaut : musique désactivée).
5. **Prouver avant d'affirmer** : un export n'est « validé » qu'après le contrôle qualité (`modeles/RAPPORT-QC.md`).
6. **Une seule tâche lourde à la fois** (transcription, détection du visage, export). Machine : i5-7200U, 7,9 Go de RAM.
7. **Ne jamais toucher** à `dotendi-web/`, `C:\DR_STUDIO_PUB\`, `carousel-dotendi/`. Pas de commit sans accord.
8. Tout est local : aucune vidéo client envoyée à un service distant, aucune clé API, aucun service payant.

## 3. Carte des fichiers
```
studio/
  DR_STUDIO_VIDEO_SYSTEM.md      ce fichier
  PROCEDURE-STANDARD.md          les 9 étapes d'une production, entrées / sorties / critères / erreurs
  NOUVELLE-MISSION.md            démarrage pas à pas + autre conversation (paquet portable)
  prompts-motion/CATALOGUE.md    22 prompts, statut réel de chacun, 6 familles réelles
  instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md   transcription → passages à animer → prompt justifié → plan d'inserts
  inventaire/INVENTAIRE-RESSOURCES.md   généré : polices, musiques, SFX, LUTs, émojis, outils, licences
  clients/_MODELE/               profil.json (modèle vierge) + LISEZMOI.md
  clients/<slug>/                un dossier par client (profil.json, LISEZMOI.md facultatif)
  modeles/                       BRIEF.md, JOURNAL-DECISIONS.md, RAPPORT-QC.md (à copier par production)
  paquets/                       paquets portables générés (hors Git)
.claude/skills/dr-*/SKILL.md     instructions par tâche (chargées par Claude Code, voir § 4)
scripts/studio-paquet.ts         génère un paquet portable ; valide le profil
scripts/studio-inventaire.ts     régénère l'inventaire depuis public/assets/asset-catalog.json
scripts/studio-segments.ts       transcription d'un projet → segments horodatés + identifiants de mots
scripts/studio-prompts-familles.ts   familles réelles des 22 prompts (corps identiques, variantes, lignes propres)
workspace/productions/<production>/   rushes/, musique/, exports/, controle/, brief.md, journal-decisions.md, rapport-qc.md
```

## 4. Skills de production (Claude Code)
Format pris en charge par Claude Code 2.1.302 dans ce dépôt : `.claude/skills/<nom>/SKILL.md` avec en-tête `name` /
`description`. Claude Code voit leurs descriptions et charge leur contenu quand la tâche correspond (ou sur demande :
`/dr-production`). Ils renvoient à ces documents au lieu de les recopier.

| Skill | Étape |
|---|---|
| `dr-production` | orchestration : point d'entrée, profil unique, ordre des étapes |
| `dr-diagnostic-rushes` | analyse des rushes (format, son, visage, contenu) |
| `dr-direction-artistique` | traduire le profil en réglages du logiciel |
| `dr-sous-titres` | transcription relue, style, mots-clés, émojis |
| `dr-montage-zooms` | coupes, accroche, zooms, transitions |
| `dr-motion-inserts` | inserts tirés du catalogue Prompt Motion |
| `dr-son-musique` | voix, musique, ducking, SFX, sonie |
| `dr-controle-qualite` | contrôle avant / après export, rapport QC, archivage |

Les skills `dotendi-*` et `asset-intelligence` concernent le **développement** du logiciel et le choix d'assets ;
`dr-*` s'appuie dessus sans les modifier.

## 5. Le logiciel en une page
- Lancer : `npm.cmd run editor` → http://127.0.0.1:3000/editor (écoute uniquement ce PC).
- Un projet du logiciel = `workspace/projects/<id>/` (copie du rush + `project.json` avec tous les réglages).
- Chaîne : import → silences → transcription (whisper.cpp local) → visage → **un seul plan de montage**
  (`src/editor/plan.ts`, identique en aperçu et à l'export) → rendu Remotion → AAC FFmpeg → vérification du MP4.
- Ce que le moteur ne fait pas encore (phase suivante, ne pas promettre) : règle d'accroche des zooms, sous-titres
  « lumineux » en style éditorial, émojis dans les sous-titres, SFX sur les scènes, musique imposée à l'export, pistes
  audio séparées. Détails et preuves : `docs/AUDIT-SYSTEME-PRODUCTION-2026-10-23.md`.

## 6. Historique utile
`docs/AUDIT-SYSTEME-PRODUCTION-2026-10-23.md` (défauts mesurés), `docs/STABILITE-ET-CHECKLIST-2026-10-21.md` (ce qui
est vérifié / non vérifié), `docs/motion-library/` (prototypes et validations Motion).
