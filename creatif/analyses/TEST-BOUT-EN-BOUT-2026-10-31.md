# Test de bout en bout réel — « Yaar Bissap, recette du bissap glacé » (31/10/2026)

**Résultat : la chaîne fonctionne techniquement de bout en bout ; le livrable est refusé par le contrôle qualité (4,8/10,
seuil 7) et ne doit pas être montré à un client.** Première preuve d'exécution d'un MP4 produit à partir d'un brief par les
cerveaux (simulés par la session principale) et le moteur DOTENDI.

## Ce qui a été exécuté
| Étape | Cerveau (simulé, aucun agent) | Outil réel | Résultat |
|---|---|---|---|
| 1. Brief | stratégie | `validateBrief` | valide (0 problème) ; 2 manquants : recette officielle, logo |
| 2. Script | scénariste | `validateScript` | valide ; texte à l'écran uniquement (pas de voix off) |
| 3. Plan motion | motion | `planFromParams` (preset `recette-etapes`, seul preset exécutable) | 4 scènes, 300 images, 0 avertissement |
| 4. QC avant rendu | contrôle qualité | `qc.ts` | contrastes 11,3 / 7,3 / 6,8:1, durée, mots par ligne, prix : tous ok |
| 5. Rendu | — | worker DOTENDI (`renderPlan`, composition `MotionPreset`) | **MP4 rendu en 51 s** : 1080×1920, 30 i/s, 300 images, 10,05 s, H.264 + AAC, 643 ko |
| 6. QC après rendu | contrôle qualité | ffprobe, EBU R128, planche de 30 images à 3 i/s, grille `motion`, `validateRapportQC` | **à corriger** (rapport valide) |
| Journal | — | `journal.ts` | 6 entrées, dont le blocage final `E_QC_ECHEC` |

Fichiers (hors Git) : `workspace/creatif/test-e2e-yaar-bissap/` — `brief.json`, `script.json`, `params.json`, `plan.json`,
`qc-avant-rendu.json`, MP4, `planche.jpg`, `rapport-qc.json`, `journal.jsonl`. Script de test : dossier temporaire de la session
(aucun fichier du dépôt créé ou modifié pour ce test).

## Ce que montre la planche (30 images successives, 3 i/s)
| Temps | Contenu |
|---|---|
| 0,0–1,9 s | titre « Bissap glacé maison » (entrée par fondu/montée), seul, petit, aligné à gauche |
| ≈ 2,0 s | image presque vide (intitulé « POUR 1 LITRE » très petit) |
| 2,3–5,0 s | 4 éléments numérotés apparaissent un par un (≈ toutes les 0,7 s) ; le dernier en couleur pleine, les précédents atténués ; grands numéros « 01…04 » en filigrane |
| 6,7–8,3 s | résultat « 1 litre bien frais » en jaune d'accent |
| 8,7–10,0 s | marque « YAAR BISSAP » |

## Contrôle qualité (grille `motion`, notes provisoires de l'agent — à confirmer par un humain)
| Critère | Note | Constat |
|---|---|---|
| Message | 7 | la recette se comprend |
| Guidage du regard | 6 | apparition un par un efficace ; filigranes peu utiles |
| Timing | 6 | rythme régulier ; image creuse vers 2,0 s |
| Lisibilité mobile (bloquant) | 5 | texte petit, à gauche, moitié basse vide (estimé sur la planche, **non mesuré**) |
| Son | 0 | **piste muette mesurée (−70 LUFS)** |
| **Score** | **4,8 / 10** | décision **à corriger** ; contrôles échoués : audio absent, CTA absent |

## Défauts constatés et cause
1. **Vidéo muette** : la composition `MotionPreset` n'a aucune piste son ; la règle DR STUDIO « musique obligatoire » ne peut
   pas être respectée par cette voie.
2. **CTA du script perdu** : le preset `recette-etapes` n'a pas de champ CTA ; le script validé ne correspond pas au format
   que le moteur sait rendre.
3. **Mise en page peu adaptée au vertical publicitaire** : texte petit et collé à gauche (preset conçu pour une recette, pas
   pour une publicité).
4. **Pas d'image produit** : le preset n'affiche que du texte.
5. **Typage** : `RenderRequest` n'autorise pas `MotionPreset` (le worker l'accepte) ; le test a dû contourner le typage.
   Il n'existe pas de route d'export officielle pour un preset paramétré.

## Ce que le test prouve / ne prouve pas
- **Prouvé** : brief → script → plan → rendu → QC → journal s'enchaînent avec le code existant ; les contrôles bloquent un
  livrable insuffisant au lieu de le laisser passer.
- **Non prouvé** : qualité créative publicitaire (le seul preset est une recette en texte) ; son ; jugement humain (à faire).

## Corrections à décider (aucune appliquée)
1. Ajouter une piste musicale au rendu des presets (ou produire la pub dans le moteur de montage `AutoEdit`, qui gère musique,
   SFX et cartes de fin) — **modification du pipeline : accord requis**.
2. Ajouter un champ CTA et un format « publicité » au preset, ou créer un preset publicitaire (agent `dotendi-remotion`).
3. Exposer proprement l'export d'un preset paramétré (typage + route).
4. Revue humaine du MP4 sur téléphone, notée sur la grille `motion`.

---

## Suite — extension du preset et nouveau rendu (31/10/2026, sur accord « Étendre le preset »)

### Modifications (4 fichiers + 1 test, aucune autre partie du moteur touchée)
| Fichier | Changement | Cause établie |
|---|---|---|
| `src/motion/schema.ts` | options facultatives `align` (gauche/centre) et `music` {`path` dans `assets/music/` seulement, `volume` 0–1, `startSec`} ; avertissement « licence à confirmer » | rendu muet ; alignement à gauche ; musique source avec 1,71 s de silence initial (mesuré) |
| `src/motion/presets/recette-etapes.ts` | texte facultatif `cta` (40 car.) ; carte de fin allongée à 2,2 s avec CTA ; CTA = grande ligne, signature dessous ; musique et fondus dans le plan | CTA du script perdu ; CTA illisible en sous-titre (vu sur la planche v2) |
| `src/remotion/MotionPreset/MotionPreset.tsx` | piste `Audio` (bibliothèque, `trimBefore`, fondu 0,3 s / 1 s) | rendu muet |
| `src/server/render.ts` | typage : `MotionPreset` et `MotionPlan` acceptés (le worker les acceptait déjà) | contournement de type dans le test |
| `tests/editor/motion-preset-pub.test.ts` | 7 tests (rétrocompatibilité, CTA, alignement, musique, refus des chemins hors bibliothèque) | — |
Sans les nouvelles options, le plan produit est identique à celui d'avant (testé). Le champ CTA apparaît aussi dans la page
`/motion` (liste des textes du preset) ; l'alignement et la musique n'y sont pas encore réglables (non développé).
Contrôles : `npm test` 562/562, `npm run typecheck` et `npm run lint` sans erreur.

### Rendus
| Version | Durée de rendu | Son mesuré | Constat sur images successives |
|---|---|---|---|
| v1 | 51 s | muet (−70 LUFS) | CTA absent, alignement gauche |
| v2 | 34 s | −19,8 LUFS, crête −5,7 dBFS ; **silence 0–1,76 s** | titre, résultat, fin centrés ; CTA présent mais minuscule |
| v3 | 30 s | −19,8 LUFS, crête −5,5 dBFS, **aucun silence**, fondu de sortie mesuré (−25,9 → −30,2 LUFS momentanés sur la dernière seconde) | CTA « Partage ta version en commentaire » en grand, centré, « YAAR BISSAP » dessous |

### QC v3 (notes provisoires de l'agent, à confirmer par un humain)
Message 7 · regard 6 · timing 6 · lisibilité mobile 6 · son 5 (présent, fondus et niveau mesurés, **non écouté**, licence
Mixkit « à vérifier ») → **6,0 / 10, encore sous le seuil de 7 : à corriger.**
Défauts restants : deux images presque vides entre scènes (≈ 5,7 s et ≈ 7,7 s, fondus enchaînés) ; liste et titre encore
petits pour un téléphone ; pas d'image produit ; sonie −19,8 LUFS sous la cible −14 (aucune normalisation dans ce chemin de
rendu) ; licence de la musique non confirmée.

---

## Suite — correction des défauts restants et rendu v4 (31/10/2026, sur demande « Corriger les défauts restants »)

### Diagnostic (mesuré avant correction)
| Défaut v3 | Cause établie | Preuve |
|---|---|---|
| Images « presque vides » vers 5,7 s et 7,7 s | En partie un effet de l'échantillonnage à 3 i/s : la scène sortante s'estompe pendant 0,3 s (fondu de sortie), puis la suivante entre par révélation (masque). Ce n'est pas une image vide maintenue | images à 10 i/s : 5,7 s liste à ≈ 70 % ; 5,8 s vide ; 5,9 s résultat à moitié révélé. Calcul sur le plan (`sceneEnvelope`) : 13 images sous 50 % de visibilité |
| Titre et CTA petits | mise en page « titre » / « phrase » : 84 px (titre de 19 car.) et 68 px (CTA de 33 car.) pour 1080 px de large | `preferredTitleSize` (Scenes.tsx) |
| Liste | rendue par la liste synchronisée (`SpokenList`, car le preset fournit `itemTimes`) : 96 px au plus, **alignée à gauche même avec `align: centre`** ; `LIST_SCALE` n'a pas d'effet sur cette liste | code de `SpokenList` (composant partagé avec le montage automatique) |
| Sonie −19,8 LUFS | aucune normalisation dans la voie de rendu `MotionPreset` | ebur128 v3 |

### Corrections (preset uniquement, aucun composant partagé modifié)
- `src/motion/presets/recette-etapes.ts` : sortie **rapide** (0,15 s) entre scènes, fondu conservé sur la carte de fin ; titre et CTA en mise en page **mot-clé** (120 px et 90 px au lieu de 84 et 68). Ces deux changements s'appliquent aussi au preset sans options (aperçu `/motion` compris) ; la carte de fin sans CTA est inchangée.
- `tests/editor/motion-preset-pub.test.ts` : 2 tests (sorties et images creuses ≤ 4 par enchaînement ; mises en page), écrits avant la correction et vus en échec.
- Sonie : normalisation existante `normalizeLoudness` (2 passes) appliquée **après le rendu, dans le script de test** (−14 LUFS, crête −1,5 dBTP demandée). La voie de rendu `MotionPreset` elle-même ne normalise toujours pas.
- Contrôles : `npm test` 564/564, `npm run typecheck` et `npm run lint` sans erreur.

### Rendu v4 — mesures
`yaar-bissap-recette-v4.mp4` (+ `-v4-brut-…` avant normalisation) : rendu 40 s, 1080×1920, 30 i/s, 300 images ; **−14,2 LUFS**, LRA 0,6 LU, **crête vraie −1,0 dBFS** (atteint −1, **pas −1,5** : la normalisation dépasse la cible après encodage AAC), aucun silence. Calcul sur le plan : 10 images sous 50 % de visibilité au lieu de 13. Comparaison v3 | v4 sur images réelles (`comparaison-v3-v4.jpg`) : titre et CTA nettement plus grands, liste encore pleine à 5,7 s, image vide à 5,8 s dans les deux versions (début de la révélation du résultat, 3 images environ).

### QC v4 (notes provisoires de l'agent, à confirmer par un humain)
Message 7 · regard 6 · timing 7 · lisibilité mobile 6 (titre et CTA corrigés ; liste à gauche malgré l'alignement centré ; signature « YAAR BISSAP » à 38 px) · son 6 (niveau conforme mesuré, **non écouté**, licence non confirmée) → **6,4 / 10 : encore sous le seuil de 7, à corriger.**

### Ce qui reste, et pourquoi ce n'est pas corrigé ici
1. **Liste alignée à gauche, signature petite** : relèvent du composant partagé `Scenes.tsx` (montage automatique compris), propriété de l'agent `dotendi-remotion` : modification à décider.
2. **Image produit** : aucune image du produit n'existe (marque fictive) ; il faut une photo fournie par le client. Rien n'a été inventé.
3. **Licence de la musique** Mixkit : « à vérifier » dans l'inventaire ; je ne peux pas la confirmer.
4. **Normalisation dans la voie d'export** des presets (aujourd'hui seulement dans le script de test) et choix de la crête −1 ou −1,5 dBTP (arbitrage ouvert).
5. **Écoute et visionnage humains** sur téléphone.
