# HISTORIQUE DES DÉCISIONS

Deux niveaux de preuve, jamais mélangés :
- **[DOC]** : écrit dans un fichier du dépôt (chemin cité). Les dates viennent du titre ou du contenu du fichier.
- **[CONV]** : issu des échanges de la conversation Claude/utilisateur de ces dernières semaines (non vérifiable dans le code). Aucune date inventée.
Les dates exactes de commits ne sont pas reconstituées ici : `git log` fait foi (voir `ENVIRONNEMENT.md`).

## Chronologie reconstituée à partir des noms et contenus de documents
| Date (source) | Événement | Source |
|---|---|---|
| 13/10/2026 | Notes de session | `docs/NOTES-SESSION-2026-10-13.md` |
| 18/10/2026 | Validation de la Motion Library | `docs/motion-library/VALIDATION-2026-10-18.md` |
| 20/10/2026 | Audit opérationnel ; prototypes showreel et sting | `docs/AUDIT-OPERATIONNEL-2026-10-20.md`, `docs/motion-library/PROTOTYPE-*-2026-10-20.md` |
| 21/10/2026 | Stabilité et checklist (vidéo de 2 min 33 testée) | `docs/STABILITE-ET-CHECKLIST-2026-10-21.md` |
| 22/10/2026 | Inventaire du workflow facecam | `docs/INVENTAIRE-WORKFLOW-FACECAM-2026-10-22.md` |
| 23/10/2026 | Audit du système de production ; paquet `_MODELE` | `docs/AUDIT-SYSTEME-PRODUCTION-2026-10-23.md` |
| 24/10/2026 | Correction manuelle de mots utilisée sur VIDEO 24 ; musique testée sur VIDEO 16 et 24 | `docs/ETAT-PROJET-DR-STUDIO.md` |
| 25/10/2026 | Sound design, `.gitignore` « préparation GitHub », correctif E2E, état et passation, sauvegardes | `docs/ETAT-PROJET-DR-STUDIO.md`, `docs/REPRISE-CLAUDE-DR-STUDIO.md`, `.gitignore` |
| 30–31/10/2026 | Proposition d'agents créatifs ; audits de cohérence et de compétence des cerveaux ; test bout en bout | `docs/PROPOSITION-AGENTS-CREATIFS-2026-10-30.md`, `creatif/analyses/*` |
| 01/11/2026 | Autorisation des musiques ; bilan motion design | `docs/MUSIQUE-AUTORISATION-2026-11-01.md`, `docs/motion-design/BILAN-2026-11-01.md` |
| 05/11/2026 | Paquet de contexte « test-socle » (profil client de test) | `studio/paquets/test-socle-contexte-2026-11-05.md` |
| 07/11/2026 | Archivage technique (ce dossier) | `documentation/` |

## Décisions techniques [DOC]
1. **Un seul `EditPlan`** pour aperçu, images fixes et export — évite toute logique divergente (`docs/ETAT-PROJET-DR-STUDIO.md` §0).
2. **Moteur pur** `src/editor` séparé du serveur et de React, testé par `node --test` sans transpileur.
3. **Fonds de scène** : dégradé réservé aux scènes plein écran ; le bandeau `nom` reste uni pour garder le visage visible (`src/editor/scenes.ts`).
4. **Mots douteux** : seuil de confiance < 0,6 ; relecture humaine obligatoire car des erreurs à confiance élevée passent (`transcript.ts`).
5. **Correctif E2E du 25/10** : le test échouait car la carte à dégradé n'était ajoutée que si aucune scène n'était proposée ; cause prouvée, test corrigé sans retirer d'assertion (`ETAT-PROJET` §2).
6. **Droits de musique en 3 états** (`verifiee`, `autorisee_proprietaire`, `non_autorisee`) : une musique non autorisée sert au brouillon mais bloque la livraison (`src/library/musique.ts`).
7. **SFX par rôles** (`sfx-roles.json`) avec rotation par projet pour éviter la répétition ; bibliothèque Superforce/EarnEdits utilisée malgré une licence non confirmée (signalé).
8. **Polices commerciales non téléchargées** : alternatives libres codées (Anton, Archivo).
9. **Médias, modèles et archives jamais versionnés** par règles `.gitignore` (`*.mp4`, `*.wav`, `*.bin`, `*.onnx`, `*.zip`…), sans retirer les fichiers déjà suivis ; exceptions ajoutées au besoin (`studio/CLOUD-PREPARATION.md`).
10. **Pack Motion acheté hors Git** (licence mono-utilisateur) ; le code ne fait que le lire.
11. **Une tâche lourde à la fois** (RAM 7,9 Go ; rendu ≈ 9 s de calcul par seconde de vidéo).
12. **Pas d'écrasement d'export** : `uniqueOutput` ajoute « (2) », « (3) »…
13. **Interdits permanents** : `dotendi-web/`, `C:\DR_STUDIO_PUB\`, `carousel-dotendi/`, `git reset --hard`, `clean`, `stash`.

## Décisions de cadrage du projet « Montage vidéo automatique » [CONV]
- Garder le dépôt actuel, ne partager que le moteur générique, séparer strictement profils/espaces/ressources/journaux de DOTENDI Facecam et de DR STUDIO Clients (non encore réalisé).
- Traitements audio locaux FFmpeg d'abord ; pas d'hôte VST ni service distant sans évaluation.
- Conserver `project.json` ; examiner sa portabilité plus tard.
- Tests sur copies de rushes uniquement.
- Maximum 3 tentatives de correction automatique avant intervention humaine.
- Ordre de priorité : état du dépôt → procédure de sauvegarde → séparation des profils → contrôle qualité étendu → scanner multi-fichiers → multi-prises/narration/orchestration → livrables et tests de bout en bout.

## Décisions de l'audit Openverse / earshot / Real SFX [CONV]
- **earshot rejeté** (non retenu pour la détection de voix).
- **Adapter** la politique de licences des sons réels et le rapport de crédits.
- **Adapter** les pics cibles par rôle de SFX issus de « Real SFX ».
- **Openverse** : source de recherche uniquement, validée par un humain avant usage ; aucune intégration automatique.
- Prochaine étape proposée (jamais validée par l'utilisateur) : vérification en lecture seule de l'API Openverse.

## Production « Beauty Station » [CONV]
Vidéo BEAUTY v1 (26,33 s, −14,4 LUFS, crête −1,5 dBTP) produite dans le conteneur cloud, pas par le moteur DOTENDI : Inter SemiBold, fuchsia #DC205F + blanc + or, fond poudré, bandeaux de noms de produits, sound design et musique synthétiques provisoires, pas de logo, dernier plan tenu 1,2 s, aucune coupe. Limites déclarées : bibliothèque Mixkit inaccessible à ce moment, rendu non écouté. Fichier local : `Claude outputs/BEAUTY_STATION_v1.mp4` (ignoré par Git).

## Alternatives écartées ou reportées
| Sujet | Décision |
|---|---|
| Voix off séparée | Reportée (non implémentée) |
| Rendu AWS Lambda | Code présent, non utilisé |
| Exports horizontal/carré | Reportés au test réel |
| Hôte VST / service audio distant | Écartés pour l'instant |
| earshot | Rejeté |
| Polices commerciales (Tungsten, etc.) | Non téléchargées |
| Catégories B-roll « produit/3D » et « UI » | Marquées indisponibles dans `broll-library.ts` |

## Problèmes rencontrés et solutions
| Problème | Cause | Solution | Source |
|---|---|---|---|
| E2E « dégradé dans le plan » en échec | Test dépendant du hasard des propositions de scène | Carte toujours ajoutée + test unitaire | DOC |
| `npm.ps1` bloqué | Politique PowerShell | Utiliser `npm.cmd` | DOC |
| RAM libre ≈ 365 Mo pendant un export | Matériel limité | Une tâche à la fois | DOC |
| Chemins avec espaces/accents | — | Gérés et testés | DOC |
| faster-whisper : `metadata_errors` | Version de bibliothèque (session cloud Beauty) | Décodage audio via ffmpeg en tableau numpy | CONV |
