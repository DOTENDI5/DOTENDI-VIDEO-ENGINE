# LIMITES CONNUES ET BUGS OUVERTS

Chaque ligne indique sa source. « Non vérifié » = repris d'un document sans nouveau test.

## Limites fonctionnelles
| # | Limite | Source |
|---|---|---|
| 1 | Un projet = une seule source vidéo ; pas de scanner multi-fichiers, pas de sélection de prises, pas de choix automatique du meilleur hook | `docs/ETAT-PROJET` §4 + cahier des charges ; non recontrôlé dans le code |
| 2 | Voix off séparée non implémentée | `docs/ETAT-PROJET` §4 |
| 3 | Orchestration complète et boucle de correction automatique (3 essais) non réalisées | cahier des charges |
| 4 | Séparation de profils DOTENDI Facecam / DR STUDIO Clients non implémentée dans le code | cahier des charges ; vérification code à faire |
| 5 | Miniature automatique, métadonnées suggérées, J/L-cuts : aucune trace dans `src/editor` | inventaire du 07/11 |
| 6 | Sources SDR Rec.709 8 bits uniquement | doc de passation |
| 7 | Exports horizontal et carré, vidéos > 3 min, B-roll, musique, débruitage : non testés en E2E | `docs/ETAT-PROJET` §4 |
| 8 | Contrôle automatique « 2 lignes maximum » des sous-titres : non prouvé | à vérifier dans `qc-captions.ts` |
| 9 | Style « Hormozi » absent | `STYLES_ET_PRESETS.md` |

## Qualité
| # | Problème | Détail |
|---|---|---|
| Q1 | Erreurs de transcription à confiance élevée non signalées (« tutoriel » 0,98, « concurrents » 0,68, « rentrer à viser » 0,60/0,85) | Relecture humaine obligatoire |
| Q2 | Aucune vérification à l'écoute | Claude ne peut pas écouter ; l'utilisateur doit écouter chaque rendu |
| Q3 | `freezedetect` signale les cartes statiques | Faux positif attendu |
| Q4 | Rendu lent : ≈ 9 s de calcul par seconde de vidéo ; Whisper ≈ 9 × la durée (medium) | Matériel i5-7200U |

## Ressources et droits (à traiter avant toute diffusion publique)
| # | Risque | Action |
|---|---|---|
| R1 | Superforce/EarnEdits : licence NON confirmée | Ne pas publier ; documenter la source |
| R2 | 10 WAV suivis de provenance inconnue (`studio/CLOUD-PREPARATION.md`) | Vérifier avant de rendre le dépôt public ; garder le dépôt PRIVÉ |
| R3 | 5 WAV `public/audio/*.wav` suivis | Idem |
| R4 | Pack Motion acheté : licence mono-utilisateur sans diffusion | Hors Git ; ne jamais publier |
| R5 | B-roll Pexels/Pixabay | Vérifier les conditions de chaque fichier |
| R6 | `remotion.config.ts` : `setPublicLicenseKey('free-license')` | **Vérifie ça avant d'agir** : la licence Remotion peut imposer une licence entreprise selon la taille de la société et l'usage commercial. À contrôler sur remotion.dev/license |
| R7 | Polices Comming/Godplan/Branche/Sigana/Tungsten/Kirgina : licences payantes | Non téléchargées, ne pas les ajouter sans licence |
| R8 | `.n8n/database.sqlite` (5,4 Mo) non suivi | Peut contenir des identifiants : ne jamais le versionner |

## Dette technique et fragilités repérées
- Fichiers volumineux : `SignatureScenes.tsx` (42 Ko, 2 tests seulement), `Scenes.tsx` (29 Ko).
- Dossier E2E `workspace/tests e2e/` effacé à chaque exécution : copier le rendu avant.
- `next.config.js` contient une adresse LAN fixe (`192.168.1.66`) à adapter à chaque réseau.
- `@remotion/core` en version `1.0.0-y.46` (atypique) : vérifier avant mise à jour.
- Plusieurs modules récents NON SUIVIS par Git (relais, commandes, managers, voix, 3 workflows n8n, scripts) : risque de perte tant qu'ils ne sont pas commités.
- `README.md` à la racine : non relu dans cette archive ; peut décrire un état antérieur.
- Aucun remote Git configuré : aucune sauvegarde distante avant cette archive.
