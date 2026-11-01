# Cerveaux et contrats d'échange

Source de vérité : `creatif/cerveaux/<id>.json` (une carte par cerveau, validée par `CarteSchema`) et
`src/missions/contrats.ts`. API : `GET /api/cerveaux` renvoie toutes les cartes.

## 1. Cartographie
| Cerveau | Fonction | Entrée (seulement) | Sortie | Moteur | Statut réel |
|---|---|---|---|---|---|
| `cr-stratege` | direction stratégique | demande, objectif, type, format, missionId | `{ brief, ambiguites }` | claude-cli | partiel : moteur IA à autoriser |
| `cr-scenariste` | rédaction / scénarisation | brief | `{ script }` | claude-cli | partiel : moteur IA à autoriser |
| `cr-directeur-motion` | conception créative + direction artistique motion | brief, script, preset | `{ params, intention }` | claude-cli | partiel : moteur IA à autoriser ; un seul preset |
| `cr-production` | direction de production (rendu) | params | `{ video, rapportExport, livraison }` | déterministe | **disponible** |
| `cr-controle-creatif` | contrôle qualité (modes `script` et `video`) | brief, script / params, video, rapport, livraison | `{ mode, controles, notes, decision, corrections, blocagesLivraison }` | déterministe | partiel : aucune note créative automatique |
| `cr-directeur-artistique` | affiches | — | — | aucun | **indisponible** |
| `cr-realisateur-ia` | vidéo produit IA | — | — | aucun | **indisponible** |
| `cr-avatar` | avatar IA | — | — | aucun | **indisponible** |

Chaque carte contient aussi : mission, compétences (skills du projet), ressources documentaires, règles, interdictions,
critères de qualité, conditions de transmission (`transmettreQuand`), situations de validation humaine, délai maximal
(`delaiSec`, durée du bail) et ressource exclusive (`rendu` pour la production : un seul rendu à la fois).

« Conception créative » n'a pas de cerveau séparé : elle est portée par le stratège (angle, tension, promesse) et le
directeur motion (intention). En créer un de plus n'apporterait rien tant qu'un seul format est produit.

**Indépendance** : un cerveau ne reçoit que sa `Tache` (entrée construite par le noyau à partir des sorties terminées dont il
dépend : `entreeEtape` dans `modele.ts`), ne lit ni n'écrit l'état de la mission, et rend un `Resultat`. Il peut être appelé
seul : `POST /api/cerveaux/<id>/executer` avec `{ tache }`.

**Accès documentaire** : la consigne d'un cerveau IA n'inclut que les fiches de la bibliothèque autorisées par
`creatif/acces.json` (statuts « valide » / « teste »).

## 2. Contrats
| Contrat | Sens | Schéma |
|---|---|---|
| `dotendi.tache/1` | noyau → cerveau | [contrats/tache.schema.json](contrats/tache.schema.json) |
| `dotendi.resultat/1` | cerveau → noyau | [contrats/resultat.schema.json](contrats/resultat.schema.json) |
| sorties par cerveau | dans `resultat.sortie` | `SORTIES` dans `contrats.ts` ; réutilisent `validateBrief`, `validateScript`, `validateForPreset` |

Champs clés du résultat : `statut` (`ok` / `echec` / `besoin_humain`), `faits`, `hypotheses`, `recommandations` (toujours
séparés), `erreurs[{code, message}]`, `actionsSensibles` (dépense, publication, communication externe, suppression,
modification majeure : **jamais exécutées**, seulement soumises à un humain), `simule`, `cout` (durée, appels IA, coût en
dollars s'il est connu, secondes de rendu).

Contrôles du noyau au dépôt d'un résultat, en plus du schéma : jeton du bail en cours, identifiants identiques à la tâche,
`brief.dossierId` = mission et `brief.format` = format du plan. Tout écart → `E_SORTIE_INVALIDE`, tentative comptée.

Codes d'erreur : `E_CERVEAU_INDISPONIBLE`, `E_SORTIE_INVALIDE`, `E_DELAI`, `E_EXECUTION`, `E_ENTREE_INVALIDE`, `E_DROITS`,
`E_RESSOURCE_OCCUPEE`, `E_TRANSITION`.

## 3. Moteurs
| Moteur | Utilisation | Garde-fou |
|---|---|---|
| `deterministe` | code TypeScript du projet (rendu, contrôles) | testé |
| `claude-cli` | `claude -p --output-format json`, outils d'écriture et d'exécution interdits, consigne = carte + fiches + entrée + schéma de sortie | **désactivé** tant que `DOTENDI_LLM=claude-cli` n'est pas défini pour le serveur DOTENDI ; sinon `E_CERVEAU_INDISPONIBLE` |
| `fixture` (rejeu) | tests : sortie enregistrée par étape (`<etape>.json`, `.t<n>.json`, `.corr<n>.json`) | autorisé seulement par `DOTENDI_REJEU=1` ou `config.json { "rejeuAutorise": true }`, dossier du projet uniquement, résultat marqué `simule: true` ; sans fichier pour une étape, le moteur réel s'exécute |

Remplacer un cerveau : modifier sa carte (moteur, règles) ou ajouter un moteur dans `cerveaux.ts`, sans toucher n8n ni le
noyau. Ajouter un cerveau à un plan : `PLANS` dans `modele.ts` + `entreeEtape` + un contrat de sortie dans `SORTIES`.
