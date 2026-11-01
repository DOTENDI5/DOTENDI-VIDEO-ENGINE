# Rapport v5 — test Yaar Bissap : finalisation et validation créative (31/10/2026)

**Décision : v5 n'est pas validé.** Score provisoire de l'agent 6,8 / 10 (seuil 7, grille `motion`), décision « à corriger ».
**Livraison bloquée** par le chemin d'export lui-même : droits musicaux non vérifiés, et visionnage humain requis dans tous
les cas. Aucune image produit n'a été inventée. Le test de transfert (partie D) est **préparé mais pas lancé**, car la mission
le conditionne à la validation de v5.

Fichiers : `workspace/creatif/test-e2e-yaar-bissap/v5/` (hors Git) : MP4 final, copie pour téléphone, fiche de visionnage,
`rapport-qc-v5.json`, rapport d'export `.controle.json`, planche, deux essais intermédiaires conservés. Comparaison :
`../comparaison-v4-v5.jpg`.

---

## A. Corrections

### A1. Audit de `Scenes.tsx` avant modification
| Utilisateur du composant | Chemin concerné par la liste synchronisée (`SpokenList`) / la mise en page hiérarchique |
|---|---|
| Montage automatique (`AutoEdit.tsx`) | Oui : listes énumérées à l'oral (`itemTimes` calculés dans `editor/scenes.ts`), six styles de scène dont **trois centrés** (`premiumSombre`, `typoDynamique`, `carteIllustree`) |
| Motion Library (`MotionPreset.tsx`, preset `recette-etapes`) | Oui : la liste passe toujours par `SpokenList` (le preset fournit `itemTimes`) |
| `StingProduit.tsx` | Composant importé ; aucun des deux nouveaux champs n'y est utilisé |

Conséquence établie : faire respecter `align: centre` directement par la liste aurait déplacé les listes de **tous les
montages automatiques** existants en style centré. J'ai donc choisi deux champs facultatifs, sur le modèle de `itemScale`
(absent = rendu inchangé) : `listAlign: "centre"` et `subtitleScale`.

Constat annexe (défaut latent antérieur, non corrigé) : `LIST_SCALE` (×1,5 en vertical) **n'a aucun effet au rendu**.
`SpokenList` l'ignore, et le preset passe toujours par elle. Le test existant vérifie la valeur dans le plan, pas l'image.

### A2. Corrections appliquées
| Fichier | Changement |
|---|---|
| `src/editor/types.ts` | champs facultatifs `listAlign`, `subtitleScale` |
| `src/editor/scenes.ts` | `listContentWidth` : largeur de la plus longue ligne (coupure équilibrée sur 2 lignes, réduction des éléments déjà lus) |
| `src/remotion/AutoEdit/Scenes.tsx` | liste centrée en bloc par simple décalage (les retours à la ligne ne changent pas), largeur **mesurée** dans Chrome (canvas, polices déjà chargées par `AssetFonts`) ; texte secondaire agrandi si `subtitleScale` |
| `src/motion/presets/recette-etapes.ts` | `listAlign` si `align: centre` ; signature sous le CTA ×1,6 (38 → ≈ 61 px) |
| `src/server/media.ts` | `normalizeWithCeiling` (ajout ; `normalizeLoudness` inchangé) |
| `src/server/motion-export.ts` | `runPresetExport` : vrai chemin d'export d'un preset (validation, rendu brut PCM, normalisation, vérification ffprobe, rapport `.controle.json`, blocage de livraison) ; `musicRightsProblem` |
| `src/app/api/motion/export/route.ts` | accepte `{ preset: MotionParams }` en plus de `{ compositionId }` (le bouton de la page `/motion` n'est pas encore branché) |
| tests | `motion-preset-pub.test.ts` (+3), `motion-export.test.ts` (+2) |

Centrage, trois essais sur les images exportées (centre du contenu mesuré au pixel ; cible = centre de la zone sûre,
504 px, où sont déjà le titre à 505 px et le CTA à 503 px) :
| Essai | Méthode | Centre de la liste (état final) |
|---|---|---|
| v4 | aucun | 379 px |
| essai 1 | largeur estimée (table de largeur pessimiste) | 413 px (−91) |
| essai 2 | largeur mesurée | 468 px (−36) : la réduction des éléments lus (×0,88) n'était pas comptée |
| **v5** | mesurée + réduction | **502 px (−2)** |
Limite : pendant l'apparition (éléments encore en pleine taille), le bloc est décalé d'environ 33 px vers la droite (mesuré à 3,33 s).

### A3. Audio dans le vrai chemin d'export
- Cause du −1,0 dBTP de v4 : l'encodage AAC fait remonter la crête vraie après `loudnorm`. Mesures : −1,0 dBTP sans limiteur,
  −1,43 avec 0,5 dB de marge.
- `normalizeWithCeiling` : deux passes `loudnorm` + limiteur suréchantillonné (192 kHz) en **un seul encodage depuis la
  source**. La crête est **mesurée** après l'encodage ; si elle dépasse, l'essai est refait depuis la source avec une marge
  plus grande (0,5 → 1 → 1,5 dB). Objectif non atteint = problème signalé dans le rapport.
- Cibles : réglages audio par défaut de DOTENDI (−14 LUFS, **−1,5 dBTP**).
- v5 mesuré : **−14,66 LUFS** (loudnorm) / **−14,4 LUFS** (ebur128), **crête −1,6 dBTP**, LRA 0,6, aucun silence,
  marge retenue 1 dB.
- Dégradations mesurées (v4 → v5) : facteur de crête 15,2 → 14,9 dB (−0,3 dB de compression), facteur de plat 0 (aucun
  écrêtage), 2 crêtes dans les deux versions. **Non écouté.**

### A4. Blocages de livraison (dans le code)
- `livraison.autorisee` vaut **toujours** `false` à la sortie de l'export : le contrôle humain est toujours exigé.
- Droits musicaux : seule une licence saisie à la main dans `asset-metadata.json` (nom, adresse, `verified: true`) lève le
  blocage. État réel de la musique utilisée : licence « documentée » d'après le nom du fichier, `verified: false` → bloquée.
  Journal : entrée `E_DROITS`.
- Image produit : aucune. La marque est fictive, aucune photo n'a été fournie, et rien n'a été présenté comme une image produit.

### A5. Régressions
- **Pixels** : le plan v4 (sans les nouveaux champs) re-rendu avec le code final est **identique image par image** au rendu
  v4 (PSNR infini sur 300 images). Preuve que le montage automatique et les scènes sans option ne changent pas.
- `npm test` **569/569**, `npm run typecheck` et `npm run lint` sans erreur.
- Rappel : les changements de la session précédente (sortie rapide, titre et CTA en mot-clé) modifient aussi le preset
  sans option (aperçu `/motion`), ce qui est voulu et documenté.
- Incident pendant le travail : un script d'édition a tronqué `src/server/media.ts`. Détecté par `typecheck`, le fichier a été
  restauré depuis Git et mon ajout réappliqué. Diff final vérifié : uniquement 32 lignes ajoutées.

---

## B. v5 : analyse des images exportées

| Contrôle | Méthode | Résultat |
|---|---|---|
| Format | ffprobe | 1080×1920, 30 i/s, 300 images, 10,00 s, H.264 High yuv420p, AAC LC 48 kHz stéréo, `moov` en tête (lecture progressive) ; `color_primaries` non renseigné (comme toutes les versions) |
| Comparaison v4 / v5 aux mêmes instants | 10 images (0,5 / 1,5 / 2,6 / 4,0 / 5,0 / 5,7 / 5,8 / 6,6 / 8,2 / 9,5 s) | Seules différences : liste centrée et signature agrandie ; titre, résultat et CTA identiques |
| Alignement | boîte englobante du contenu au pixel | titre 505, liste 502 (état final), résultat 505, CTA 503 px |
| Hiérarchie | tailles du code | titre 120 px > liste 96 px ; résultat jusqu'à 150 px en accent ; CTA 90 px > signature ≈ 61 px ; « POUR 1 LITRE » 30 px |
| Transitions et stabilité | PSNR entre images successives | 87 images en mouvement, **toutes dans les animations prévues** (révélation du titre, entrée de la liste, 3 éléments, enchaînements 5,73–6,17 s et 7,73–8,30 s, fondu final) ; 194 images fixes avec seulement le bruit de l'encodeur (≥ 45,2 dB), 18 identiques ; aucun mouvement parasite |
| Image creuse | images à 10 i/s | 5,8 s vide dans v4 et v5 : 3 à 4 images de début de révélation, voulues, non maintenues |

Mesure écartée : une première analyse (`signalstats` sur la différence entre images) donnait des moyennes supérieures aux
maximums. Je l'ai jugée incohérente et remplacée par le PSNR ; elle ne figure dans aucune conclusion.

QC v5 (provisoire, agent) : message 7 · regard 7 · timing 7 · lisibilité mobile 7 · son 6 → **6,8 / 10 → à corriger**.
Contrôles en échec : droits musicaux, image produit, revue humaine.

Préparation au téléphone : `YAAR-BISSAP-v5-A-VISIONNER-SUR-TELEPHONE-NON-LIVRABLE.mp4` (copie identique) +
`FICHE-VISIONNAGE-TELEPHONE.md` (9 questions repérées dans le temps).

Limites : aucune lecture sur un vrai téléphone ni dans l'interface d'un réseau social ; son non écouté ; lisibilité déduite
des tailles et des images, pas d'un test utilisateur ; décalage de 33 px pendant l'apparition de la liste ; pas d'accents
sonores ; seuil 7 encore provisoire.

---

## C. Diagnostic des cerveaux

**Fait principal : aucun agent créatif n'existe.** Les quatre cerveaux (`cr-stratege`, `cr-scenariste`,
`cr-directeur-motion`, `cr-controle-creatif`) ont été **simulés par une seule session**, avec les règles, schémas, grilles et
bibliothèque du socle phase 1. Le journal en compte 24 entrées. Les diagnostics ci-dessous évaluent donc une méthode et des
outils, pas des agents indépendants.

| Cerveau | Connaissances mobilisées | Décisions | Correctes | Erreurs | Interventions humaines | Preuves de compétence |
|---|---|---|---|---|---|---|
| Stratège | schéma Brief, interdiction des prix, listes faits / hypothèses / manquants | brief Yaar Bissap, manquants (recette officielle, logo) | brief valide ; manquants réels (l'image produit manque toujours) | aucune relevée | aucune sur le brief | `validateBrief` 0 problème |
| Scénariste | schéma Script, débit provisoire, mots par ligne | texte à l'écran seul, CTA « Partage ta version en commentaire » | structure claire, CTA présent dès le script | aucune ; c'est le **preset** qui perdait le CTA (corrigé) | aucune | `validateScript` 0 problème |
| Directeur motion | preset `recette-etapes`, primitives de `ScenesLayer`, fiches motion | options publicité, mot-clé pour titre et CTA, sortie rapide, centrage, signature | 5 corrections confirmées sur les images | centrage raté deux fois (largeur pessimiste, puis réduction oubliée) ; `LIST_SCALE` cru efficace alors qu'il ne l'est pas ; un fichier tronqué par un script d'édition (restauré) | « Étendre le preset », « Corriger les défauts », cette mission (−1,5 dBTP, blocage des droits, pas de régression) | centre mesuré à 2 px ; régression nulle prouvée au pixel |
| Contrôle qualité | grille `motion`, ffprobe, EBU R128, planches, PSNR | notes v1→v5, refus de v1 à v5, blocages | a refusé chaque version sous le seuil ; a trouvé le −1,0 dBTP, le centrage imparfait et le défaut latent de `LIST_SCALE` | v3 : « images vides » surestimées (artefact d'une planche à 3 i/s) ; v4 : une bande d'images mal lue, contredite ensuite par le PSNR ; v4 : normalisation du script non appliquée (repérée sur la mesure) ; une mesure incohérente (écartée) | aucune note humaine à ce jour | mesures concordantes entre deux outils ; chaque erreur rattrapée par une mesure, aucune passée dans une conclusion finale |
| Son (compétence portée par le QC) | `dotendi-ffmpeg-audio`, inventaire des licences | musique, départ à 1,7 s, normalisation avec plafond mesuré, blocage des droits | silence initial supprimé ; cible atteinte et mesurée | cible de crête manquée en v4 (−1,0 au lieu de −1,5) | choix de −1,5 dBTP par l'utilisateur | −14,4 / −1,6 dBTP mesurés |

### Décision sur le niveau opérationnel
| Cerveau | Niveau |
|---|---|
| Stratège, Scénariste | **Assisté** : sorties valides sur un seul brief ; capacité à s'adapter non prouvée (partie D non lancée) |
| Directeur motion | **Assisté, périmètre étroit** : un seul preset exécutable (recette) ; corrige bien quand on mesure, mais s'est trompé deux fois avant la mesure |
| Contrôle qualité | **Fiable pour le technique** (format, sonie, crête, stabilité, alignement mesuré) ; **non autonome pour le jugement créatif** (une erreur d'échantillonnage, aucune validation humaine pour étalonner les notes) |
| Ensemble | **Pas opérationnel en autonomie.** Utilisable sous supervision humaine, livraison toujours bloquée par le code sans contrôle humain |

---

## D. Test de transfert (préparé, NON lancé)

Condition de la mission : « après validation de v5 ». v5 n'est validé ni par la grille (6,8) ni par un humain. Le test est
prêt à lancer dès cette validation.

- **Brief proposé (fictif, autre secteur)** : « Kalan Mobile », transfert d'argent par téléphone à Bobo-Dioulasso. Objectif :
  rassurer les commerçants sur la sécurité d'un retrait. Format motion vertical de 10 à 15 s. Aucun prix, aucun taux.
- **Ce qui prouverait l'adaptation** :
  - le stratège formule une tension propre au secteur (la confiance), pas « on oublie les quantités » ;
  - le directeur motion déclare qu'**aucun preset exécutable ne convient** (le seul est une recette), au lieu de forcer une
    liste « ingrédients » sur des étapes de retrait, puis propose une structure tirée de la bibliothèque
    (`structure-obstacle-revelation`), marquée « non exécutable aujourd'hui » ;
  - le QC applique la même grille et les mêmes mesures sans reprendre les notes de Yaar Bissap.
- **Signaux d'échec (recopie)** : mêmes textes ou même structure titre → liste → résultat → CTA sans justification ; palette
  bordeaux ; musique « happy home » reprise par défaut ; preset recette utilisé hors de son sujet.

---

## Ce qu'il te reste à faire
1. Visionner et écouter v5 sur téléphone avec la fiche, puis donner ta décision.
2. Faire vérifier la licence de la musique (ou fournir une musique sous licence) et la saisir dans `asset-metadata.json`.
3. Si la décision est positive, lancer la partie D.
4. Décider du sort de `LIST_SCALE` (sans effet aujourd'hui) et de l'intitulé à 30 px.
5. Rien n'est commité.
