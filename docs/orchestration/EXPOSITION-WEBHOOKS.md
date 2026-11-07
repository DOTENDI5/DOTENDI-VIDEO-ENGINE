# Exposition des webhooks de commande (instance n8n de TEST) — passerelle + Cloudflare Tunnel

État au 05/11/2026 : **phases 1 et 2 faites et testées en local ; aucun tunnel n'a encore été ouvert.**
La production n8n (port 5678) n'est jamais démarrée ni ciblée.

## 1. Architecture
```
Serveur du site ──HTTPS──▶ Cloudflare (*.trycloudflare.com, adresse aléatoire)
  ▶ cloudflared (connexion SORTANTE, aucun port ouvert sur le PC)
  ▶ 127.0.0.1:5700  passerelle (scripts/passerelle-webhooks.mjs)
  ▶ 127.0.0.1:5690  n8n de test : 2 routes seulement
```
| Couche | Contrôle |
|---|---|
| Passerelle | routes exactes `POST /webhook/dotendi/commande` et `POST /webhook/dotendi/commande-statut` ; tout le reste 404 ; autre méthode 405 ; secret propre à la route (temps constant) 403 ; JSON seulement 415 ; corps ≤ 16 Ko 413 ; 5 commandes et 60 suivis par minute et par IP, 30 commandes par heure au total 429 ; en-têtes transmis en liste blanche, Host réécrit ; réponse sans les en-têtes de n8n ; cible codée en dur 127.0.0.1:5690 (5678 refusé au démarrage) ; journal sans en-tête ni corps (`workspace/orchestration/passerelle.jsonl`) |
| n8n (08) | Header Auth natif, un secret par webhook (refus avant exécution) ; origine imposée `site-public` ; réponses réduites (liste blanche) |
| DOTENDI | fichier local refusé pour une commande `site-public` ; 404 sans chemin pour un identifiant inconnu |

Secrets : `workspace/orchestration/n8n-test/secrets-webhooks.json` (hors Git) ; en-tête `X-Dotendi-Webhook-Cle`.

## 2. Outil
`cloudflared` **2026.10.3** (publié le 21/10/2026), exécutable portable dans
`workspace/outils/cloudflared/2026.10.3/cloudflared.exe` (hors Git, sans installation système) :
SHA256 `76b2805253d0d6ffacb092a7acfbee99e7af6917835c0c5410e23f3ef5052da2`, identique aux notes de version et à l'empreinte
GitHub ; signature Authenticode valide « Cloudflare, Inc. ».

## 3. Procédure de lancement (dans cet ordre, quatre terminaux)
1. DOTENDI : `npm run editor` (127.0.0.1:3000).
2. n8n de test : `N8N_USER_FOLDER=workspace/orchestration/n8n-test N8N_PORT=5690 N8N_RUNNERS_BROKER_PORT=5691 N8N_LISTEN_ADDRESS=127.0.0.1 n8n start`
3. Passerelle : `node scripts/passerelle-webhooks.mjs` (attendre « Passerelle prête »).
4. Vérifier la passerelle en local : `node --no-warnings scripts/passerelle-verification.ts` (36 vérifications attendues).
5. Tunnel (seulement après autorisation) : `workspace/outils/cloudflared/2026.10.3/cloudflared.exe tunnel --no-autoupdate --url http://127.0.0.1:5700`
   — relever l'adresse `https://….trycloudflare.com` affichée ; ne **jamais** viser 5690, 5678 ou 3000 directement.
6. Vérifier depuis l'extérieur : `node --no-warnings scripts/passerelle-verification.ts https://….trycloudflare.com`.

## 4. Procédure d'arrêt
1. Tunnel : Ctrl+C dans son terminal (l'adresse publique cesse aussitôt d'exister). Ne jamais l'installer comme service.
2. Passerelle : Ctrl+C.
3. n8n de test et DOTENDI : Ctrl+C si plus nécessaires.
Contrôle : `netstat -ano | findstr "5700 5690"` ne doit plus rien afficher en écoute.

## 5. Redémarrage
Reprendre la section 3. **L'adresse publique change à chaque lancement du tunnel** : elle doit être recopiée dans la
configuration serveur du site à chaque fois (adresse fixe : tunnel nommé, compte et domaine Cloudflare).

## 6. Tests réalisés en local (05/11/2026)
| Test | Résultat |
|---|---|
| Tests automatiques de la passerelle (`tests/server/passerelle-webhooks.test.ts`, amont simulé) | **10/10** |
| `scripts/webhooks-securite-test.ts` (n8n direct) | **14/14** |
| `scripts/passerelle-verification.ts` (passerelle → n8n de test) | **36/36** ; 32 requêtes refusées → 0 exécution n8n |
| `npm test` | **648/648** ; typecheck et lint sans erreur |

## 7. Risques résiduels
- Adresse aléatoire découvrable : protégée par la passerelle, les secrets et la limite de débit.
- Cloudflare déchiffre le trafic à sa périphérie (commandes de test seulement).
- File de rendu unique : limitée à 30 commandes par heure.
- Disponibilité liée au PC allumé et aux quatre processus.
- Appartenance d'une commande à un client : à contrôler par le serveur du site (non couvert ici).
