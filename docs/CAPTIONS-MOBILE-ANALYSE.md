# Captions Mobile → DOTENDI : analyse et décision (18/10/2026)

## 1. Méthode et limites
- Aucun outil ou skill « Reverse Generate » n'est installé. `code-to-prd` existe mais rétro-documente un
  dépôt de code dont on dispose : inapplicable à Captions (code fermé). Méthode retenue : analyse fonctionnelle
  à partir des pages officielles, sans capture d'écran ni accès à l'application → les écrans et la navigation
  ne sont PAS reconstitués (voir § 6, captures demandées).
- Captions est aussi publié sous le nom « Mirage » (les pages help.mirage.app redirigent vers captions.ai/help).

## 2. Preuves sur Captions Mobile
| Niveau | Source | Contenu |
|---|---|---|
| Confirmé | [Tableau de disponibilité par plateforme](https://captions.ai/help/docs/feature-availability) | iOS / Web / Desktop (legacy), liste ci-dessous |
| Confirmé | [Fiche App Store](https://apps.apple.com/us/app/captions-ai-video-editor/id1541407007) (v13.39.0) | montage IA en un geste, édition par chat, AI Zoom, AI Scale, AI Denoise, sous-titres 91+ langues, doublage 29 langues ; abonnements 5,99 $/sem., 9,99 $/mois, 64,99 $/an, Max 24,99 $ |
| Confirmé | [Aide Android](https://captions.ai/help/platforms/android) | Android a un périmètre réduit (Free / Lite) |
| Confirmé | [Aide iOS](https://captions.ai/help/platforms/ios) | iOS 17+, projets non synchronisés entre appareils |
| Non vérifié | sites tiers | montage par suppression de mots dans la transcription, détails d'écrans, paramètres d'export |

Fonctions iOS confirmées (tableau officiel) : Prompt to Video, AI Creator, AI Twins, AI Ads, AI Shorts,
Generate Captions, AI Dubbing, Captions Camera, Teleprompter, Scripts, AI Edit, AI Trim, AI Voiceover,
AI Zoom, AI Censor, AI Denoise, AI Sound Effects, AI Music, AI Cutout, AI Eye Contact, Manual Trim, Keyframes,
Custom Text, Content Fit, Add/Delete/Split/Merge Clips, Reorder Shots, Shots Transition, Extract Audio, Title,
Import Voiceover/Sound Effects/Music, Media Overlays, Undo/Redo, Duplicate Projects, Description & Hashtags,
Copy Transcripts, Scale, Captions Cloud. Le détail de chaque fonction (réglages, limites) n'est pas documenté.

## 3. Cartographie Captions iOS → DOTENDI
| Captions iOS | DOTENDI | Verdict |
|---|---|---|
| Generate Captions, styles | sous-titres + 14 palettes, polices, animation | équivalent |
| AI Trim (pauses) | silences (ffmpeg) + modes | équivalent |
| **Manual Trim, Delete/Split/Merge clips** | **absent** (coupes uniquement automatiques) | **à construire** |
| AI Zoom, Keyframes | zooms auto + manuels, suivi du visage | équivalent (keyframes : partiel) |
| AI Denoise | débruitage ffmpeg | équivalent |
| AI Music, AI Sound Effects | bibliothèque locale + ducking + SFX auto | équivalent (sans génération) |
| Import Music / SFX / Media Overlays | musique, SFX, B-roll, logo | équivalent |
| Shots Transition | transitions aux coupes | équivalent |
| Scale, Content Fit | formats 9:16 / 16:9 / 1:1, cover | équivalent |
| Undo/Redo | réglages (077015b) | partiel |
| Custom Text, Title | scènes graphiques, bandeaux | partiel |
| AI Censor | absent | faisable localement (mots → bip / muet) |
| Copy Transcripts, Duplicate Projects | absent | faisable, faible valeur |
| AI Eye Contact, AI Cutout, AI Twins, AI Actors, Dubbing, Lip Dub, Prompt to Video | absent | **à ne pas développer** : modèles génératifs lourds, pas réaliste sur i5-7200U sans GPU |
| Captions Camera, Teleprompter | absent | hors périmètre (desktop, vidéos déjà tournées) |

## 4. API (catalogue public-apis, conditions vérifiées le 18/10)
| Service | Utilité | Accès et limites vérifiés | Confidentialité | Décision |
|---|---|---|---|---|
| [Pexels](https://www.pexels.com/api/documentation/) | recherche de B-roll vidéo | gratuit, clé ; 200 req/h, 20 000/mois ; lien visible vers Pexels + crédit ; interdit de répliquer Pexels | n'envoie que des mots-clés | **candidat n°1** (B-roll suggéré par mots-clés de la transcription) |
| [Pixabay](https://pixabay.com/api/docs/) | B-roll vidéo / images | gratuit, clé ; 100 req/60 s ; cache 24 h obligatoire ; pas de téléchargement massif ; attribution | mots-clés seulement | alternative |
| [Freesound](https://freesound.org/docs/api/overview.html) | effets sonores | clé ; 60/min, 2 000/jour ; original en OAuth2 ; licences par son (à filtrer, CC0 de préférence) | mots-clés seulement | plus tard |
| [Iconify](https://iconify.design/docs/api/) | icônes SVG des scènes | sans clé (non vérifié en détail) | aucune | plus tard |
| Transcription / TTS / montage cloud (Speak AI, Shotstack, Rendobar…) | — | payants ou à clé | **envoie les vidéos clients** | **rejeté** : whisper.cpp local suffit |

## 5. Diagnostic des saccades (mesures du 18/10, aucun rendu lancé)
- **C. Vidéo exportée** (A-chrome.mp4 et B-reference.mp4, 48,2 s) : 1444 écarts tous de 1/30 s, 0 image
  répétée sur 1445 (ffmpeg mpdecimate). **Aucune saccade mesurée dans le fichier.**
- **B. Vitesse du rendu** : 432,7 s (Chrome) / 703,6 s (référence) pour 48,2 s, soit 9 à 15 s par seconde de
  vidéo. Lent mais régulier ; limité par le CPU (2 cœurs).
- **A. Aperçu dans l'éditeur** : non mesuré. Facteurs constatés : RAM libre 1,85 Go / 7,9 Go, 2 Go de fichier
  d'échange utilisé, processus Claude ≈ 35 % du CPU total et ≈ 1,7 Go pendant la session. 171 erreurs React
  « Maximum update depth exceeded » observées dans l'onglet ouvert depuis la page `/` (absentes sur un onglet neuf
  de l'éditeur, origine non prouvée). L'aperçu indique déjà qu'il « peut saccader aux coupes ».
- **Test minimal recommandé** (A) : Claude fermé, éditeur seul, lire 10 s autour d'une coupe et compter les
  images affichées (événements `frameupdate` du lecteur) contre 300 attendues ; refaire avec Claude ouvert.
  Sans ce chiffre, aucun réglage de rendu ne doit être modifié.

## 6. Captures de téléphone demandées (pour reconstituer les écrans)
1. Accueil / liste des projets ; 2. écran juste après l'import ; 3. éditeur principal (barre d'outils du bas) ;
4. édition de la transcription ; 5. choix du style de sous-titres ; 6. Manual Trim / découpe de clips ;
7. AI Edit (liste des styles) ; 8. écran d'export (qualité, format). Préciser iPhone ou Android et l'offre.

## 7. Priorités (valeur / difficulté / risque / maintenance)
1. **Coupes manuelles** (supprimer un passage, restaurer une coupe, depuis la transcription et la timeline) —
   valeur très forte / moyenne / faible (même plan pour aperçu et rendu) / faible.
2. **Suggestion de B-roll Pexels** à partir des mots-clés — forte / moyenne / réseau + attribution / moyenne.
3. **Censure de mots** (bip ou muet) — moyenne / faible / faible / faible.
4. **Mesure de fluidité de l'aperçu** (test A) puis correction ciblée — forte si confirmé / faible / nul / nul.
5. **Annuler / rétablir étendu** aux corrections de transcription — moyenne / moyenne / faible / faible.

## 8. Décision d'architecture proposée (non implémentée)
Ajouter aux réglages `silence.manual: { removed: Interval[]; kept: Interval[] }` en **temps source** :
- `computeCutPlan` ajoute `removed` aux coupes, puis retire `kept` des coupes (une restauration gagne) ;
- plan, aperçu et rendu inchangés (ils consomment déjà `cuts.kept`) ; annuler / rétablir couvre ces
  modifications automatiquement (ce sont des réglages) ;
- ancien projet sans ce champ → listes vides (validation / valeurs par défaut) ;
- interface : dans la transcription, sélectionner des mots → « Supprimer ce passage » ; dans la timeline,
  sélectionner une coupe → « Restaurer ».
Temps source et non montage : une coupe manuelle reste attachée aux mêmes paroles quand les réglages
automatiques changent.
