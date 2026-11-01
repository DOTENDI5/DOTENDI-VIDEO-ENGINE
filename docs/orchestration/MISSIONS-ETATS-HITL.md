# Missions, machine à états, validations humaines et reprises

Code : `src/missions/modele.ts` (logique pure) et `src/missions/service.ts` (seul composant qui modifie une mission).

## 1. Modèle de données (`workspace/missions/<id>/mission.json`)
| Champ | Rôle |
|---|---|
| `id`, `cleIdempotence` | identifiant unique ; clé fournie ou empreinte de (type + demande) : un second envoi renvoie la même mission |
| `demande`, `objectif`, `typeProduction`, `references` | brief initial, objectif, type, fichiers et références |
| `statut`, `revision`, `creeLe`, `majLe` | état courant, numéro de révision (+1 à chaque écriture) |
| `etapes[]` | `id`, `cerveau` responsable, `dependances`, `statut`, `tentatives`/`maxTentatives`, `bail {jeton, jusqua}`, `dernierJeton`, `sortie` (résultat intermédiaire), `simule`, `corrections`, `erreurs`, `executions` |
| `portes[]` | décisions du graphe (brief, orientation, résultat, livraison) : `fermee` / `en_attente_humain` / `franchie`, `auto` (raison d'un franchissement sans humain) |
| `validations[]` | demandes humaines : type, question, éléments à examiner, options, échéance, décision (choix, commentaire, cible, décideur, date) |
| `cyclesCorrection`, `correctionActive` | compteur et correction en cours |
| `executeurs` | rejeux autorisés (visibles) |
| `erreurs[]`, `couts` | erreurs datées ; durée, appels IA, dollars, secondes de rendu |
| `resultatFinal`, `livraison`, `archiveeLe` | fichier final et emplacement ; livraison locale ; archivage |

À côté : `evenements.jsonl` (historique append-only : chaque événement a une `nature` = fait, hypothèse, recommandation,
décision humaine ou erreur, et un `acteur` = n8n, système, cerveau:<id> ou humain:<nom>), `etapes/<etape>/t<n>/`
(`tache.json`, `resultat.json`, fichiers produits), `synthese.json` à la clôture. Au niveau global :
`journal.jsonl`, `notifications.jsonl`, `incidents.jsonl`, `archives.jsonl`, `index-idempotence.json`.

## 2. Plan « motion-preset »
```mermaid
flowchart LR
  S[strategie\ncr-stratege] --> PB{porte brief}
  PB --> SC[scenario\ncr-scenariste]
  SC --> DM[direction-motion\ncr-directeur-motion]
  SC --> CS[controle-script\ncr-controle-creatif]
  DM --> PO{porte orientation\nHUMAIN}
  CS --> PO
  PO --> PR[production\ncr-production]
  PR --> CV[controle-video\ncr-controle-creatif]
  CV --> PRS{porte résultat\nHUMAIN}
  PRS --> PL{porte livraison\nHUMAIN}
  PL --> CL[clôture]
```
`direction-motion` et `controle-script` sont indépendants : ils s'exécutent **en parallèle** (vérifié dans les tests).

## 3. Machine à états
```mermaid
stateDiagram-v2
  [*] --> recue
  recue --> analyse
  analyse --> a_clarifier: brief incomplet
  analyse --> planifiee: brief complet
  a_clarifier --> planifiee: approuvé
  a_clarifier --> en_correction: corriger
  planifiee --> en_production
  en_production --> controle_qualite
  controle_qualite --> en_production
  en_production --> attente_validation
  controle_qualite --> attente_validation
  attente_validation --> en_correction: corriger
  en_correction --> en_production
  attente_validation --> en_production: approuvé
  attente_validation --> approuvee: livraison décidée
  approuvee --> livree: livrer
  approuvee --> archivee: archiver sans livrer
  livree --> archivee
  en_production --> bloquee: 3 échecs / délai
  attente_validation --> bloquee: validation expirée
  bloquee --> en_production: relancer
  attente_validation --> annulee: abandonner
  bloquee --> annulee: abandonner
  annulee --> archivee
```
Table complète : `TRANSITIONS` dans `modele.ts`. L'état est **déduit du graphe** (`etatDeduit`) puis la transition est
vérifiée ; une transition non déclarée est refusée (`E_TRANSITION`, mission bloquée) au lieu d'être appliquée.
Priorités : archivée > annulée > livrée > approuvée > bloquée > à clarifier > attente de validation > correction > travail.

Situations de blocage : étape échouée 3 fois, cerveau demandant une décision (`besoin_humain`), validation expirée, type de
production sans plan ni cerveau, transition interdite.

## 4. Human in the Loop
| Point d'arrêt | Quand | Options |
|---|---|---|
| `brief` | le stratège signale des ambiguïtés ou des manquants (sinon la porte est franchie seule, raison journalisée) | approuver, corriger (→ stratège), abandonner |
| `orientation` | avant tout rendu : script + paramètres + résultats du contrôle du script | approuver, corriger (cible en amont), abandonner |
| `resultat` | après la production et le contrôle vidéo, avant toute livraison | approuver, corriger, abandonner |
| `livraison` | après approbation du résultat ; **« livrer » n'est proposé que sans blocage** (droits musicaux…) | livrer (copie locale), archiver sans livrer |
| `blocage` | étape en échec définitif, cerveau qui demande une décision, plan inexistant | relancer (consigne), abandonner |
| `arbitrage` | le contrôle qualité exige encore une correction après 3 cycles (désaccord non résolu) | approuver, corriger, abandonner |
| `action_sensible` | un cerveau propose une dépense, publication, communication externe, suppression ou modification majeure | autoriser (pour mémoire), refuser — **rien n'est exécuté** |

Règles non négociables :
- **la décision exige la clé humaine** (`x-dotendi-cle`), que n8n ne possède pas : un workflow ne peut rien approuver (HTTP 403, testé) ;
- une validation sans réponse **expire** au bout de 48 h (mission bloquée, notification), elle n'est **jamais** approuvée par défaut ;
- une correction exige une consigne écrite et une cible en amont de la porte ; au plus 3 cycles par mission ;
- chaque validation n'est notifiée qu'une fois, même si deux branches parallèles arrivent ensemble ;
- après une décision, DOTENDI réveille n8n (`/webhook/dotendi/evenement`) ; si n8n est arrêté, la surveillance reprend la mission.

Autonomie autorisée sans vous : enchaîner les étapes, réessayer (3 fois), corriger automatiquement à la demande du contrôle
qualité (dans la limite des 3 cycles), franchir la porte « brief » si le brief est complet.

## 5. Reprises et garde-fous
| Risque | Mécanisme |
|---|---|
| double exécution | bail exclusif par étape (refus 409 si déjà en cours) ; ressource « rendu » exclusive sur la machine |
| double déclenchement | création idempotente (clé) ; avancer est idempotent ; résultat déjà accepté reconnu par son jeton |
| perte de données | écriture atomique (fichier temporaire + renommage) sous verrou ; journal append-only ; fichiers de tâche et de résultat conservés par tentative |
| résultat en retard ou d'une autre tentative | refusé (jeton du bail) |
| résultat incomplet / invalide | contrat vérifié → tentative échouée, nouvelle tentative, puis blocage humain |
| cerveau muet / délai dépassé | bail expiré → `E_DELAI` par la surveillance (toutes les 2 min), nouvelle tentative |
| boucles infinies | 3 tentatives par étape, 3 cycles de correction, profondeur de relance n8n ≤ 60, portes évaluées 20 fois au plus par appel |
| validation automatique | clé humaine séparée |
| panne de n8n | l'état est chez DOTENDI ; au redémarrage, la surveillance reprend les missions actionnables sans refaire les étapes terminées |

Reprendre manuellement une mission : `POST /webhook/dotendi/evenement {"missionId": "..."}` (ou attendre la surveillance).
