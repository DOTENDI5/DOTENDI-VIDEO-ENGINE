# Résultats des tests — orchestration v1 (01/11/2026)

## 1. Ce qui a été exécuté
| Niveau | Commande | Résultat |
|---|---|---|
| Unitaires du noyau et des cerveaux (sans n8n) | `node --test tests/missions/*.test.ts` (inclus dans `npm test`) | **21/21** |
| Suite complète du projet | `npm test` | **590/590** ; `npm run typecheck` et `npm run lint` sans erreur |
| Intégration RÉELLE n8n + DOTENDI | `N8N_URL=http://127.0.0.1:5690 node --no-warnings scripts/missions-e2e.ts` | **21/21 vérifications en 263 s** (`workspace/orchestration/rapport-e2e-20261101010249.json`) ; relance partielle après corrections du script : 7/7 |

Environnement : n8n 2.45.7 en **instance isolée** (`workspace/orchestration/n8n-test`, ports 5690/5691, votre instance non
touchée), 7 workflows importés par `n8n import:workflow` et publiés par `n8n publish:workflow`, API DOTENDI (`next dev`, port
3000). Sur toute la session de test, n8n a enregistré **168 exécutions, toutes réussies** : 10 réceptions, 75 passages de
l'orchestrateur, 45 exécutions d'étapes, 20 notifications, 9 clôtures, 9 passages de surveillance, 0 erreur de workflow.

## 2. Les 11 points demandés (scénario nominal, via n8n)
| Point | Vérifié | Preuve |
|---|---|---|
| 1. mission enregistrée | oui | webhook → HTTP 201, identifiant unique |
| 2. brief analysé | oui | étape stratégie terminée, sortie conforme au contrat |
| 3. cerveaux compétents sélectionnés | oui | plan `motion-preset` : stratège → scénariste → directeur motion ∥ contrôle script → production → contrôle vidéo |
| 4. tâches distribuées | oui | réservations faites par n8n (acteur `n8n` dans le journal) |
| 5. cerveaux indépendants | oui | le scénariste ne reçoit que `{brief}` ; direction motion et contrôle du script **se chevauchent dans le temps** |
| 6. résultats au bon format | oui | 9 résultats, 0 hors contrat (revérifiés après coup) |
| 7. contrôle qualité exécuté | oui | format 1080×1920 / 10 s, contraste 11,28:1, aucun prix, −14,66 LUFS, −1,6 dBTP **mesurés à nouveau** sur la vidéo rendue |
| 8. validation humaine au bon moment | oui | arrêt après l'analyse (brief avec 2 manquants), avant le rendu (orientation), avant la livraison (résultat) ; l'orchestrateur qui tente de valider reçoit **HTTP 403** |
| 9. correction renvoyée au bon cerveau | oui | « corriger → direction-motion » : direction motion refaite (tempo 0,9), orientation redemandée |
| 10. reprise sans refaire le validé | oui | tentatives finales : stratégie 1, scénario 1, contrôle script 1, direction motion 2, production 2, contrôle vidéo 2 |
| 11. clôture et archivage | oui | « livrer » refusé (droits musicaux non vérifiés, seule option : archiver sans livrer) ; archivage par le workflow 05 ; toute modification ultérieure refusée (HTTP 409) |

## 3. Scénarios d'échec (via n8n)
| Scénario | Comportement observé |
|---|---|
| agent indisponible | stratège sans moteur IA autorisé : 3 tentatives `E_CERVEAU_INDISPONIBLE`, étape échouée, mission **bloquée**, validation « blocage » ; abandon humain → clôture |
| réponse invalide | brief sans objectif à la 1re tentative → `E_SORTIE_INVALIDE`, 2e tentative acceptée |
| résultat incomplet | script sans CTA ni répliques → refusé, refait |
| délai dépassé | n8n « tombe » après la réservation (simulé par appel direct de l'API) ; bail reculé dans le passé (**temps simulé** au lieu d'attendre 300 s) ; la surveillance n8n déclare `E_DELAI` et relance l'étape, qui réussit, sans intervention |
| validation refusée | « abandonner » à l'orientation → mission annulée → clôturée automatiquement |
| double déclenchement | même brief envoyé 2 fois en même temps → 1 seule mission (`deja: false/true`) ; 3 réveils simultanés → 1 seule réservation, 1 tentative, 1 validation |
| (supplément) brief complet | porte « brief » franchie sans humain, raison journalisée |
| (unitaire) boucle de corrections | 4e correction refusée (limite 3) |
| (unitaire) validation expirée | jamais approuvée : mission bloquée, décision humaine toujours possible |
| (unitaire) rejeu non autorisé | création refusée (403) |
| (unitaire) moteur IA | remplaçant local du CLI : réponse lue, coût compté, action sensible remontée ; réponse illisible → `E_SORTIE_INVALIDE` ; demande de précision → blocage humain |

## 4. Défauts trouvés et corrigés pendant les tests
1. Deux branches parallèles notifiaient deux fois la même validation (exécutions n8n 13 et 14) → chaque validation n'est
   remise qu'une fois (marquée sous verrou), test ajouté.
2. Une mission abandonnée n'était pas clôturée automatiquement → l'orchestrateur reçoit l'action « clôturer », test ajouté.
3. Conflit de port : le « task broker » de n8n utilise 5679 par défaut → instance de test sur 5690/5691.
4. Un rejeu pouvait être demandé par n'importe quel brief → rejeu interdit sauf autorisation explicite, test ajouté.

## 5. Limites (ce que ces tests ne prouvent pas)
- **Aucun cerveau IA n'a réellement rédigé** : stratège, scénariste et directeur motion sont rejoués depuis le scénario
  Yaar Bissap (`tests/missions/fixtures/yaar-bissap`, copie, sources non modifiées). Leurs résultats portent `simule: true`.
- Le moteur `claude-cli` n'a été testé qu'avec un remplaçant local ; un vrai appel consommerait le quota Claude : **à autoriser**.
- Délai dépassé : le passage du temps est simulé (bail reculé), le reste de la chaîne est réel.
- Notifications par e-mail non testées (SMTP absent) ; décisions humaines prises par le script de test avec la clé humaine.
- Un seul poste, un seul serveur DOTENDI (verrous de fichiers) ; pas de test de charge.
- Les missions de test sont dans `workspace/missions/` (archivées, marquées simulées) ; `config.json` y remet le rejeu à `false`.
