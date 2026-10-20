# Motion Library V1 — rapport de validation du 18/10/2026

État Git : branche `perf/video-rendu-media`, dernier commit e934923 ; Motion Library **non commitée** (attente d'accord).
Fichiers modifiés : `src/components/editor/Home.tsx` (lien), `src/remotion/Root.tsx` (composition),
`src/editor/types.ts` + `src/editor/scenes.ts` + `src/remotion/AutoEdit/Scenes.tsx` (agrandissement facultatif des
listes, voir § 2). Nouveaux : `src/motion/`, `src/remotion/MotionPreset/`, `src/components/motion/`, `src/app/motion/`,
`docs/motion-library/`, `scripts/archive-motion-prompts.mjs`, `tests/editor/motion-library.test.ts`.

## 1. Confirmé (vérifié par une preuve)
- Suite de tests : **403 tests exécutés, 403 réussis** = 385 existants (nombre au commit e934923) + 16 dans
  `motion-library.test.ts` + 2 ajoutés à `scene-title-fit.test.ts` (7 → 9). `npm run typecheck` : 0 erreur ;
  `npm run lint` : aucun problème.
- Page `/motion` : 10 références affichées avec leur niveau réel, paramètres valides, aperçu Player, aucune erreur
  console, pas de débordement horizontal. Lien depuis l'accueil de l'éditeur présent.
- Bundle Remotion : les 12 compositions se résolvent, dont `AutoEdit` (montage) et `MotionPreset` (getCompositions).
- Preset pilote rendu (script de test, même bundle que le worker) : MP4 1080×1920, 30 i/s, 240 images, 8,000 s ;
  images extraites du MP4 inspectées (4,4 s : 5 éléments lisibles ; 7,5 s : signature).
- Défauts du pilote corrigés et vérifiés à l'image (`workspace/qa/motion-library-2026-10-18/apres-*-image-132.png`) :
  liste verticale agrandie ×1,5 (carré ×1,3) dans les marges ; en 16:9, cartes sur trois colonnes avec l'intitulé
  au-dessus (avant : colonne à gauche, moitié droite vide). Dernier élément lisible ≥ 1 s avant le fondu.
- Archivage exact : script testé sur une COPIE des sources (accents, ```, fins de ligne Windows, espaces finaux,
  marque BOM) : texte archivé identique octet pour octet ; second archivage refusé.

## 2. Testé (tests automatiques, pas d'observation réelle complète)
- Validation des paramètres : refus de version, preset, format, cadence, durée, rythme, texte inconnu ou trop long,
  liste hors bornes, couleur mal formée, contraste < 4,5:1, police non locale ; texte « ${...} » gardé tel quel.
- Compatibilité : `defaultSettings`/`sanitizeSettings` inchangés (aucun champ motion dans les projets) ; profils,
  coupes manuelles et export couverts par leurs tests existants, tous réussis.
- `itemScale` (nouveau champ facultatif) : absent = taille historique exacte (60 / 46 × k) — test de non-régression.

## 3. Non testé
- **Export par le flux normal de l'application : IMPOSSIBLE aujourd'hui.** `/motion` ne fait qu'un aperçu ; il n'est
  lié à aucun projet ; le worker de rendu ne rend que `AutoEdit`. Le MP4 du pilote vient d'un script isolé.
- Scènes existantes des projets clients avec le nouveau code de liste : non re-rendues (le champ facultatif est absent,
  la taille est prouvée identique par test, pas par rendu).
- Format carré : une seule image vérifiée ; cadence 24/25 i/s : non rendues ; polices autres qu'Archivo : non rendues.
- Lecture fluide de l'aperçu sur la machine de référence : non mesurée.

## 4. Expérimental
- Référence 2 (survol 3D de landing page) : nécessite une caméra 3D / WebGL absente du moteur.

## 5. Restant à faire
1. **Prompts originaux** : non archivés (introuvables dans le dépôt et les sessions lisibles). À transmettre dans un
   fichier texte UTF-8, chaque prompt précédé d'une ligne `=== REF 01 ===` … `=== REF 10 ===`, puis :
   `node scripts/archive-motion-prompts.mjs <fichier>` (contrôle) puis `… --ecrire` ; passer ensuite
   `source.status` à `"archivee"` dans `src/motion/references.ts`.
2. Export depuis `/motion` par le flux normal (nécessite que le worker accepte une seconde composition : changement
   de la pipeline de rendu → accord requis).
3. Esthétique résiduelle (moteur général, non modifié) : dans la grille « modulaire », taille des éléments différente
   selon leur longueur (≤ 14 caractères plus gros).
4. Autonomie sans Claude : **non démontrée**. Seules les fondations existent (paramètres déclaratifs, validation,
   plan déterministe) ; voir README.

## 6. Mise à jour (18/10, soir) — prompts originaux archivés
- Source fournie : `C:\Users\PC\Documents\PROMPT MOTION.docx` (28 617 octets). Il contient **22 prompts**, pas 10, et
  ne correspond pas aux dix références de la mission (pas de recette, pas de Taxtello). Décision de l'utilisateur :
  les **dix premiers prompts du document** deviennent les références.
- Archivage : `docs/motion-library/sources/document-prompt-motion/` — les 22 prompts (un fichier chacun, texte brut
  extrait de `word/document.xml` : paragraphes, tabulations et sauts de ligne conservés, mise en forme non conservée),
  `manifeste.json` (lignes, tailles, SHA-256) et une copie du .docx. Vérifié : les 22 fichiers recollés sont
  identiques au texte extrait. Les fiches 01–10 de la mission sont conservées, marquées « remplacée ».
- Constats sur les textes : les prompts 1, 4 et 7 ont un corps identique (seul le titre du document change) ; le titre
  du prompt 10 parle de « présentation de voiture » mais le texte décrit un showreel @fal avec une API externe payante.
- Prise en charge : aucune des dix références n'est exécutable telle quelle (3D/WebGL, morphing, captures d'interface,
  audio généré, API externe) ; 2 et 9 expérimentales (WebGL). Le preset « Recette en étapes » devient un preset
  maison DR STUDIO, sans référence.
- Tests : 406/406 (385 existants + 19 Motion Library + 2 de non-régression). Les empreintes des fiches sont recalculées
  depuis les fichiers par les tests (une empreinte saisie à la main, inventée, a été détectée et remplacée).
- Non confirmé : erreurs « Maximum update depth exceeded » vues dans l'onglet de l'utilisateur ; non reproduites sur
  un onglet neuf ouvert sur `/motion` ni sur `/` (origine probable : rechargements du code pendant les modifications).
