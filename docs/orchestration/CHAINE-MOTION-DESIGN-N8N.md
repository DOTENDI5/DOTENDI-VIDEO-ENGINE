# Chaîne Motion Design dans n8n : commande → manager → worker → contrôle → humain → livraison (05/11/2026)

Suite de [COMMANDES-ET-MANAGERS.md](COMMANDES-ET-MANAGERS.md). Instance n8n **de test uniquement** (port 5690,
`workspace/orchestration/n8n-test`). Votre instance (port 5678, « AGENT IA MARKETING 360 DOTENDI ») n'est pas touchée.

## 1. Workflows
| Workflow | État | Responsabilité | Entrée | Sortie | Erreurs |
|---|---|---|---|---|---|
| 01–07 | **inchangés** (fichiers identiques octet pour octet) | briefs, orchestrateur générique, étape, notification, clôture, surveillance, erreurs | — | — | — |
| **08 ORCHESTRATOR (commandes)** | modifié | reçoit la commande, la fait valider/enregistrer par DOTENDI, **aiguille par manager** (`Quel manager ?`), répond ; suivi d'une commande | `POST /webhook/dotendi/commande` (`dotendi.commande/1`) ; `POST /webhook/dotendi/commande-statut {commandeId}` | `{commandeId, statut, service, manager, missionId}` ; suivi : statut, résultat du manager, résultat de production, historique | refus 400 renvoyé tel quel ; 404 au suivi ; échec → 07 |
| **09 Manager Motion Design** | nouveau | coordonne la chaîne : demande au noyau ce qui est prêt, confie chaque étape à son unité **en attendant son compte-rendu**, notifie les validations, clôture, puis se relance | `{missionId, profondeur}` (sous-workflow) | aucune (agit) | garde-fou de profondeur (60), erreur → 07 ; étape non réservée → pas de relance (surveillance) |
| **10 Exécution par un worker** | nouveau | réserve l'étape (bail), appelle l'unité (manager ou worker), dépose le résultat vérifié ou signale l'échec, **rend un compte-rendu** | `{missionId, etapeId, cerveau, profondeur}` | `{reservee, depot, statutResultat, simule, erreurs, dureeMs}` | 409 → « non réservée » ; unité injoignable → `/echec` |

```mermaid
flowchart TD
  C[Commande] --> W8[08 ORCHESTRATOR\nRéception → Enregistrer → Acceptée ? → Transmise ? → Quel manager ?]
  W8 -- refus 400 --> R1[Réponse : refusée]
  W8 -- service sans manager --> R2[Réponse : service indisponible]
  W8 -- mg-motion-design --> W9[09 Manager Motion Design\nAvancer → Répartir → Type d'action]
  W9 -- étape manager --> W10a[10 : mg-motion-design\nprofil client, fichiers, plan, capacité]
  W9 -- étape motion-design --> W10b[10 : worker cr-motion-design\nrendu réel]
  W9 -- étape controle-motion --> W10c[10 : cr-controle-creatif\ncontrôle technique et créatif]
  W10a & W10b & W10c --> CR[Compte-rendu] --> W9
  W9 -- demander_validation --> W4[04 Notification]
  W9 -- cloturer --> W5[05 Clôture]
  H[Humain\nclé humaine] -- décision --> N[(Noyau)] -- réveil --> W2[02 générique] --> W5
  W6[06 Surveillance 2 min] -- reprise --> W2
```

## 2. Le plan `commande-motion-design` (noyau DOTENDI)
`manager` (mg-motion-design) → **porte `distribution`** (franchie seule si la décision du manager est `pret`, sinon
blocage humain « abandonner », aucune production) → `motion-design` (worker cr-motion-design, **paramètres préparés par
le manager**) → `controle-motion` (cr-controle-creatif) → porte `resultat` (humain) → porte `livraison` (humain) → clôture.

Le manager : applique le **profil client** (`studio/clients/<id>/profil.json`) aux rôles que la commande laisse libres
(palette → couleurs, police de titre → typographie si elle existe localement, ton → direction artistique ; une police
absente est signalée, jamais remplacée) ; vérifie les **fichiers** fournis (présents, dans le projet, extension conforme ;
le décodage n'est connu qu'au rendu) ; planifie avec le code du worker **sans rendu** ; lit la capacité « rendu ».

Statut de la commande, enregistré à **chaque** modification de la mission : `transmise` → `chez_le_manager` →
`en_production` → `controle_qualite` → `attente_validation` → `livree` → `terminee` ; ou `a_completer`,
`refusee_par_manager`, `bloquee`, `annulee`. La commande garde aussi `resultatManager` et `resultatProduction` (vidéo,
simulé ou non, tentatives, erreurs, contrôle, validation en attente, décisions, livraison).

Garde-fous réutilisés : bail exclusif par étape (aucune double exécution), ressource « rendu » exclusive (1 place),
3 tentatives puis blocage humain, correction automatique écartée pour un cerveau déterministe, idempotence de la
commande, clé humaine obligatoire pour décider (n8n reçoit 403).

## 3. Inspecter la chaîne dans n8n (instance de test)
1. Démarrer DOTENDI (`npm run editor`) et l'instance de test :
   `N8N_USER_FOLDER=workspace/orchestration/n8n-test N8N_PORT=5690 N8N_RUNNERS_BROKER_PORT=5691 N8N_LISTEN_ADDRESS=127.0.0.1 n8n start`
2. Ouvrir http://localhost:5690. **Première ouverture** : n8n demande de créer le compte propriétaire de cette instance
   locale (page « Set up owner account ») : saisir votre adresse, votre nom et un mot de passe de votre choix. Ce compte
   n'existe que dans `workspace/orchestration/n8n-test` (hors Git) ; il ne touche pas votre instance du port 5678.
3. Menu **Overview** → onglet **Workflows** : les 10 workflows « DOTENDI 01 … 10 ».
4. Ouvrir **DOTENDI 08 — ORCHESTRATOR (commandes)** : deux entrées à gauche (« Commande reçue », « Suivi demandé ») →
   « Config » → « Type d'entrée » → branche commande : « Enregistrer la commande » → « Commande acceptée ? » (non → refus) →
   « Transmise à un manager ? » (non → « commande sans manager ») → réponse → « Quel manager ? » → « Appeler le manager
   Motion Design (09) ». Double-cliquer un nœud pour voir ses paramètres (aucun secret : l'accès passe par l'identifiant
   « DOTENDI orchestrateur », dont la valeur n'est jamais affichée).
5. Ouvrir **DOTENDI 09 — Manager Motion Design** : « Avancer la mission (noyau) » → « Répartir les actions » → « Type
   d'action » (étape / validation / clôture / attente) → « Quelle étape ? » → trois branches numérotées 1, 2, 3 vers le
   workflow 10 → « Compte-rendu de l'étape » → « Suite (manager) » (la boucle : le workflow se relance lui-même).
6. Ouvrir **DOTENDI 10 — Exécution par un worker** : « Réserver l'étape (bail) » → « Réservée ? » (non → compte-rendu
   « non réservée », aucune double exécution) → « Appeler l'unité » → « L'unité a répondu ? » → dépôt ou échec → compte-rendu.
7. **Trajet réel d'une commande** : dans un workflow, onglet **Executions** (en haut) → cliquer une exécution → n8n
   affiche le chemin suivi en vert et, en cliquant un nœud, ses données d'entrée et de sortie. Les exécutions des
   commandes de test du 05/11 y sont (identifiants dans le rapport de la section 4).

## 4. Tests réellement exécutés (05/11/2026)
| Test | Résultat |
|---|---|
| `npm test` | **637/637** ; `npm run typecheck` et `npm run lint` sans erreur |
| `node --no-warnings scripts/commandes-chaine-e2e.ts` (DOTENDI 3000 + n8n de test 5690), passe finale sur le code final | **29/29 en 323 s** — `workspace/orchestration/rapport-chaine-20261105020823-s12654.json` |
| Exécutions n8n pendant la passe finale (lecture seule de la base) | **189, toutes réussies, 0 erreur** : 141 × 08 (commandes et suivis), 18 × 09, 13 × 10, 6 × 04, 5 × 02, 3 × 06, 2 × 03, 1 × 05 (exécutions n° 2030 à 2218) |

| Scénario | Commande / mission | Preuve | Statut final |
|---|---|---|---|
| 1. Commande valide | `cmd-20261105-test-socle-33e188` / `m-20261105-test-chaine-202611050208-a82e` | profil appliqué (fond #0b0614, principale #ff3b6b, secondaire #ffd23f, Archivo, ton) ; manager `pret` ; worker déclenché, 1 tentative, **non simulé** ; vidéo rendue `…/etapes/motion-design/t1/motion-neon-glow.mp4` ; contrôle `conforme` | attente de validation, puis terminée (7, 8) |
| 2. Commande incomplète | `cmd-20261105-test-socle-54ea0a` / `…-5126` | manager `incomplet` (« Texte principal absent ») ; worker jamais déclenché ; blocage humain « abandonner » | `a_completer` (en attente d'une personne) |
| 3. Déjà envoyée | même que 1 | HTTP 200, `deja: true`, même commande et même mission ; une seule tentative de production, aucun dossier `t2` | — |
| 4. Worker indisponible | `cmd-20261105-test-socle-96de32` / `…-3389` | ressource « rendu » occupée 45 s (porteur de test) : le manager le voit ; réservation refusée (0 tentative) ; reprise automatique par la surveillance 06 après libération | `attente_validation` (en attente d'une personne) |
| 5. Erreur de production | `cmd-20261105-test-socle-7eff49` / `…-610a` | fond vidéo corrompu : 3 tentatives réelles, FFmpeg « moov atom not found / Invalid data » ; blocage « relancer / abandonner » | `bloquee` (en attente d'une personne) |
| 6. Échec du contrôle qualité | `cmd-20261105-test-socle-988e12` / `…-5397` | texte de 49 caractères pour 4 à 8 conseillés : `lisibilite` en échec, décision `a_corriger` ; correction automatique écartée (cerveau déterministe, 1 seul rendu) ; décision humaine demandée | `attente_validation` (en attente d'une personne) |
| 7. Validation humaine | commande 1 | n8n (clé orchestrateur) tente de décider → **HTTP 403** ; décision « approuver » puis « livrer » avec la clé humaine, au nom « test-e2e (script, commande de test) » | — |
| 8. Commande terminée | commande 1 | copie dans `workspace/missions/livraisons/m-20261105-test-chaine-202611050208-a82e/`, clôture par 02 → 05, synthèse, archive | `terminee` |

### Défauts trouvés par ces tests et corrigés
1. **Rendu bloqué indéfiniment** quand FFmpeg s'arrête au démarrage (fond média illisible) : le rendu attendait
   l'événement « drain » d'un processus déjà terminé. Cause prouvée (FFmpeg arrêté en 328 ms, ancienne logique bloquée,
   test reproduit). Correction : `ecrireDansProcessus` (`src/motion-pack/rendu.ts`) échoue dès que le processus est
   terminé, avec son message ; 2 tests de régression. Avant correction, la protection existante a fonctionné : bail expiré
   → `E_DELAI` par la surveillance, sans double production.
2. **Mission inconnue → HTTP 500** avec chemin absolu (défaut préexistant du noyau, même cause que celui des commandes du
   04/11) : existence vérifiée avant le verrou → 404 ; test de régression.
3. Environnement : après deux redémarrages, le cache de développement de Next.js ne servait plus les routes à deux
   segments dynamiques (404). Cache **déplacé** (pas supprimé) vers `.next/dev-sauvegarde-20261105`, régénéré au
   démarrage suivant.

## 5. Encore bloquant ou non fait
- Décisions humaines du test prises par le script (clé humaine, nom « test-e2e ») : la chaîne réelle exige une personne.
  Quatre validations de test restent **en attente** pour vous (scénarios 2, 4, 5, 6).
- Un seul rendu à la fois (ressource exclusive, capacité 1) : pas de pool de workers parallèles ; capacité supérieure
  non mesurée.
- Notifications : fichier `notifications.jsonl` et workflow 04 ; **e-mail non configuré** (aucun SMTP).
- Après une décision humaine ou une reprise par la surveillance, la suite passe par l'orchestrateur générique 02/03
  (mêmes règles du noyau), pas par 09/10.
- Managers Montage vidéo et Graphisme : non construits (commande enregistrée « service indisponible »).
- `scripts/commandes-e2e.ts` (socle du 04/11) attend encore l'ancien statut `planifiee` : remplacé par
  `scripts/commandes-chaine-e2e.ts`.

## 6. Coûts
**0 $** : rendus et contrôles locaux (Chromium de Remotion, FFmpeg), aucun appel d'API payant, aucune génération IA,
aucune voix. Temps machine mesuré : passe finale 323 s pour 6 rendus et 5 échecs de rendu rapides.

## 7. Sécurisation des webhooks du 08 (phase 1 de l'exposition, 05/11/2026)
- **Authentification** : `commande` et `commande-statut` exigent l'en-tête `X-Dotendi-Webhook-Cle` (Header Auth natif de
  n8n). Deux secrets distincts (identifiants n8n « DOTENDI webhook commande » / « DOTENDI webhook statut », chiffrés dans
  l'instance de test) ; copie pour le futur serveur du site dans `workspace/orchestration/n8n-test/secrets-webhooks.json`
  (hors Git). Un refus (403) est rendu **avant** l'exécution du workflow : aucune exécution, aucune commande.
- **Origine imposée** : toute commande reçue par le webhook devient `site-public` ; DOTENDI y refuse tout fichier local
  (`medias.chemin` autre que `auto`), ce qui empêche de faire apparaître le média d'un autre client.
- **Réponses réduites** : commande → `{commandeId, deja, statut}` ; statut → liste blanche (statut, décision du manager et
  manquants, rendu disponible oui/non, tentatives, codes d'erreur, résumé du contrôle, type de validation requise, livrée,
  événements, dates). Aucun chemin, identifiant interne, nom de décideur ni message brut ; erreur serveur → 502 générique.
- Preuves : `scripts/webhooks-securite-test.ts` **14/14** (rapport `workspace/orchestration/rapport-securite-webhooks-20261105231504.json`).
- Non couvert par cette phase : filtrage des autres chemins n8n (interface, `/webhook-test/`, webhooks 01 et 02…) et
  limitation du débit → phase 2 (reverse proxy) ; appartenance d'une commande à un client → serveur du site.
