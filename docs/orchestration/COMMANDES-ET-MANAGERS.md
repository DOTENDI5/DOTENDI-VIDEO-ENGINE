# Orchestrateur central : commandes, managers et socle n8n (v1, 05/11/2026)

> **Mise à jour du 05/11** : la chaîne complète (production, contrôle, validation, livraison) est décrite dans [CHAINE-MOTION-DESIGN-N8N.md](CHAINE-MOTION-DESIGN-N8N.md) ; le plan `pilotage-motion-design` ci-dessous reste disponible mais les commandes Motion Design utilisent désormais `commande-motion-design`.

**État en une phrase (04/11)** : une commande de test traverse réellement n8n (workflow 08 « ORCHESTRATOR »), est validée,
identifiée et enregistrée par DOTENDI, est transmise au **manager Motion Design** par les workflows 02/03 existants, et
revient avec un résultat structuré enregistré et un statut final `planifiee`. **18/18 vérifications**, rapport
`workspace/orchestration/rapport-commandes-20261105002354.json`. Le manager **ne produit rien** : ouvrir la production
est l'extension suivante, soumise à approbation.

## 1. Audit initial (05/11/2026)
| Élément | Constat | État |
|---|---|---|
| Dépôt | `C:\Users\PC\DOTENDI`, branche `perf/video-rendu-media` | — |
| n8n de production | `~/.n8n`, port 5678 : un seul workflow, « AGENT IA MARKETING 360 DOTENDI » | **non touché** (base non modifiée depuis le 30/10) |
| n8n de test | `workspace/orchestration/n8n-test`, ports 5690/5691, n8n 2.45.7 : workflows 01–07 | opérationnel et testé (01/11) |
| Contrats `dotendi.tache/1` / `dotendi.resultat/1` | `src/missions/contrats.ts`, sortie vérifiée par cerveau (`SORTIES`) | opérationnel et testé |
| Noyau des missions | états, portes, bail par étape, 3 tentatives, idempotence, reprise, verrous fichiers | opérationnel et testé |
| Managers | aucun avant ce travail | absent → **mg-motion-design construit** |
| Workers | cerveaux `cr-*` : `cr-motion-design`, `cr-production`, `cr-controle-creatif` réels ; stratège, scénariste, directeur motion **simulés** en test (moteur IA non autorisé) ; 3 indisponibles | inchangés |
| Connexion code ↔ n8n | HTTP + identifiant n8n « DOTENDI orchestrateur » (en-tête `x-dotendi-cle`) | opérationnel |
| Secrets nécessaires | clé orchestrateur (`workspace/missions/.cles.json`, hors Git, recopiée dans l'identifiant n8n de test), clé humaine (jamais dans n8n), `.env.local` (ElevenLabs, non utilisé ici) | aucune valeur affichée ni journalisée |

## 2. Ce qui a été construit
```mermaid
flowchart LR
  T[Commande de test] -- POST /webhook/dotendi/commande --> W8[n8n 08 ORCHESTRATOR]
  W8 -- POST /api/commandes --> C[(Commandes\nDOTENDI)]
  C -- validation, id, service → manager --> M[(Mission de pilotage\nnoyau existant)]
  W8 -- lance --> W2[n8n 02 Orchestrateur]
  W2 --> W3[n8n 03 Étape]
  W3 -- tâche dotendi.tache/1 --> MG[mg-motion-design]
  MG -- résultat dotendi.resultat/1 --> W3
  W3 -- dépôt vérifié --> M
  S[Suivi] -- POST /webhook/dotendi/commande-statut --> W8
  W8 -- GET /api/commandes/:id --> C
  C -- statut déduit de la mission + résultat enregistré --> W8
```
| Élément | Fichier | Rôle |
|---|---|---|
| Contrat `dotendi.commande/1` | `src/commandes/service.ts` (`CommandeSchema`) | `client {id, nom}`, `service` (motion-design, montage-video, graphisme), `objectif`, `brief`, `parametres`, `cleIdempotence?`, `test`, `origine` |
| Service des commandes | `src/commandes/service.ts` | validation (refus consigné dans `refus.jsonl`, rien n'est créé), identifiant `cmd-AAAAMMJJ-<client>-<hex>`, enregistrement idempotent, routage service → manager, mission de pilotage, statut déduit de la mission et enregistré à chaque changement (`synchroniser`) |
| API | `POST /api/commandes` (clé orchestrateur), `GET /api/commandes`, `GET /api/commandes/:id` (lecture) | |
| Plan `pilotage-motion-design` | `src/missions/modele.ts` | une étape `manager` (cerveau `mg-motion-design`) ; un plan sans porte entièrement exécuté passe en `planifiee` |
| Manager Motion Design | `src/managers/motion-design.ts`, carte `creatif/cerveaux/mg-motion-design.json`, contrat de sortie `SORTIES["mg-motion-design"]` | vérifie : service, disponibilité du worker (sa carte), données (lecture du cerveau existant), bibliothèque, plan (planification du cerveau existant, **sans rendu**), capacité de la ressource « rendu », profil client du studio (présence seulement). Décide `pret` / `incomplet` / `refuse`, prépare la distribution vers `cr-motion-design`, estime la durée de rendu **d'après les productions réelles mesurées** (sinon aucune estimation) |
| Managers Montage vidéo et Graphisme | `creatif/cerveaux/mg-montage-video.json`, `mg-graphisme.json` | **indisponibles** (non construits) : une commande est enregistrée et marquée `service_indisponible`, sans mission |
| Workflow n8n 08 | `orchestration/n8n/workflows/08-DtdCommandes0001.json` (généré par `npm run n8n:workflows`) | deux entrées : commande et suivi ; refus renvoyé tel quel ; lance 02 sur la mission de pilotage ; erreurs → 07 |
| Test d'intégration | `scripts/commandes-e2e.ts` | 18 vérifications réelles via n8n |
| Tests unitaires | `tests/commandes/commandes.test.ts` (dans `npm test`) | 8 tests |

Statuts d'une commande : `validee` → `transmise` → `chez_le_manager` → `planifiee` | `a_completer` | `refusee_par_manager` ;
ou `service_indisponible`, `bloquee` (mission bloquée), `annulee`, `erreur` (transmission impossible).

Les workflows 01–07 sont **identiques octet pour octet** (régénérés, aucune différence) ; le 08 a été importé et publié
dans l'instance de test seulement.

## 3. Tests réellement exécutés (05/11/2026)
| Test | Résultat |
|---|---|
| `npm test` | **630/630** ; `npm run typecheck` et `npm run lint` sans erreur |
| `node --no-warnings scripts/commandes-e2e.ts` (DOTENDI port 3000 + n8n de test port 5690) | **18/18 en 5 s** |
| Exécutions enregistrées par n8n le 05/11 (lecture seule de sa base) | **38, toutes réussies**, 0 erreur : 23 × 08, 10 × 02, 4 × 03, 1 × 06 |

Les 18 vérifications : réception HTTP 201 ; identifiant unique ; mission créée ; statut final `planifiee` ; décision du
manager `pret` avec distribution vers `cr-motion-design` ; 7 vérifications du manager toutes réussies ; résultat **non
simulé** ; historique `commande_validee → service_determine → transmise_au_manager → transmise→chez_le_manager →
chez_le_manager→planifiee → résultat enregistré` ; sur disque : `commande.json`, `mission.json` (étape terminée en
1 tentative), `tache.json` et `resultat.json` de la tentative, réservation faite par l'acteur `n8n` ; idempotence (même
envoi → HTTP 200, même commande, même mission) ; commande invalide → HTTP 400 et refus consigné ; service sans manager →
`service_indisponible` sans mission ; commande sans texte → `a_completer`, rien distribué ; suivi d'une commande inconnue
→ 404 ; API sans clé → 401.

Mesures : manager exécuté en 206 ms (0 appel IA, 0 $, 0 s de rendu) ; de la réservation au dépôt 0,6 s.

### Défaut trouvé et corrigé
Suivi d'une commande inconnue : **HTTP 500** avec le chemin absolu dans le message. Cause prouvée : le verrou était
pris dans le dossier de la commande avant de vérifier qu'elle existe (ENOENT). Correction : existence vérifiée d'abord
(404) ; test de régression ajouté.

## 4. Limites (ce que ce socle ne fait pas encore)
- Le manager **ne distribue pas réellement** : il prépare la distribution (`distribution[]`), aucune mission de production
  n'est ouverte. Ouvrir la production après approbation humaine est l'étape suivante.
- **Pas de pool de workers** : la ressource « rendu » reste exclusive (1 place). Capacité N, file prioritaire, registre de
  workers, estimation par style et format : à construire et à **mesurer** avant toute capacité annoncée.
- L'estimation de durée est une moyenne tous styles et formats confondus.
- Le profil client est seulement détecté, pas appliqué.
- Managers Montage vidéo et Graphisme : non construits.
- Un seul serveur DOTENDI, stockage en fichiers ; aucun test de charge.

## 5. Exploitation
```bash
N8N_USER_FOLDER=workspace/orchestration/n8n-test N8N_PORT=5690 N8N_RUNNERS_BROKER_PORT=5691 N8N_LISTEN_ADDRESS=127.0.0.1 n8n start
```
Envoyer une commande : `POST http://127.0.0.1:5690/webhook/dotendi/commande` ; suivre :
`POST http://127.0.0.1:5690/webhook/dotendi/commande-statut {"commandeId": "..."}`. Fichiers : `workspace/commandes/`
(`<id>/commande.json`, `<id>/evenements.jsonl`, `journal.jsonl`, `refus.jsonl`, `index-idempotence.json`).
