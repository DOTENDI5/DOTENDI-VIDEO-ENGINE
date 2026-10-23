# Test de stabilité (vidéo de 2 min 33) et liste de contrôle opérationnelle — 21/10/2026

Commit des corrections de l'audit : `53df12d` (19 fichiers : 18 modifiés + `tests/editor/timeline-forward.test.ts`).
Non commités : `src/components/editor/Workspace.tsx` (correction d'arrondi trouvée pendant ce test, § 3),
`docs/AUDIT-OPERATIONNEL-2026-10-20.md`, ce document. `carousel-dotendi/` laissé intact et non suivi.

Preuves : **[E]** export réel par l'application, **[M]** mesure, **[V]** images inspectées, **[T]** test automatique.

## 1. Conditions
- Fichier de test : la présentation DOTENDI intégrée au logiciel (`public/video-source.mp4`, pas une vidéo client)
  répétée 5 fois sans réencodage → 153,0 s, 1080×1920, 30 i/s, H.264/AAC, 237 Mo. Aucune vidéo existante ne
  dépassait 49 s ; les vidéos des autres projets (VIDEO 08/10/11/23) n'ont pas été utilisées (clients possibles).
- Avant le test [M] : disque C: 92,4 Go libres ; mémoire libre 1,29 Go sur 7,9 Go ; fichier d'échange 17,8 Go dont
  4,0 Go utilisés ; aucun autre rendu ; réglages de rendu inchangés (2 onglets, crf 20, medium, 1080×1920).
- Surveillance toutes les ~5 s : mémoire libre, mémoire virtuelle libre, fichier d'échange (le compteur « pages/s » ne
  répond pas sous ce Windows en français). Arrêt prévu : mémoire libre < 150 Mo pendant 30 s ou virtuelle < 500 Mo.

## 2. Résultats
| Étape | Résultat | Preuve |
|---|---|---|
| Import (route de l'interface) | projet `20261020-1237-4c3039` | [E] |
| Silences, mode Dynamique | 45 coupes, 2:33 → 2:23 ; timeline et panneau d'accord (45 / 45) | [E] |
| Transcription (rapide, q8_0, 2 fils) | 390 mots en **470 s** (3,1 s/s ; estimation 673 s). Mémoire libre min **421 Mo**, moyenne 680 Mo ; échange 3,9 → 5,0 Go | [E][M] |
| Scène « Énumération » | insérée depuis la bibliothèque après la correction du § 3 | [E][V] |
| Export final (4 291 images) | **terminé, vérification interne OK**. Mémoire libre min **473 Mo** (avant la veille), virtuelle ≥ 3,26 Go, échange ≤ 4,7 Go ; serveur toujours réactif | [E][M] |
| Interruption | veille Windows à 13:05:20, motif **« Button or Lid »** (capot ou bouton), réveil à 02:19:27 ; le rendu (images terminées, encodage en cours) a **repris seul** et s'est terminé à 02:27 | [M] journal système |
| Durée de calcul réelle | ≈ 23 min (15,5 min avant la veille + 7,7 min après) pour 143 s de montage, soit ≈ 9,7 s/s | [M] |

## 3. Défaut trouvé et corrigé pendant le test (non commité)
Cliquer sur un mot de la transcription plaçait la lecture **une image avant** le mot (arrondi à l'image la plus
proche : 17,64 s → image 529 = 17,633 s), donc sur la fin du mot précédent ; la bibliothèque B-roll ciblait alors la
phrase d'avant. Correction : arrondi à l'image suivante (`Workspace.tsx`). Vérifié dans l'interface : « Position
0:16.5 · mot « J'analyse, » » et énumération insérée [V].

## 4. Vérification du MP4 (`workspace/exports/Test stabilite 2m33 - montage.mp4`)
| Point | Résultat | Preuve |
|---|---|---|
| Durée | 143,03 s (vidéo 143,033 / audio 143,034) | [M] |
| Format | H.264 High, 1080×1920, 30 i/s constants, 4 291 images, écarts d'horodatage irréguliers : 0 | [M] |
| Taille / débit | 119,4 Mo, 6,7 Mb/s | [M] |
| Son | AAC 48 kHz stéréo ; −16,2 LUFS ; crête −1,7 dBTP (limiteur appliqué) | [E][M] |
| Synchronisation | décalage mesuré +5,0 / −0,3 / −10,8 / +11,8 ms à 1, 80, 120, 140 s : **pas de dérive** (< 1/3 d'image) | [M] |
| Sous-titres | présents sur toute la durée, mot prononcé en jaune, zone sûre | [V] |
| Coupes | 45 coupes appliquées (durée 2:23) ; aucun gel dans la vidéo source ; jonctions vérifiées par l'absence de gel hors scène | [M] |
| Scène graphique | énumération synchronisée visible (images 504–651) | [V] |
| Première / dernière image | noires / assombrie : fondu d'ouverture et de fermeture du profil (réglage) | [V][M] |
| Lecture | décodage complet sans erreur par FFmpeg ; **lecture dans un lecteur grand public non testée** | [M] |

Hypothèses non vérifiées : comportement sans veille (le rendu aurait dû durer ~23 min d'un seul tenant), vidéo
longue réelle d'un client (débit, éclairage, plusieurs locuteurs), export d'une vidéo > 3 min.

## 5. Liste de contrôle opérationnelle
**Prêt à utiliser** (vérifié par export réel)
- Import d'une vidéo 1080×1920, 30 i/s, jusqu'à 2 min 33.
- Détection des silences et coupes automatiques (Prudent, Dynamique).
- Transcription locale française (mode rapide) — relire le texte avant export.
- Sous-titres karaoké.
- Scène « Énumération » depuis la bibliothèque.
- Export final MP4 : format, durée, son synchronisé, limiteur de crête.

**Utilisable avec précautions**
- Exports longs : fermer les autres applications (mémoire libre tombée à 0,42–0,47 Go) ; **ne pas fermer le capot ni
  appuyer sur le bouton d'alimentation** pendant un export (veille constatée ; le rendu a repris mais a duré 13 h).
- Transcription : erreurs de mots en mode rapide ; noms propres à renseigner dans « Noms propres à reconnaître ».
- Fondu d'ouverture au noir : première image noire (miniature) — désactiver pour les réseaux sociaux si besoin.
- Scènes plein écran : composition dans la moitié haute quand des sous-titres chevauchent la scène ; liste immobile
  0,7 à 1,3 s entre deux éléments.
- Durées : prévoir ~3 s de transcription et ~10 s d'export par seconde de vidéo.

**Non vérifié**
- Débruitage, étalonnage, détection du visage, musique et ducking, écoute des effets sonores, B-roll vidéo, Lottie.
- Coupes manuelles, annuler / rétablir dans l'interface (tests automatiques seulement).
- Fluidité de l'aperçu dans le navigateur ; aperçu rapide 50 %.
- Vidéos > 3 min, autres résolutions, formats horizontal et carré en export réel, vidéos client.
- Lecture du MP4 dans les applications des réseaux sociaux.

**À corriger avant usage client**
- Mémoire : sous 0,5 Go libre pendant transcription et export sur 8 Go — décider d'une règle mesurée (fermer les
  applications, ou concurrence 1 si la mémoire libre au démarrage est faible) après un test comparatif.
- Fondu au noir par défaut sur les formats courts (décision de réglage).
- Commit de la correction d'arrondi (`Workspace.tsx`).

## 6. Comparaison 1 onglet de rendu / 2 onglets (21/10, 03:06–04:51)
Méthode : même projet, même fichier source, mêmes réglages (crf 20, medium, 1080×1920, 30 i/s), export par la route
du bouton « Exporter le MP4 final ». Seule différence : `concurrency: 1` dans `src/server/render.ts`, **modification
temporaire restaurée** ensuite par `git checkout` (fichier identique au commit `53df12d`). Un seul export à la fois.

| Mesure | 2 onglets (20/10) | 1 onglet (21/10) |
|---|---|---|
| Mémoire libre au lancement | 1 429 Mo | 644 Mo (vos applications ouvertes ; mon onglet d'aperçu fermé avant) |
| Démarrage (3 premières min, bundle) : min / moyenne | 478 / 691 Mo (−951 Mo par rapport au départ) | 217 / 426 Mo (−427 Mo) |
| Rendu des images : min / moyenne | 558 / 882 Mo (moyenne −547 Mo sous le départ) | 312 / 706 Mo (moyenne +62 Mo au-dessus du départ) |
| Fichier d'échange pendant le rendu des images | 4,40 → 4,77 Go | 5,50 → 5,58 Go (déjà monté pendant le bundle) |
| Durée du rendu des images (bundle compris) | 13 min 19 s | 15 min 06 s (**+13 %**) |
| Encodage FFmpeg | non comparable (veille) | non comparable (veille) ; après le réveil : mémoire libre min **101 Mo**, virtuelle libre min **≈ 730 Mo**, échange 6,47 Go |
| MP4 | 119 362 936 octets | **identique** : même taille, images identiques (PSNR infini), audio décodé identique |
| Vérification interne | OK | OK |

Interruptions : nouvelle veille à 03:27:45, motif **« Button or Lid »** (sur secteur, batterie 96 %), réveil à
04:43:50 ; le rendu a repris seul. Durée totale 6 270 s, dont ≈ 76 min de veille.

Limites : une seule mesure par réglage ; mémoire de départ très différente (autres applications) ; phase d'encodage
faussée par la veille dans les deux essais. Pendant la phase après le réveil, la boucle d'attente ne vérifiait plus le
seuil d'arrêt (seuil non atteint d'après le relevé : jamais 30 s sous 150 Mo, virtuelle ≥ 729 Mo).

Recommandation : **1 onglet sur cette machine (8 Go)** — pendant le rendu des images, la consommation est nettement plus
basse (≈ 0,5 à 0,6 Go de marge gagnée d'après les moyennes) pour +13 % de durée et un résultat identique. Le risque
principal se situe toutefois dans l'**encodage FFmpeg** (indépendant du nombre d'onglets) : à mesurer sans veille avant
toute autre décision. Réglage non appliqué au code (accord requis).
