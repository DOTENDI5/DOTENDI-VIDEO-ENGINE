# Catalogue Prompt Motion — 22 références (état au 23/10/2026)

**Source unique** : le document de l'utilisateur `PROMPT MOTION.docx`, archivé sans modification dans
`docs/motion-library/sources/document-prompt-motion/` (copie du .docx, `prompt-01.txt` … `prompt-22.txt`,
`manifeste.json` avec empreintes SHA-256). Le fichier d'origine `C:\Users\PC\Documents\PROMPT MOTION.docx` a la même
empreinte que la copie. Aucun fichier « PROMPT MOTION(2).docx » n'a été trouvé. Les fiches détaillées des prompts
1–10 sont dans `src/motion/references.ts` ; les prompts 11–22 n'ont que cette entrée de catalogue.

## Les quatre statuts (non interchangeables)
| Statut | Signifie | Preuve exigée |
|---|---|---|
| **Documenté** | Le texte du prompt est archivé mot pour mot. Rien n'est exécutable. | Fichier `prompt-NN.txt` + empreinte |
| **Prototype** | Du code reproduit tout ou partie du prompt, hors flux normal de montage ou avec un contenu figé. | Fichier source cité |
| **Intégré au logiciel** | Utilisable depuis l'application (page `/motion` ou panneau Scènes de l'éditeur) sans écrire de code. | Écran / route cités |
| **Validé en export** | Un MP4 réel a été produit par l'application et vérifié (durée, image, son). | Rapport daté cité |

Un statut supérieur ne s'applique qu'à ce qui a été réellement construit, **pas au prompt entier** : par exemple le mur
de cartes est une adaptation CSS 3D du prompt 2, pas le film three.js que décrit le prompt.

## Ce que le moteur sait faire / ne sait pas faire (pour lire les dépendances)
- **Disponible** : typographie cinétique, titres et cartes, CSS 3D (perspective, rotations), morphing de formes et de
  texte (`src/motion/fx/morph.ts`), flou de mouvement par sous-images (`tmix.ts`), son synthétisé en code (`synth.ts`),
  scènes synchronisées sur des mots (`itemWordIds`), 30 i/s.
- **Absent** : WebGL / three.js, profondeur de champ réelle, capture automatique d'un site, interface reconstruite en
  calques vectoriels depuis des captures, curseur qui pilote des clics, recherche web, API d'images (payante), 60 i/s
  validé en export.

## Tableau
Format = ce que dit le prompt. « Corps = 01 » : texte identique au prompt 1 à part le titre du document.

| ID | Titre dans le document (tel quel) | Ce que le texte décrit réellement | Format demandé | Documenté | Prototype | Intégré | Validé export |
|---|---|---|---|---|---|---|---|
| pm-01 | prompt numero 1 syle creatif animation mili metre ultra synchronniser | Showreel 15 s en boucle, chaque plan naît du précédent, 120 BPM, typo cinétique, morphing, moment 2D→3D, titre final | 1920×1080, 60 i/s | oui | oui — `src/motion/presets/showreel-boucle.ts` (concept fixe DR STUDIO, 30 i/s) | oui — `/motion`, bouton « Exporter en MP4 » | oui, 20/10 — `docs/motion-library/PROTOTYPE-SHOWREEL-2026-10-20.md` (défauts listés ; décalage son corrigé ensuite par 53df12d) |
| pm-02 | prompt 2 animation 3D continue | Galerie Prompt Motion en 3D (three.js) : murs courbes de cartes vidéo, caméra de cinéma, plan signature | 1920×1080 | oui | partiel — adaptation CSS 3D « mur de cartes » (`src/remotion/AutoEdit/SignatureScenes.tsx`, `murCartes`) ; aucun three.js | oui — panneau Scènes, mise en page « Mur de cartes 3D » (**non commité**) | une fois, 22/10 — export VIDEO 16 (textes propres à cette vidéo écrits en dur) |
| pm-03 | prompt 3 direction creative ecran animer | Sting produit carré 12 s style keynote, séquences à l'image près, verre dépoli, curseur | 1080×1080, 29,97/59,94 i/s | oui | oui — `src/motion/presets/sting-produit.ts` (2D, sans curseur macOS) | oui — `/motion`, export | oui, 20/10 — `docs/motion-library/PROTOTYPE-STING-2026-10-20.md` (gels non voulus listés) |
| pm-04 | prompt 03 direction creative … telecom et les reseaux | Corps = 01. L'intention télécom/réseaux n'est que dans le titre | 1920×1080, 60 i/s | oui | comme pm-01 (pas de version télécom) | comme pm-01 | comme pm-01 |
| pm-05 | prompt high tech realiste … banque et micro finance … | Film produit 20 s à objet conducteur, construit depuis le code et l'interface réels du produit | 1920×1080, 60 i/s | oui | non | non | non |
| pm-06 | prompt 05 | Intro de site 15 s à objet conducteur, éléments réels du site | 1920×1080, 60 i/s | oui | non | non | non |
| pm-07 | prompt 07 | Corps = 01 | 1920×1080, 60 i/s | oui | comme pm-01 | comme pm-01 | comme pm-01 |
| pm-08 | prompt 08 presentation d'un produit | Showreel produit 15 s après recherche (quickdesign), objet conducteur | 1920×1080, 60 i/s | oui | non | non | non |
| pm-09 | prompt 09 scroll infinie | Survol 3D d'une landing page posée à plat, un seul mouvement de caméra, WebGL2 | 1440×1152, 60 i/s | oui | non | non | non |
| pm-10 | prompt 09 presentation de voiture | **Le texte décrit un showreel @fal (API d'images payante), pas une voiture** | 1920×1080, 60 i/s | oui | non | non | non |
| pm-11 | prompt 10 prsentation d'une promotion sur un service | Autopromotion 15 s (« me and what I do »), éléments réels du site, objet conducteur, interface reconstruite, curseur | 1920×1080, 60 i/s, 120 BPM | oui | non | non | non |
| pm-12 | prompt 11 prsentation de service | Pitch 15 s pour « Winkz Enterprises » (grossiste Amazon) — **contenu propre à une autre entreprise** | 1920×1080, 60 i/s | oui | non | non | non |
| pm-13 | prompt 11 desing epurer stlye telephone | Film de lancement « keynote Apple » en 2D, plan continu, photos + verre liquide iOS, Archivo/Geist, curseur | 1440×1440, 60 i/s | oui | non | non | non |
| pm-14 | prompt 12 adapter aux restaurant | Showreel 15 s pour « Quetzal » après recherche — **le texte ne parle pas de restaurant** ; l'intention n'est que dans le titre | 1920×1080, 60 i/s | oui | non | non | non |
| pm-15 | prompt 13 plus adapter aux evenement | Showreel 10 s d'un site (URL à fournir), objet conducteur — l'événementiel n'est que dans le titre | 1920×1080, 60 i/s | oui | non | non | non |
| pm-16 | prompt 14 plus adapter aux animation logo | Corps = 01 (l'animation de logo n'est que dans le titre) | 1920×1080, 60 i/s | oui | comme pm-01 | comme pm-01 | comme pm-01 |
| pm-17 | prompt 15 localisation entreprise avec plusieur point de vente | Corps = 01 (la localisation multi-sites n'est que dans le titre) | 1920×1080, 60 i/s | oui | comme pm-01 | comme pm-01 | comme pm-01 |
| pm-18 | prompt 16 publicite | Film portfolio de 30 s, éléments réels du site, objet conducteur | 1920×1080, 60 i/s | oui | non | non | non |
| pm-19 | prompt 17 annonce puclitaire | Showreel 20 s d'une newsletter après recherche, objet conducteur | 1920×1080, 60 i/s | oui | non | non | non |
| pm-20 | prompt 18 annonce publicitaire | Film produit 15 s pour Dub (dub.co) — **contenu propre à un autre produit** | 1920×1080, 60 i/s | oui | non | non | non |
| pm-21 | prompt 19 presentation resultat entrepreneur | Variante du showreel 15 s : se présenter à un recruteur (nom, métier, meilleur travail) ; corps proche mais **différent** de 01 | 1920×1080, 60 i/s | oui | non (la structure de pm-01 est réutilisable) | non | non |
| pm-22 | prompt 20 animation logo 3D | Corps = 01 (le logo 3D n'est que dans le titre) | 1920×1080, 60 i/s | oui | comme pm-01 | comme pm-01 | comme pm-01 |

Autres réalisations **non issues** d'un prompt : preset maison « Recette en étapes » (`/motion`, exporté par script le
18/10) ; scènes signature « page de profil », « manifeste » et « chrono » (créées pour VIDEO 16, direction DR STUDIO ;
aucun prompt source — ne pas les rattacher à un ID).

Corps identiques vérifiés le 23/10 par empreinte du texte sans le titre : 01 = 04 = 07 = 16 = 17 = 22.

## Familles réelles (calculées sur le texte : `node --no-warnings scripts/studio-prompts-familles.ts`)
Les 22 prompts ne donnent que **6 directions visuelles** distinctes :
| Famille | Prompts | Différences réelles entre membres |
|---|---|---|
| A. Showreel à morphing (15 s) | 01 = 04 = 07 = 16 = 17 = 22 ; variante 21 | 21 : centré sur la présentation de soi à un recruteur, police libre |
| B. Galerie 3D, caméra de cinéma | 02 | — |
| C. Sting produit keynote (12 s, carré) | 03 | — |
| D. Film à objet conducteur sur interface réelle | 05, 06, 08, 10, 11, 12, 14, 15, 18, 19, 20 | sujet (AgentHud, site, quickdesign, @fal, autopromotion, Winkz, Quetzal, portfolio, newsletter, Dub), durée (10 à 30 s), carte de fin ; 06 : musique composée ; 10 : API fal ; 18 : tendances ; 20 : l'interface est le héros |
| E. Survol 3D d'une landing page | 09 | — |
| F. Film keynote 2D en plan continu | 13 | — |

Conséquence : choisir « pm-17 » plutôt que « pm-01 », ou « pm-14 » plutôt que « pm-15 », n'a aucun effet si le texte
est le même — la sélection se fait par famille, puis par ligne propre si elle compte. Méthode complète :
`studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md`.

## Limites du catalogue actuel
- Aucun prompt ne décrit : récit ou témoignage, comparaison chiffrée, processus métier hors interface, carte de lieux,
  format vertical 9:16 (tous sont 16:9, 1:1 ou 1440×1152).
- Tous décrivent des **films autonomes de 10 à 30 s** ; un insert de montage n'en reprend qu'une technique ou un plan.
- Familles D, E, F : rien d'implémenté ; elles exigent des captures, photos ou du WebGL.
- Plusieurs titres du document ne correspondent pas au texte (voir tableau ci-dessus) : ne jamais sélectionner sur le titre.

## Utiliser un prompt pour un insert de montage (face caméra)
Un prompt est une **direction créative**, pas un fichier exécutable. Procédure détaillée : skill `dr-motion-inserts`.
1. Partir d'une phrase précise du discours (mots exacts, horodatages de la transcription) : un insert illustre UNE idée.
2. Choisir un ID autorisé par le profil client (`motion.promptsAutorises`). Si la liste est vide : proposer, ne pas imposer.
3. Retenir du prompt ce que le moteur sait faire (section ci-dessus) ; écrire dans le journal ce qui est abandonné.
4. Réaliser l'insert avec une scène existante (`titre`, `motCle`, `phrase`, `chiffre`, `etapes`, `carte`, `nom`,
   `murCartes`, `pageProfil`, `manifeste`, `chrono`) calée sur les mots, ou proposer un nouveau développement.
5. Images fixes de contrôle avant tout export ; jamais de vidéo stock générique à la place d'un insert.

Les prompts qui exigent l'interface réelle d'un produit (pm-05, 06, 08, 10–15, 18–20) ne sont réalisables qu'avec des
captures fournies par le client **et** un développement nouveau : à signaler, pas à simuler.
