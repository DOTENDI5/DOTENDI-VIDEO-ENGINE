# Orchestration multi-agents DOTENDI / DR.STUDIO — architecture (v1, 01/11/2026)

**État en une phrase** : une mission de production motion peut être reçue, coordonnée par n8n, exécutée par des cerveaux
indépendants, contrôlée, validée par un humain aux étapes sensibles, corrigée, reprise après panne et archivée. Cela a été
**exécuté** de bout en bout avec n8n 2.45.7 (voir [RESULTATS-TESTS.md](RESULTATS-TESTS.md)). Les trois cerveaux rédactionnels
(stratège, scénariste, directeur motion) n'ont **pas encore de moteur IA autorisé** : dans les tests, leurs sorties sont
**rejouées** à partir du scénario Yaar Bissap existant, et chaque résultat rejoué est marqué `simule: true`.

| Document | Contenu |
|---|---|
| ce fichier | architecture, décisions techniques, ce qui est opérationnel / simulé / bloqué |
| [CERVEAUX-ET-CONTRATS.md](CERVEAUX-ET-CONTRATS.md) | cartographie des cerveaux, contrats d'échange, schémas JSON |
| [MISSIONS-ETATS-HITL.md](MISSIONS-ETATS-HITL.md) | modèle de données, machine à états, validations humaines, reprises |
| [N8N-ET-EXPLOITATION.md](N8N-ET-EXPLOITATION.md) | workflows n8n, configuration, identifiants, lancement, exploitation, journaux |
| [RESULTATS-TESTS.md](RESULTATS-TESTS.md) | tests unitaires et d'intégration réels, résultats, limites |
| [COMMANDES-ET-MANAGERS.md](COMMANDES-ET-MANAGERS.md) | orchestrateur central (n8n 08) : commandes, managers, socle testé le 04/11 |
| [CHAINE-MOTION-DESIGN-N8N.md](CHAINE-MOTION-DESIGN-N8N.md) | chaîne Motion Design complète (n8n 08 → 09 → 10), 8 scénarios réels du 05/11, inspection dans n8n |
| [EXPOSITION-WEBHOOKS.md](EXPOSITION-WEBHOOKS.md) | exposition sécurisée des 2 webhooks (passerelle + Cloudflare Tunnel) : lancement, arrêt, tests, risques |

## 1. Audit de l'existant (phase A)
| Élément | Constat vérifié |
|---|---|
| Agents réellement implémentés | 7 agents Claude Code `dotendi-*` : ils **maintiennent le code** du logiciel, ils ne produisent pas de publicité |
| Cerveaux créatifs `cr-*` | **rôles simulés** jusqu'ici (par une session de conversation) : aucune carte, aucun moteur, aucune file |
| Réutilisable et testé | schémas Brief/Script (`src/creatif/schemas.ts`), journal JSONL, grilles QC, bibliothèque avec accès par agent (`creatif/acces.json`), preset motion `recette-etapes`, export réel `runPresetExport` (normalisation −14 LUFS / −1,5 dBTP mesurée, blocage de livraison) |
| n8n | 2.45.7 installé (global) ; votre instance (`~/.n8n`) contient un workflow « AGENT IA MARKETING 360 DOTENDI » : **non touché** |
| Moteur IA | aucune clé API ; le CLI `claude` 2.1.302 est présent (quota de l'abonnement) |
| Contraintes n8n 2 | le nœud « Execute Command » est **désactivé par défaut** ; l'accès aux variables d'environnement depuis les nœuds aussi |
| Lacunes bloquantes avant ce travail | pas d'identifiant de mission, pas d'état persistant, pas de contrat d'échange, pas de reprise, pas de point d'arrêt humain outillé |

## 2. Architecture cible et décisions (phase B)
```mermaid
flowchart LR
  C[Client / vous] -- brief JSON --> W1[n8n 01 Réception]
  W1 -- POST /api/missions --> N[(Noyau des missions\nDOTENDI)]
  W1 --> W2[n8n 02 Orchestrateur]
  W2 -- avancer --> N
  W2 -- étape prête --> W3[n8n 03 Exécution d'étape]
  W3 -- réserver / déposer --> N
  W3 -- tâche --> B[Cerveaux\n/api/cerveaux/:id/executer]
  W2 -- validation --> W4[n8n 04 Notification]
  H[Humain\nclé humaine] -- décision --> N
  N -- réveil --> W2
  W6[n8n 06 Surveillance\n2 min] -- maintenance --> N
  W2 -- clôture --> W5[n8n 05 Clôture]
  W7[n8n 07 Erreurs] -- incidents --> N
```
| Décision | Raison |
|---|---|
| **n8n coordonne, DOTENDI garde l'état et les règles** | n8n déclenche, distribue, attend, relance et surveille ; la logique (machine à états, contrats, baux, idempotence) est du code TypeScript **testé** (20 tests) au lieu d'être dispersée dans des nœuds. Remplacer n8n ne change pas les règles. |
| Communication HTTP + JSON | seule voie propre dans n8n 2 (Execute Command désactivé) ; chaque échange est validé par schéma (zod, déjà dépendance du projet). |
| Stockage fichiers (JSON + JSONL), pas de base de données | aucune installation ; état lisible ; écriture atomique sous verrou ; suffisant pour un poste. Limite : un seul serveur DOTENDI. |
| Événementiel plutôt qu'une grosse boucle | chaque fin d'étape ou décision relance l'orchestrateur ; les étapes indépendantes partent **en parallèle** ; aucun workflow monolithique. |
| **Deux clés** : orchestrateur et humain | n8n ne possède que la clé orchestrateur : il **ne peut pas** approuver, livrer ou relancer (testé : HTTP 403). |
| Cerveaux = carte + moteur interchangeable | `deterministe` (code), `claude-cli` (IA, à autoriser), rejeu `fixture` (tests, autorisé explicitement). Remplacer un cerveau = changer sa carte ou son moteur, pas l'architecture. |
| Aucune nouvelle dépendance | n8n était déjà installé ; zod déjà présent. Instance n8n de test isolée (dossier et ports à part). |

## 3. Ce qui est réellement opérationnel, simulé, bloqué
| Composant | État | Preuve / raison |
|---|---|---|
| Noyau des missions (état, transitions, portes, baux, idempotence, corrections, reprise, clôture) | **opérationnel** | 20 tests unitaires + campagne réelle via n8n |
| API DOTENDI `/api/missions`, `/api/cerveaux` | **opérationnel** | appelée par n8n pendant les tests |
| 7 workflows n8n | **opérationnels dans l'instance de test** (importés, publiés, exécutés) | exécutions réelles listées dans RESULTATS-TESTS.md |
| `cr-production` (rendu réel) | **opérationnel** | rendus de 33 à 35 s pendant les tests |
| `cr-controle-creatif` (contrôles mesurés) | **opérationnel pour le technique** | format, contraste, prix, sonie, crête mesurés à nouveau ; **aucune note créative automatique** |
| `cr-stratege`, `cr-scenariste`, `cr-directeur-motion` | **simulés (rejeu)** | moteur `claude-cli` écrit et testé avec un remplaçant local, **jamais lancé pour de vrai** : consommation du quota Claude à autoriser |
| `cr-directeur-artistique` (affiches), `cr-realisateur-ia`, `cr-avatar` | **bloqués** | aucun moteur ni outil choisi (budget 0) ; un brief « affiche » est bloqué avec appel humain (testé) |
| Notifications | **partiel** | consignées (`notifications.jsonl`) ; nœud e-mail fourni **désactivé** : SMTP à configurer |
| Interface de décision | **ligne de commande** (`npm run missions -- decider …`) | pas encore de page web |
| Livraison au client | **jamais automatique** | « livrer » = copie locale dans `livraisons/` après décision humaine ; aucun envoi externe n'existe |
| Dépenses, publications, suppressions | **aucun exécuteur** | un cerveau peut seulement les *demander* : validation humaine `action_sensible`, rien n'est exécuté |

## 3 bis. Plan « motion-design » (ajouté le 01/11/2026)
Deuxième plan exécutable : `cr-motion-design` (20 styles de la bibliothèque Motion Design, rendu réel) → contrôle
`motion-design` → porte résultat → porte livraison. Les workflows n8n n'ont pas changé : ils appellent le cerveau par son
identifiant. Une correction automatique n'est plus tentée sur un cerveau déterministe (elle reproduirait le même
résultat) : l'humain décide directement. Voir [../motion-design/BIBLIOTHEQUE.md](../motion-design/BIBLIOTHEQUE.md).

## 4. Fichiers ajoutés
`src/missions/` (contrats, modèle, service, cerveaux, accès, réveil), `src/app/api/missions/**`, `src/app/api/cerveaux/**`,
`creatif/cerveaux/*.json` (8 cartes), `orchestration/n8n/workflows/*.json` (7 workflows), `scripts/n8n-workflows.mjs`
(générateur), `scripts/missions.ts` (pilotage humain), `scripts/missions-e2e.ts` (test réel), `scripts/n8n-executions.mjs`
(lecture des exécutions), `tests/missions/**`, `docs/orchestration/**`. Modifié : `package.json` (scripts `missions`,
`n8n:workflows`, dossier de tests). Aucun fichier existant du moteur vidéo n'a été modifié pour l'orchestration.
