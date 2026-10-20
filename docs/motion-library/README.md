# DR STUDIO Motion Library — V1 (18/10/2026)

Bibliothèque interne de références motion design et de presets d'animation **déclaratifs**. Une référence est
une base créative consultable ; un preset est ce que le logiciel sait réellement produire.

## Arborescence
```
docs/motion-library/
  README.md                 ← ce document
  sources/ref-01.md … ref-10.md
                            ← sources des 10 références (prompt original à coller tel quel ; aujourd'hui : MANQUANT)
src/motion/
  schema.ts                 ← schéma versionné (MotionParams v1), limites, primitives, validation stricte
  references.ts             ← 10 fiches structurées (ID stables), niveau de prise en charge
  presets/recette-etapes.ts ← preset pilote (référence 4) : découpage temporel pur + plan
  library.ts                ← point d'entrée : registre des presets, validation, plan, polices
src/remotion/MotionPreset/MotionPreset.tsx
                            ← composition « MotionPreset » : dessine le plan avec le ScenesLayer EXISTANT
src/components/motion/MotionLibraryApp.tsx, src/app/motion/page.tsx
                            ← page /motion : références, paramètres, aperçu (lien depuis l'accueil de l'éditeur)
tests/editor/motion-library.test.ts
```
Choix : TypeScript (comme `presets.ts`, `broll-library.ts`), une seule copie des données (les fiches pointent vers
leur fichier source ; le texte source n'est jamais dupliqué dans le code).

## Frontière bibliothèque → personnalisation → rendu
1. **Bibliothèque** : `MOTION_REFERENCES` (fiches) et `MOTION_PRESETS` (définitions : textes, liste, bornes).
2. **Personnalisation** : `MotionParams` (données seulement) → `validateForPreset` (refuse version, format, cadence,
   durée, textes inconnus, longueurs, couleurs, contraste < 4,5:1, polices non locales). Rien n'est exécuté.
3. **Plan** : `planFromParams` → `MotionPlan` déterministe (scènes existantes placées dans le temps).
4. **Rendu** : composition `MotionPreset` (même `ScenesLayer` que les scènes du montage automatique). Le worker de
   rendu de production (`AutoEdit` seulement) n'est pas modifié ; le rendu de test passe par un script séparé.

## État des dix références
| Réf. | Nom | Source | Fiche | Prise en charge |
|---|---|---|---|---|
| 1 | Publicité rapide d'un assistant IA | manquante | oui | référence seule (zoom image, morphing de texte absents) |
| 2 | Survol 3D d'une landing page | manquante | oui | **expérimental** (caméra 3D / WebGL absente) |
| 3 | Showreel créatif 15 s | manquante | oui | référence seule (morphing, 3D absents) |
| 4 | Recette explicative | manquante | oui | **exécutable** : preset `recette-etapes` |
| 5 | Publicité produit 20 s | manquante | oui | référence seule (recherche, captures, musique synchronisée) |
| 6 | Film produit premium (type Taxtello) | manquante | oui | référence seule ; aucune donnée Taxtello par défaut |
| 7 | Film produit 40 s, objet conducteur | manquante | oui | référence seule (transformation d'objet absente) |
| 8 | Showreel mathématique 20 s | manquante | oui | référence seule (tracé SVG, 3D, boucle absents) |
| 9 | Showreel créatif court | manquante | oui | référence seule |
| 10 | Film graphique en boucle | manquante | oui | référence seule (graphe, morphing, boucle absents) |

**Les prompts originaux ne sont pas archivés** : ils n'ont été trouvés ni dans le dépôt ni dans les sessions
lisibles. Les fiches reposent sur le résumé de la mission (cité mot pour mot dans `sources/`). Pour archiver sans
reformulation : `node scripts/archive-motion-prompts.mjs <fichier>` (format et procédure : VALIDATION-2026-10-18.md).

## Exemple de preset (paramètres v1)
```json
{ "version": 1, "presetId": "recette-etapes", "format": "vertical", "fps": 30, "durationSec": 8,
  "texts": { "titre": "Pancakes moelleux", "liste": "Ingrédients", "resultat": "8 pancakes" },
  "items": ["250 g de farine", "2 œufs", "30 cl de lait", "1 sachet de levure", "1 pincée de sel"],
  "palette": { "background": "#0A1F44", "text": "#FFFFFF", "accent": "#FFD23F", "secondary": "#9AA3B2" },
  "titleFont": "Archivo", "bodyFont": "Archivo", "tempo": 1, "brand": "DR STUDIO" }
```
La palette DR STUDIO n'est qu'une valeur par défaut ; toute palette lisible d'un client est acceptée.

## Preset pilote — résultats (18/10)
- Rendu de test (script hors logiciel, même bundle que le worker) : `workspace/qa/motion-library-2026-10-18/`
  — `recette-etapes-vertical-8s.mp4` (H.264, 1080×1920, 30 i/s, 240 images, 8,000 s, 298 Ko, 32 s de rendu),
  images fixes verticales (020, 070, 110, 150, 190, 228) et horizontales (020, 110, 190), extraits du MP4 (4,4 s, 7,5 s).
- Défaut trouvé sur le rendu et corrigé : le dernier élément n'était lisible que 0,6 s avant le fondu → au moins
  1 s (`READ_HOLD_SEC`), vérifié sur le MP4. Avertissement si deux apparitions sont à moins de 0,25 s.
- Corrigé ensuite (voir VALIDATION-2026-10-18.md) : liste agrandie en vertical / carré, cartes sur trois colonnes en
  16:9. Limite restante : pas de son (aucun asset sous licence vérifiée) ; export seulement par script de test.

## Vers une personnalisation sans Claude (non développé en V1)
Ce qui existe déjà et le rend possible : paramètres déclaratifs typés, bornes et validation, primitives connues
(`MOTION_PRIMITIVES`), découpage temporel pur, aperçu et rendu déterministes (mêmes entrées → mêmes images).
Étapes futures, dans cet ordre : (1) décrire chaque preset par des **règles de composition** déclaratives
(séquence de primitives + règles de durée) plutôt qu'une fonction par preset ; (2) un **catalogue de primitives**
documenté avec leurs paramètres ; (3) un éditeur de séquence qui ne propose que ces primitives ; (4) contrôle
qualité automatique (lisibilité, durée de lecture, contraste) avant rendu. Pas d'agent local, pas de génération
libre de code, pas de second moteur vidéo.

## Mise à jour du 18/10 (soir)
Les dix références sont désormais les dix premiers prompts du document « PROMPT MOTION.docx », archivés mot pour
mot dans `sources/document-prompt-motion/` (22 prompts au total, manifeste et empreintes). Le tableau « État des dix
références » ci-dessus décrit l'ancienne version (résumés de mission) ; l'état à jour est dans `src/motion/references.ts`
et dans VALIDATION-2026-10-18.md § 6. Le preset « Recette en étapes » est un preset maison DR STUDIO.
