# Rapport de contrôle qualité — <production> — version <vN>

> Copier dans `workspace/productions/<production>/rapport-qc.md`. Chaque ligne obligatoire porte une preuve
> (mesure, image, minutage). « Non vérifié » est une réponse acceptable ; « OK » sans preuve ne l'est pas.

- Fichier contrôlé : `exports/<nom>.mp4` — date du contrôle :
- Profil appliqué : `studio/clients/<slug>/profil.json` (statut : …)
- Contrôleur : Claude Code / <nom>

## 1. Mesures techniques (obligatoire)
| Point | Attendu (profil / brief) | Mesuré | Commande | OK ? |
|---|---|---|---|---|
| Dimensions, i/s | `export.resolution`, `export.fps` | | ffprobe | |
| Durée | ≤ `export.dureeMaxSec` | | ffprobe | |
| Codec vidéo / audio | H.264 / AAC | | ffprobe | |
| Sonie intégrée | `son.lufsCible` ± 1 LU | | loudnorm summary | |
| Crête vraie | ≤ −1 dBTP | | loudnorm summary | |
| Vérification intégrée du logiciel | aucun problème | | historique des rendus | |
| Première image | pas d'écran noir (sauf choix écrit) | | planche accroche | |

## 2. Contrôle visuel (obligatoire)
| Point | Comment | Résultat (minutage des défauts) |
|---|---|---|
| Accroche 0–4 s | planche 10 i/s + lecture normale : pas de zoom qui revient en pleine phrase, visage jamais coupé | |
| Sous-titres | lecture complète : mots exacts, synchro, lisibles sur téléphone, dans la zone sûre, pas sous une scène | |
| Inserts | chaque insert illustre son idée, texte lisible ≥ 1 s, couleurs/polices du profil | |
| Raccords | chaque coupe : pas de saut gênant, pas d'image vide | |
| Fin / appel à l'action | texte exact, lisible, durée suffisante | |

## 3. Contrôle sonore (obligatoire, au casque)
| Point | Résultat |
|---|---|
| Voix intelligible du début à la fin | |
| Musique présente (ou absence autorisée par le profil), fondus propres | |
| Ducking : musique plus basse sous la voix | |
| SFX : placés sur une action visible, pas sur une syllabe importante, pas répétitifs | |
| Pas de clic aux coupes, pas de saturation | |

## 4. Conformité au profil et au brief
| Critère (`profil.validation.criteres`, `profil.interdits`, brief) | Respecté ? | Preuve |
|---|---|---|

## 5. Licences
| Fichier utilisé | Licence | Confirmée par l'utilisateur ? |
|---|---|---|

## Verdict
- [ ] **Validé** — livrable
- [ ] **À corriger** — liste ci-dessous, nouvelle version vN+1
- [ ] **Bloqué** — par :

Corrections demandées :
-
