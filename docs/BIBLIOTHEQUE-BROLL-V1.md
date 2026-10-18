# Typographies, palettes et bibliothèque B-roll — v1 (18/10/2026)

## 1. Polices : audit (aucun fichier modifié)
- 123 fichiers dans `public/assets/fonts/dr-studio` (16 Mo) lus par le lecteur maison `src/library/font-parse.ts` :
  0 erreur, tous contiennent les 32 caractères français testés (é è ç œ Œ « » ’ € …).
- Familles : Anton (400), Archivo (100–900 + italiques, + Condensed / ExtraCondensed / SemiCondensed / Expanded,
  108 fichiers, 13 Mo), Caveat (400–700), Cinzel (400–900), Playfair Display (variable), Eagle Lake, Isometra,
  Shadows Into Light. Licence OFL jointe pour chaque famille.
- Références dans le code : toutes résolues (Anton, Archivo, Archivo Condensed, Playfair Display, Cinzel, et les
  polices Windows Segoe UI, Arial Black, Impact, Georgia, Verdana, Trebuchet MS présentes dans C:\Windows\Fonts).
  **Aucune référence défectueuse trouvée.**
- Risque relevé (non corrigé, hors éditeur automatique) : les compositions DR STUDIO (`DrStudioIntro`,
  `DrStudioFinal`, `CEOIntroduction`, `MyComp`) chargent Cinzel / Inter / Knewave par `@remotion/google-fonts`,
  donc par le réseau au rendu.
- Rôles recommandés : sous-titres → Archivo (Bold/Black) ou Archivo Condensed ; titres courts → Anton ;
  titres éditoriaux → Playfair Display ; premium → Cinzel ; chiffres → Archivo Black ; textes explicatifs →
  Archivo Regular/Medium. Écart possible : pas de police à chiffres tabulaires dédiée (Inter, OFL) — à télécharger
  seulement avec accord (connexion lente).

## 2. Palettes thématiques (`THEMATIC_PALETTES`, design-system.ts)
Identité (marine/jaune), Éditorial, Corporate, Luxe, Documentaire, Finance, Technologie, Narration.
Contrastes mesurés : texte ≥ 12,7:1, accent ≥ 5:1, secondaire décoratif ≥ 2:1 ; aucune teinte rose (testé).
Proposées dans le choix de palette des scènes.

## 3. Sources externes
- **Prompt Motion** : introuvable sous ce nom (recherche web du 18/10). Rien n'a été repris. → URL exacte demandée.
- **lifeprompt-team/remotion-scenes** : MIT d'après le README et package.json (fichier LICENSE non lu),
  201 scènes / 16 catégories, 17 commits. Dépendances : three.js + @react-three (3D WebGL, lourd sans GPU),
  `@remotion/google-fonts` (réseau), React 18 (nous : React 19). **Décision : ne pas l'importer.** Seules des
  idées de catégories (Data, Text, List, Transition) ont servi ; aucun code copié. Toute réutilisation future
  passera par la lecture du fichier LICENSE et une réécriture avec nos polices locales.

## 4. Bibliothèque B-roll v1
- `src/editor/broll-library.ts` (pur) : 7 catégories (5 disponibles, « Produit & 3D » et « UI & technologie »
  marquées « bientôt » avec la raison), 10 modèles, recherche sans accents, filtre, `suggestTemplates` (sens),
  `sceneFromTemplate` (contenu = mots prononcés), `sentenceAt` (passage sous la tête de lecture).
- `src/components/editor/BrollLibrary.tsx` dans l'onglet Scènes : phrase ciblée, modèles conseillés avec la
  règle appliquée, recherche, catégories, « Aperçu » (joué dans le lecteur, rien d'enregistré) et « Insérer »
  (scène ordinaire, rattachée aux mots, couverte par annuler / rétablir).
- Aucune nouvelle donnée de projet, aucun changement du moteur de rendu : un modèle produit une `GraphicScene`.

## 5. Tests
- Unitaires : `broll-library.test.ts` (10), palettes thématiques (4) ; suite complète 338/338, typecheck et lint propres.
- Navigateur (VIDEO 23) : passage ciblé « Vos entreprises doivent avoir plusieurs visages, » ; aperçu joué dans
  le lecteur (capture) ; insertion → 1 scène enregistrée + piste Scènes de la timeline ; Ctrl+Z → réglages serveur
  identiques à l'origine ; aucune erreur console sur onglet neuf.
- Défaut trouvé et corrigé : transcription sans ponctuation → une « phrase » de 48 s. `sentenceAt` borne
  désormais à 14 mots sur limites faibles (test dédié).

## 6. Limites
- Pas de rendu court par modèle : le rendu passe par le même composant `Scenes.tsx` que l'aperçu (inchangé) ;
  un rendu d'image fixe par modèle coûte une reconstruction du bundle (plusieurs minutes) → à faire en lot.
- Suggestion = règles sur le texte, pas une compréhension du sens. Le même découpage sans ponctuation touche
  encore les propositions automatiques (`proposeScenes`) : à corriger ensuite.
- Vignettes de catalogue = couleurs et typographie du modèle, pas une animation ; l'animation réelle se voit
  avec « Aperçu ».
- Les scènes suivent la police choisie pour le projet (VIDEO 23 : titres en Isometra).

## 7. Priorités suivantes
1. Appliquer le découpage borné aux propositions automatiques.
2. Mises en page manquantes : « fenêtre d'interface » (UI & technologie), « produit » (image locale).
3. Rendu d'une image fixe par modèle, en un seul lot, pour la validation visuelle.
4. Décision en attente : coupes manuelles (docs/CAPTIONS-MOBILE-ANALYSE.md § 8).
