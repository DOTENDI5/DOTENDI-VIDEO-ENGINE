# Contrôle qualité de la bibliothèque B-roll v1 — 18/10/2026

## 1. État vérifié
Branche `perf/video-rendu-media`, HEAD 8f889a0 (contient e4d82a1), arbre propre au départ, `npm test` 362/362.

## 2. Méthode
- Images prises dans le **lecteur de l'éditeur** (même composant `ScenesLayer` que le rendu Remotion, dans Chrome) :
  aucune reconstruction du bundle de rendu (un `renderStill` aurait d'abord reconstruit le bundle, plusieurs minutes).
- Mode **Aperçu** uniquement : rien n'est enregistré dans les projets. Une image par modèle, ~0,9 s après le début
  de la scène (entrée ≤ 0,5 s + décalages). Résolution de capture : 227×403 px (lecteur 9:16 dans le panneau).
- Passages réels : VIDEO 23 (`20261018-0106-61adab`) et VIDEO 11 (`20261014-0128-096f68`). **Aucune des 6
  transcriptions disponibles ne contient de chiffre, de date, de présentation ou de lieu nommé** : les modèles qui en
  dépendent n'ont pas pu être vus avec un contenu adapté (pas de transcription inventée).
- Captures : `workspace/qa/broll-v1-2026-10-18/avant-corrections/` et `.../apres-corrections/` (dossier ignoré par Git).

## 3. Résultats
| # | Modèle (catégorie) | Résultat | Image | Défauts constatés | Gravité | Correction |
|---|---|---|---|---|---|---|
| 1 | Chiffre clé (Data) | Défaut corrigé ; mise en page d'un vrai chiffre **non vérifiée** | avant/01-chiffre-cle.png | Sans chiffre, affiche « Vos entreprises doivent » ; mot qui **déborde** à droite ; dégradé rose du projet au lieu de la palette Finance ; sous-titre = titre | Bloquant | Modèle refusé sans chiffre ; fond uni (palette respectée). Débordement des mots longs : voir § 4 |
| 2 | Chiffre premium (Data) | Idem | avant/02-chiffre-premium.png | Mêmes défauts (débord des deux côtés, dégradé au lieu de Luxe) | Bloquant | Idem |
| 3 | Mot-clé percutant (Kinetic) | **Validé** sur passage court | apres/03-mot-impact-passage-court.png | Avant : « CES DERNIERS ÉTUDIANTS NE DÉCIDENT » — troncature qui **inverse le sens** (« ne décident pas ») ; dégradé. Hypothèse non confirmée : filet jaune peu visible | Important | Jamais de troncature : > 5 mots → refusé avec la raison |
| 4 | Phrase éditoriale (Kinetic) | **Validé** | apres/04-phrase-editoriale.png | Avant : « …représentants de votre » (mot final manquant) | Important | Idem (≤ 10 mots, sinon refus) |
| 5 | Étapes numérotées (Processus) | Défaut corrigé ; liste réelle **non vérifiée** | avant/05-etapes.png | Liste numérotée d'**une seule** étape | Important | Refusé sous 2 étapes ou si une étape dépasse 5 mots |
| 6 | Chronologie (Processus) | Défaut corrigé ; avec dates **non vérifié** | avant/06-chronologie.png | Scène plein écran **vide** (un point) qui cache le visage | Bloquant | Refusé sous 2 dates |
| 7 | Lieu et contexte (Cartes) | Défaut corrigé ; avec un lieu **non vérifié** | avant/07-lieu.png | Affiche « Mais le problème commence » comme un lieu | Important | Refusé sans lieu nommé |
| 8 | Bandeau nom (Cartes) | Mise en page **validée** (bandeau lisible, visage visible) ; contenu corrigé | avant/08-bandeau-nom.png | « Pas les propriétés » affiché comme un nom | Important | Refusé sans « je m'appelle… » |
| 9 | Titre de chapitre (Transitions) | **Validé** | apres/09-titre-chapitre.png | Avant : troncature + dégradé rose au lieu de Narration | Important | Fond uni + refus au-delà de 6 mots |
| 10 | Question (Transitions) | **Validé** | apres/10-question.png | Avant : « …sont déjà » (« pensées ? » perdu). Restant : texte petit pour « la question en grand » | Important / esthétique | Question entière, espace avant « ? » ; taille : § 4 |

Autres défauts confirmés et corrigés (découpage des passages, VIDEO 23) : « DR Studio » coupé en deux → les sigles
ne coupent plus ; passages d'un mot (« Attention, », « Ainsi, ») → rattachés au passage suivant (minimum 3 mots).
Les modèles qui ne conviennent pas sont désactivés dans la bibliothèque avec la raison, et ne sont plus conseillés.

Non testé : formats 16:9 et 1:1 (aucun cas utile sans contenu adapté ; la zone de composition est commune).

## 4. Défauts confirmés NON corrigés (accord requis)
- **Débordement des mots longs** : `titleSize` (`src/remotion/AutoEdit/Scenes.tsx`) dimensionne le titre au nombre de
  caractères, sans tenir compte du mot le plus long ni de la police (Isometra, large, choisie pour VIDEO 23).
  **Corrigé le 18/10 après accord** : `fitTitleSize` (src/editor/scenes.ts) borne la taille pour que le mot le plus
  long tienne dans la largeur disponible, d'après la largeur moyenne des caractères MESURÉE dans Chrome pour les
  17 polices proposées (Isometra : 0,80 em en minuscules, 1,02 em en capitales ; police inconnue → la plus large).
  Les nombres ne se coupent plus (espaces insécables). Vérifié : apres-corrections/03-mot-impact-taille-ajustee.png
  (« SAVOIR-FAIRE » sur une ligne, dans les marges). Effet : les titres à mots longs sont plus petits (prudent).
- **Dégradé rose « ocean-rose » réglé sur VIDEO 23** : réglage du projet (origine non établie), appliqué aux titres,
  chiffres et mots-clés des scènes non issues de la bibliothèque. Non modifié.

## 5. Fichiers modifiés (non commités)
`src/editor/broll-library.ts`, `src/components/editor/BrollLibrary.tsx`, `tests/editor/broll-library.test.ts`.
Tests réellement exécutés : `npm test` 368/368 (dont 6 nouveaux tests de non-régression des défauts) ;
`npm run typecheck` 0 erreur ; `npm run lint` sans problème.

## 6. Prompt Motion (https://prompt-motion.com/) — analyse
- Galerie de vidéos faites avec Claude Opus 5.5, organisée par @p4nthera_ ; catégories : Product UI (102), Charts (33),
  Diagrams (31), Kinetic type (98), Shapes (44), etc. **Droits** : « Videos and prompts belong to their creators » ;
  aucune licence. → Rien n'est repris (ni prompt, ni code, ni création) ; seuls des principes sont retenus.
- Prompts consultés (2) : très courts (« showreel de 15 s, rythmé ») ; ils n'expliquent pas la construction.
  L'outil de rendu n'est pas indiqué. Les vidéos n'ont été vues que par **images échantillonnées** de leurs aperçus.

| Référence (catégorie) | Observé | Principe retenu | Usage pro | Faisabilité Remotion / i5 |
|---|---|---|---|---|
| @steventey (Charts) | URL tapée puis gros compteur sur arc de particules | Le chiffre se construit sous les yeux (compteur), un seul point focal | Lancement, résultats | Facile en SVG/CSS ; particules à éviter (coût) |
| @ismailfahmi (Charts) | Forme en particules + compteur en coin + phrase en bas | Chiffre + contexte géographique + phrase | Institutionnel | Compteur oui ; nuage de particules non |
| @LinearUncle (Charts/Diagrams) | Mot-titre accentué, question dessous, fond sombre | Hiérarchie titre / question, sobriété | Éducatif | Déjà proche de nos scènes |
| @ChatGptAstra (Diagrams) | Trajectoire avec positions successives, annotations manuscrites, axe gradué | Annoter un schéma au fil du discours | Explication, formation | Faisable (SVG + tracé progressif) |
| @ultimaxbt (Shapes) | Axes tracés puis point qui dessine la courbe | Courbe qui se dessine | Croissance, avant/après | Faisable (stroke-dashoffset) |
| @twoclipping (Product UI) | Pastille qui s'ouvre en carte (lecteur audio) | Morphing d'un élément d'interface | Annonce produit, notification | Faisable en CSS |
| @0xnfrith (Diagrams) | Cartes d'interface « néo-brutalistes », minuterie | Interface schématique lisible | Tutoriel, app | Faisable |
| @tequilafunks (Shapes) | Bandes horizontales bleu/orange qui balaient l'écran | Transition par bandes | Changement de partie | Faisable, très léger |
| @jasonzhou1993 / « MOVE » (Kinetic) | Mot seul massif, répétitions en contour | Écho typographique | Mot-clé fort | Faisable ; à doser |

## 7. Cinq scènes originales proposées (non développées)
1. **Énumération synchronisée** (Explications & processus). Les éléments d'une énumération orale (« montrez votre
   équipe, vos produits, vos locaux… ») apparaissent un à un **au moment où ils sont prononcés** (horodatage du mot),
   la liste reste visible jusqu'au dernier. Comble le cas réel de VIDEO 23 que le découpage actuel fragmente.
   Intégration : mise en page `etapes` avec un instant d'apparition par élément (champ optionnel à ajouter →
   décision de données). Coût : faible (texte + opacité). Formats : 9:16, 16:9, 1:1.
2. **Compteur animé** (Data & chiffres). Le chiffre monte de 0 à la valeur et **s'arrête quand le mot est prononcé** ;
   unité (%, €, clients) et barre de progression. Pour résultats, prix, statistiques. Intégration : variante de
   `chiffre` (valeur numérique extraite). Coût : faible. Formats : tous.
3. **Courbe annotée** (Diagrams). Axes, courbe tracée progressivement, une annotation (flèche + mot) au point clé.
   Pour croissance, évolution, avant/après chiffré. Valeurs saisies par l'utilisateur (la transcription ne donne pas
   une série). Intégration : nouvelle mise en page `courbe` (données : 2–6 points + annotation). Coût : faible (SVG).
   Formats : meilleur en 16:9 et 1:1 ; 9:16 avec courbe plus haute que large.
4. **Carte d'interface** (UI & technologie — catégorie vide aujourd'hui). Une pastille s'ouvre en carte de
   notification / message / statistique d'app (« Nouveau rendez-vous », « +3 clients »). Pour démonstration de
   produit, appel à l'action. Intégration : nouvelle mise en page `interface` ; texte saisi ou phrase courte. Coût :
   faible (CSS). Formats : tous.
5. **Avant / Après** (Transitions éditoriales). Écran partagé en deux colonnes, révélées par un balayage ; déclenché
   par un contraste (« au contraire », « pas seulement… mais »). Pour comparaison, transformation, objection.
   Intégration : nouvelle mise en page `comparaison` (deux textes courts). Coût : faible. Formats : 16:9 côte à côte,
   9:16 empilé.
Aucune ne demande de dépendance ni de second moteur ; les 3, 4 et 5 demandent un nouveau type de mise en page
(données de scène) et la 1 un champ optionnel : à valider avant développement.

## 8. Suite (18/10) — Énumération synchronisée livrée
- Modèle « Énumération synchronisée » (Explications & processus) : propositions courtes (≤ 5 mots) qui se suivent et
  commencent par le même mot ou par un déterminant → liste ; verbe commun en sous-titre (« Montrez… ») ; chaque
  élément apparaît au premier mot qui le distingue (champ optionnel `itemWordIds` des scènes → `itemTimes` du plan,
  suit les coupes ; mot coupé → apparition échelonnée + avertissement). Conseillé en premier dans la bibliothèque.
- Vérifié sur VIDEO 23 : `workspace/qa/enumeration-2026-10-18/01-a-27s-deux-elements.png` (2 éléments à 27,0 s) et
  `02-a-30s-cinq-elements.png` (5 éléments à 30,5 s), taille unique pour la liste, dans les marges.
- Au passage : les éléments de liste n'étaient pas réduits mais coupés par « … » (`textOverflow: ellipsis`) → taille
  ajustée sur une ligne (`fitTitleSize(…, singleLine)`).
- Constat : réglages de VIDEO 23 modifiés à 08:46 UTC par l'application d'un profil intégré (silences « personnalisé »,
  minimum 0,9 s → 0 coupe). Aucun script de cette session ne l'a fait ; non annulé.
- Esthétique restante : la liste occupe le haut de l'écran 9:16 (bas vide) — à revoir avec la grille.
