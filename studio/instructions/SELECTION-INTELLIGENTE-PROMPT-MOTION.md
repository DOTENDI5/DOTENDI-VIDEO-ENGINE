# Instruction — Sélection intelligente des prompts Prompt Motion à partir de la transcription

**Instruction persistante (pas un skill).** Claude l'exécute à l'étape 4 de `studio/PROCEDURE-STANDARD.md`, dès que la
transcription du rush est disponible **et relue**, avant toute création d'insert. Elle complète le catalogue
(`studio/prompts-motion/CATALOGUE.md`) et le skill `dr-motion-inserts`, qui réalise ensuite les inserts retenus.

**But** : décider *où* une animation aide réellement le spectateur à comprendre ou à retenir, puis *quel* prompt
source en donne la meilleure direction — en se fondant sur le **texte réel** des prompts, jamais sur leur titre ni
leur numéro. La facecam et les sous-titres restent le choix par défaut ; un insert doit se justifier.

---

## 0. Entrées, outils et règles absolues

| Entrée | Où |
|---|---|
| Transcription relue (mots horodatés) | projet DOTENDI `workspace/projects/<id>/transcript.json` |
| Profil client (un seul) | `studio/clients/<slug>/profil.json` — surtout `objectif`, `identite`, `motion.*`, `interdits` |
| Brief | `<P>/brief.md` (`<P>` = `workspace/productions/<production>/`) |
| Textes des prompts (source de vérité) | `docs/motion-library/sources/document-prompt-motion/prompt-NN.txt` (archive, **ne jamais modifier**) |
| Statuts techniques | `studio/prompts-motion/CATALOGUE.md` |

Commandes (lecture seule, testées le 23/10/2026) :
```bash
node --no-warnings scripts/studio-segments.ts <id-projet>
node --no-warnings scripts/studio-prompts-familles.ts
```
La première découpe la transcription en segments horodatés avec les identifiants de mots (nécessaires pour caler une
scène) ; ses coupes « majuscule » sont devinées (Whisper rend souvent un bloc sans ponctuation) et doivent être
relues. La seconde vérifie l'archive (empreintes), regroupe les prompts identiques et les variantes d'un même gabarit,
et affiche les lignes propres à chaque prompt — **seule preuve admise d'une différence entre deux prompts**.

**Règles absolues**
1. Le titre d'un prompt (« restaurant », « logo 3D », « localisation »…) n'est **pas** une preuve de son contenu.
   Une capacité n'est attribuée à un prompt que si une phrase de son texte la décrit ; la citer.
2. Corps identiques (aujourd'hui pm-01 = pm-04 = pm-07 = pm-16 = pm-17 = pm-22) = **une seule** référence : on
   cite le groupe entier (« pm-01/04/07/16/17/22 »), jamais l'un d'eux comme s'il était meilleur.
3. Variantes d'un gabarit (même famille, lignes propres différentes) : on ne choisit une variante que pour ce qui
   figure dans ses lignes propres (durée, sujet, fin) ; sinon on cite la famille.
4. Rien d'inventé : chiffre, fonctionnalité, fait, promesse, nom absent de la transcription, du brief ou du profil.
   Mot douteux de la transcription → hypothèse à valider, pas texte d'insert.
5. « **aucun prompt adapté** » est une réponse normale. Ne jamais forcer une correspondance.
6. Statuts du catalogue non interchangeables : *documenté*, *prototype*, *intégré au logiciel*, *validé en export*.
   « Documenté » ne veut jamais dire « prêt à produire ».
7. Sélectionné ≠ adapté ≠ généré ≠ validé (§ 6). Ne jamais écrire qu'une animation existe tant qu'elle n'a pas été
   rendue **et** contrôlée.

---

## 1. Les 6 familles réelles (établies sur le texte, à revérifier par la commande ci-dessus si l'archive change)

Citations courtes tirées des prompts originaux (en anglais dans la source).

| Famille | Prompts | Ce que le texte décrit (preuve) | Techniques réellement décrites | Durée / format du prompt | Statut du meilleur élément existant |
|---|---|---|---|---|---|
| **A. Showreel à morphing** | pm-01 = 04 = 07 = 16 = 17 = 22 ; variante pm-21 (présentation personnelle à un recruteur) | « shapes, type and color transform into the next scene instead of cutting or fading » ; « kinetic type, shape morphing, a 2D-to-3D moment, a data or UI moment, and an end title » | typographie cinétique, morphing de formes, passage 2D→3D, moment « donnée ou interface », titre final, 120 BPM | 15 s, 1920×1080, 60 i/s | pm-01 : prototype `showreel-boucle`, intégré `/motion`, **validé en export** 20/10 comme **film autonome 16:9** (pas comme insert). pm-21 : documenté |
| **B. Galerie 3D, caméra de cinéma** | pm-02 | « a 3D space of video cards on curved walls » ; « Every shot uses one named move (dolly, crane, orbit, push-in, rack focus) » ; « a wave of orange light runs along the wall » ; « One card unhinges, swings toward the camera » | mur de cartes, mouvements de caméra nommés, mise au point, vague de lumière, carte qui se détache (three.js dans la source) | 6 plans ≈ 3 s, 20 s, 1920×1080 | adaptation CSS 3D `murCartes` : intégrée (panneau Scènes), **validée en export une fois** (VIDEO 16) ; textes en dur propres à VIDEO 16 |
| **C. Sting produit « keynote »** | pm-03 | « A 12 second square product sting » ; « a cursor glides in … and clicks the logo » ; « a frosted glass prompt box springs out and the prompt types » ; « two stacked cards with giant frosted-glass titles » | en-tête, curseur, icône et orbite, barre de menus, saisie d'un prompt, page réponse, cartes empilées, carte de fin, synchronisation à l'image près | 12 s, 1080×1080 | prototype `sting-produit`, intégré `/motion`, **validé en export** 20/10, **film autonome carré**, contenu par défaut figé |
| **D. Film à objet conducteur sur interface réelle** | pm-05, 06, 08, 10, 11, 12, 14, 15, 18, 19, 20 (même gabarit ; lignes propres = sujet, durée, fin) | « Pick one through-line object from the product itself … and becomes the logo on the end card » ; « Rebuild the real UI as vector layers » ; « A cursor drives every interaction » ; « Hook (first bar): the problem in three to five words » | objet conducteur qui se transforme, interface réelle reconstruite, curseur, zoom « screen studio », accroche en 3–5 mots, carte de fin + appel à l'action | 10 s (pm-15) à 30 s (pm-18) ; pm-08, 10, 12, 14, 20 nomment un autre produit ; pm-10 impose l'API externe fal (« Use the fal API ») | **documenté** seulement |
| **E. Survol 3D d'une landing page** | pm-09 | « A 14.5 second 3D fly-over of my landing page » ; « One continuous camera, never a cut » ; « Open my link in headless Chromium » | capture du site, page à plat, survol continu, profondeur de champ, carte titre | 14,5 s, 1440×1152, WebGL2 | **documenté** seulement |
| **F. Film keynote 2D en plan continu** | pm-13 | « An Apple-keynote launch film, 2D only, one continuous take » ; « Dragging relights the photo from day to golden hour (two aligned shots) » ; « Ordered ✓ → Printing % → On its way … → Delivered ✓ » | formes qui se transforment, iris, verre liquide, photos, avant/après par curseur, suivi de commande en une forme | 54 temps à 120 BPM (≈ 27 s), 1440×1440 ; exige 9–12 photos et un clip Pexels | **documenté** seulement |

Points communs vérifiés dans les textes : A, C, D, E et F bannissent les fondus enchaînés (« crossfades » dans leur
liste « Banned ») ; B ne les mentionne pas. Seule la famille D écrit « never invent features » ; la règle 4 ci-dessus
s'applique néanmoins à tous les inserts. **Aucun prompt ne décrit** : un récit ou témoignage, une comparaison chiffrée, un processus métier en
étapes hors interface, une carte de lieux. Pour ces besoins, la réponse honnête est « aucun prompt adapté », avec une
scène DOTENDI sans prompt source (`etapes`, `manifeste`, `phrase`…) ou la facecam seule.

---

## 2. Analyse de la transcription (livrables 1 et 2)

1. **Sujet et objectif** : en 2–3 phrases, le sujet, le public visé et l'action attendue (recouper avec le brief et
   `profil.objectif`). Si la transcription contredit le brief, le signaler.
2. **Idées centrales** : 3 à 6 idées, reformulées sans changer le sens ; chaque idée renvoie à ses segments.
3. **Segments** : sortie de `studio-segments.ts`, corrigée à la main (fusionner/couper selon le sens). Garder pour
   chaque segment : ID, début, fin, premier et dernier identifiant de mot, texte.
4. **Typer chaque segment** (une étiquette principale) : `concept-abstrait`, `processus`, `comparaison`, `chiffre`,
   `demo-produit`, `avant-apres`, `recit-exemple`, `slogan-promesse`, `conclusion-cta`, `enumeration`, ou `facecam`
   (rien à illustrer : émotion, relation, transition orale, accroche portée par le visage).
5. **Décider animation ou facecam**. Un segment mérite un insert seulement si l'une de ces conditions est vraie :
   l'idée est invisible à l'image (abstraite), elle comporte une structure (liste, étapes, opposition) que le
   spectateur doit retenir, elle porte un chiffre ou un nom à mémoriser, ou c'est la promesse / l'appel final.
   Sinon : facecam + sous-titres (et éventuellement un zoom). En cas de doute : facecam.
6. Pour chaque segment retenu, écrire **l'idée à faire comprendre** en une phrase (« Le spectateur doit retenir
   que… »). Si on ne sait pas l'écrire, pas d'insert.

**Trois temps éditoriaux (règle de planification, pas obligation de remplissage)** :
- **Temps 1 — après le hook** : en général dans les 3ᵉ ou 4ᵉ phrases, quand le hook a posé le sujet : la promesse,
  le problème, la révélation ou le concept clé rendu visible. Le hook lui-même reste porté par le visage.
- **Temps 2 — développement** : les passages les plus riches en idées concrètes (étapes, mécanisme, comparaison,
  énumération, résultat). Répartir dans le développement plutôt que concentrer ; une représentation qui organise
  plusieurs idées voisines (rail, liste) plutôt qu'un insert par idée.
- **Temps 3 — conclusion** : recommandation, punchline ou appel à l'action ; animation finale qui renforce le
  message (et la marque si c'est pertinent — pas de logo automatique si le message en souffre).
- Signaler les passages du développement qui mériteraient une illustration sans insert adapté (livrable 7).

**Dosage (repères à ajuster par profil)** : inserts ≤ environ un tiers de la durée ; au moins ~4 s de facecam entre
deux inserts ; 2 à 7 s par insert ; pas d'insert sur la première phrase si l'accroche repose sur le visage ;
jamais deux inserts de même apparence de suite.

---

## 3. Choix du prompt (livrable 3)

Pour chaque segment retenu :
1. Écrire le **type d'animation recherché** (ex. « liste de 4 éléments qui apparaissent sur leurs mots »).
2. Parcourir les **6 familles** (§ 1) et noter, pour chacune, *oui / partiel / non* avec la phrase du prompt qui le
   justifie. Ne regarder les titres qu'à la fin, pour signaler un piège (titre trompeur).
3. Retenir la famille dont les **techniques décrites** servent le mieux l'idée, puis le prompt (ou le groupe
   identique). Départager, dans l'ordre : (a) pertinence pour comprendre l'idée ; (b) cohérence avec
   `profil.identite`, `profil.motion` et `interdits` ; (c) faisabilité avec le moteur actuel (statut) ; (d) durée
   adaptable à un insert court. Le numéro n'est jamais un critère.
4. Si `profil.motion.promptsAutorises` n'est pas vide et que le meilleur prompt n'y figure pas : le proposer quand
   même en le signalant, et indiquer le meilleur prompt autorisé.
5. Insert court possible ? Les prompts décrivent des **films de 10 à 30 s** : un insert de 2–7 s n'en reprend qu'une
   technique ou un plan. L'écrire (« on reprend le plan 2 de pm-02 : recul sur le mur de cartes »).
6. Aucun prompt n'apporte de technique utile → « **aucun prompt adapté** » + solution sans prompt (scène DOTENDI
   existante ou facecam).

**Niveau de confiance**
- *élevée* : une phrase du prompt décrit exactement la technique voulue, et une réalisation existe (intégrée).
- *moyenne* : la technique est décrite mais doit être transposée (format, durée, 3D → CSS 3D), ou rien n'est intégré.
- *faible* : rapprochement par analogie seulement, ou transcription douteuse sur le segment.

### Tableau de sélection (format imposé)
| Segment (ID, début–fin) | Passage (mots exacts) | Type | Idée à faire comprendre | Animation recherchée | Prompt retenu (n° + titre du catalogue) | Preuve (citation du prompt) | Candidats écartés et pourquoi | Adaptation nécessaire | Durée estimée | Apparition dans le montage | Éléments à afficher | Statut technique | Confiance | À valider / hypothèses |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

---

## 4. Plan chronologique des inserts (livrable 4)

Un insert par ligne, dans l'ordre du montage, identifiant `INS-01`, `INS-02`… :

| ID | Début–fin (source) | Mots (premier → dernier ID) | Passage | Objectif (pédagogique / commercial) | Prompt source | Animation attendue | Textes et éléments visuels | Contraintes DA (profil) | Méthode de production | Vérifications avant intégration |
|---|---|---|---|---|---|---|---|---|---|---|

- **Méthode de production** = une de : `scène DOTENDI <layout>` (intégré : `titre`, `motCle`, `phrase`, `chiffre`,
  `etapes`, `carte`, `nom`, `murCartes`, `pageProfil`, `manifeste`, `chrono`) ; `film /motion` (sting, showreel —
  films autonomes, pas des inserts) ; `développement nécessaire` (à décrire, mission moteur séparée) ;
  `aucune — facecam`.
- Les temps sont ceux de la **source** (transcription). Ils deviennent des temps de montage après les coupes : caler
  la scène par identifiants de mots (`fromWordId`, `toWordId`, `itemWordIds`), jamais par secondes recopiées.
- Timecodes insuffisants (transcription sans mots horodatés, mots « estimés », bloc unique) : le signaler et
  demander soit une transcription au mot, soit le minutage manuel des phrases concernées.
- Vérifier la cohérence d'ensemble : pas deux fois le même type visuel de suite, même palette et mêmes polices,
  facecam dominante.

## 5. Listes de synthèse (livrables 5, 6, 7)
- **Prompts à adapter** : prompt (ou groupe) → inserts concernés → ce qu'il faut changer.
- **Inserts réalisables avec le moteur actuel** : ceux dont la méthode est une scène intégrée (avec ses limites, ex.
  textes en dur des scènes signature).
- **Dépendances et blocages** : captures d'interface, photos, logo, développement 3D/curseur, API payante (refusée
  sans accord), mot de transcription à confirmer, police absente de l'inventaire.

---

## 6. Sélection, adaptation, exécution : trois opérations distinctes

| Opération | Ce qu'elle produit | Ce qu'elle ne prouve PAS | Où l'écrire |
|---|---|---|---|
| **A. Sélection** | tableau § 3 + plan § 4 | que l'animation est faisable ou faite | `<P>/selection-inserts.md` + entrée au journal |
| **B. Adaptation** | `<P>/inserts/INS-NN-prompt-adapte.md` : en-tête « Source : prompt-NN.txt (sha256 : …) », puis la direction réécrite pour le projet (textes exacts, couleurs, polices, logo, format 9:16, durée, synchronisation sur les mots), puis la liste de ce qui est conservé / transposé / abandonné | que le rendu existe | idem ; **l'archive n'est jamais modifiée** |
| **C. Exécution** | la scène réglée dans DOTENDI (ou le film `/motion`, ou le développement fait), images fixes de contrôle, puis export et contrôle qualité | — | journal + `<P>/rapport-qc.md` (livrable 8) |

Un prompt dont la technique n'existe pas dans le moteur (WebGL, curseur, interface réelle, verre liquide, capture de
site) : écrire « non réalisable avec le moteur actuel », proposer la voie réaliste (scène existante plus simple,
ou développement à planifier) — ne jamais simuler la capacité.

## 7. Rapport de validation après génération (livrable 8)
Seulement si des inserts ont **réellement** été produits. Pour chaque `INS-NN` : méthode utilisée, images fixes
(entrée, chaque élément, sortie) avec chemin, lisibilité ≥ 1 s par texte, synchronisation sur les mots (écart
observé), respect du profil, défauts, verdict *validé / à corriger*. Reporter le résumé dans `<P>/rapport-qc.md`.
Si rien n'a été généré, écrire : « Aucun insert généré à ce stade. »

## 8. Livrables imposés pour chaque nouvelle vidéo (dans `<P>/selection-inserts.md`)
1. Synthèse du contenu et du sujet. 2. Transcription découpée en segments utiles. 3. Tableau de sélection.
4. Plan chronologique des inserts. 5. Prompts à adapter. 6. Inserts réalisables avec le moteur actuel.
7. Dépendances et blocages. 8. Rapport de validation après génération (ou la mention qu'aucun insert n'a été généré).

## 9. Erreurs à éviter
- Choisir pm-17 pour des « points de vente » ou pm-14 pour un restaurant : leurs textes n'en parlent pas.
- Présenter le showreel ou le sting `/motion` comme un insert : ce sont des films autonomes (16:9, 1:1).
- Recopier un nom de produit d'un prompt (AgentHud, Winkz, Quetzal, Dub, @fal, quickdesign) dans un insert client.
- Mettre un insert sur chaque phrase ; illustrer un récit personnel qui passe mieux par le visage.
- Écrire « animation générée » après la seule sélection ou adaptation.


---

## 10. Variété visuelle : ne pas tout faire en cartes (consigne de l'utilisateur, 26/10/2026)

**Constat** : le premier lot de 11 vidéos (nuit du 25 au 26/10) n'a produit que des cartes plein écran (`phrase`, `chiffre`),
0 à 2 par vidéo, sans B-roll ni effet. Cette instruction corrige ce défaut. Elle s'ajoute aux sections 0 à 9 ; en cas de
conflit, c'est la plus exigeante qui s'applique.

**Règles de variété**
1. Les cartes (`phrase`, `titre`, `motCle`, `carte`, `chiffre`) forment **au plus un tiers** des inserts d'une vidéo,
   jamais deux de suite, jamais le seul type utilisé. Une carte n'est choisie que si aucune autre méthode n'a plus de
   poids pour l'idée ; l'écrire dans « Candidats écartés ».
2. Chaque vidéo combine **au moins deux types visuels différents** parmi : scènes signature, B-roll (image ou vidéo),
   zoom ou effet ; **au moins trois** au-delà de 25 s. Deux vidéos d'un même lot ne doivent pas avoir la même
   succession de types : comparer au plan des vidéos déjà montées avant de valider.
3. **Test de poids** : si remplacer l'insert par une carte de texte dit la même chose, l'insert est trop faible, le
   changer. Un insert doit montrer l'idée (départ, accumulation, contraste, étapes, lieu, objet), pas la répéter.
4. Même direction artistique partout (profil : palette, polices) ; seul le dessin de l'animation change.
5. Les titres des prompts ne prouvent rien (règle absolue 1). Les prompts 9, 10, 11, 14, 15, 16, 17 sont des candidats
   légitimes : les lire par leur texte, les rattacher à leur famille (§ 1) et, si la technique n'est pas réalisable
   (interface réelle, curseur, WebGL, capture de site), l'écrire « développement nécessaire » et prendre la scène
   existante la plus proche ou un B-roll, sans simuler.

**Table idée → méthode (ce que le moteur sait faire aujourd'hui, vérifié dans `ScenesPanel.tsx`)**

| Idée du segment | Méthode préférée | Famille / prompt de référence | Remarque |
|---|---|---|---|
| Quelqu'un ou quelque chose qui part, dépendance à une personne | scène `depart` (attributs accrochés à une personne qui s'en va) | D (objet conducteur) | cas typique : un employé quitte l'entreprise |
| Énumération de 3 à 6 éléments (ce que le client voit, ce qu'on peut faire) | `murCartes` ou `etapes` | B (pm-02) ou propre à DOTENDI | `murCartes` : textes à fournir, pas ceux de VIDEO 16 |
| Négation puis affirmation (« pas X, mais Y ») | `manifeste` | scène DOTENDI sans prompt source | |
| Un objet qui devient chaque élément cité | `filConducteur` | D (pm-08) | |
| Conclusion, marque, appel à l'action | `logoFin` | D (pm-08, pm-20) | seulement si le message ne souffre pas d'un logo |
| Éléments cités sur un profil ou un réseau | `pageProfil` | scène DOTENDI | |
| Durée ou compte à rebours | `chrono` | scène DOTENDI | |
| Chiffre clé **confirmé** | `chiffre` | — | jamais sur un mot douteux de la transcription |
| Idée concrète (lieu, geste, objet, ambiance, personnes) | **B-roll** bibliothèque puis source tierce (§ 11) | — | complément, pas remplacement d'un insert (skill `dr-motion-inserts`) |
| Morphing, showreel | développement nécessaire (`src/motion/fx/morph.ts` existe) | A (pm-01/04/07/16/17/22) | ne pas présenter le film `/motion` comme un insert |
| Survol 3D, plan continu keynote, interface réelle | non réalisable avec le moteur actuel | E, F ; D (pm-10 à 15, 18, 19) | proposer B-roll ou scène plus simple |

**Dans le tableau de sélection (§ 3)** : la colonne « Méthode » doit varier d'un insert au suivant ; ajouter une ligne
de contrôle « Répartition des types : X cartes / Y signature / Z B-roll / W zooms ». Si la répartition viole les règles
1 et 2, corriger le plan avant toute exécution.

## 11. B-roll, musique et sons : utiliser la bibliothèque, puis les sources tierces

Les B-rolls et sons de la bibliothèque (`public/assets`, catalogue `asset-catalog.json`) ne doivent plus être ignorés.
Procédure complète dans les skills `dr-motion-inserts` (B-roll), `dr-son-musique` (musique, SFX) et `asset-intelligence`
(choix, téléchargement, enregistrement). Résumé :
1. Pour chaque segment, chercher d'abord dans la bibliothèque (`verifiedSubjects`, tags, mots-clés).
2. Aucune ressource adaptée : chercher sur Pixabay (images, vidéos, musiques), vérifier la licence sur la page, puis
   télécharger et **enregistrer dans la bibliothèque avec son registre** (voir `asset-intelligence` § 7) pour la
   réutiliser sur un sujet voisin.
3. Un B-roll illustre une phrase précise ; jamais pour cacher une coupe ou une parole fautive.
4. La musique de fond est utilisée (profil : obligatoire) avec ducking ; elle ne couvre ni la voix ni les SFX ; les SFX
   doivent rester **perceptibles** (niveau mesuré, pas seulement présent).
