# Audit et classification des ressources créatives DOTENDI (31/10/2026)

> **Mise à jour phase 2 (31/10/2026)** : les 16 copies en double (identiques par SHA-256) ont été envoyées à la Corbeille
> Windows, dont `showreel-boucle-20261020-013735 (1).mp4` sur validation explicite. Analyse audiovisuelle des 140 vidéos,
> inventaire actualisé et rapport de validation : `creatif/analyses/`.

Phase d'observation uniquement. **Aucun fichier source n'a été déplacé, renommé, modifié ni supprimé** ; rien n'a été
téléchargé ni installé. Les vignettes, planches et mesures de travail sont dans le dossier temporaire de la session,
pas dans `Downloads`. Inventaire complet, une ligne par fichier : `AUDIT-RESSOURCES-CREATIVES-2026-10-31-INVENTAIRE.md`.

Convention : **Fait** = observé ou mesuré ; **Interprétation** = lecture de l'auditeur ; **Hypothèse** = à vérifier ;
**Recommandation** = proposition soumise à validation.

---

## 1. Chemins détectés (vérifiés sur le disque)

| Annoncé | Chemin réel | Contenu |
|---|---|---|
| Téléchargements | `C:\Users\PC\Downloads` (dossier « Downloads », résolu par `shell:Downloads`) | — |
| Affiches | `C:\Users\PC\Downloads\AFFICHE` (majuscules, singulier) | 105 fichiers, 130,6 Mo, aucun sous-dossier |
| Pub | `C:\Users\PC\Downloads\PUB` | 146 fichiers, 3,02 Go, aucun sous-dossier |
| Instructions | `C:\Users\PC\Downloads\INSTRUCTION` (singulier) | 4 fichiers, 675,4 Mo, aucun sous-dossier |

## 2. Inventaire par dossier

| Dossier | Fichiers | Formats | Contenus uniques | Doublons exacts | Remarques |
|---|---|---|---|---|---|
| AFFICHE | 105 | 53 jpg, 32 png, 19 webp, 1 gif | 91 | 14 (suffixe « (1) ») | 89 noms non descriptifs (identifiants aléatoires ou frappes au hasard : `drh.jpg`, `xhtj.png`…) |
| PUB | 146 | 142 mp4, 2 jpg, 2 png | 144 | 2 | 63 vidéos nommées par un identifiant ; 71 captures d'écran de navigateur ; 4 images rangées ici |
| INSTRUCTION | 4 | 3 docx, 1 exe | 4 | 0 | 2 docx de 262 Mo et 408 Mo (GIF intégrés) ; 1 installeur |

Vidéos (140 uniques) : 104 horizontales, 35 verticales, 1 carrée ; durée totale ≈ 88,5 min ; médiane ≈ 29 s (1,3 s à 207 s) ;
toutes ont une piste audio. Toutes les images et vidéos se décodent (aucun fichier illisible).

## 3. Formats lisibles et limites de l'analyse

| Format | Méthode | Ce qui a été réellement vu | Limite |
|---|---|---|---|
| Images (95 uniques) | vignette 620 px par image (planches de 6) | composition, hiérarchie, typographie dominante, couleurs, concept | petits textes illisibles à cette taille ; couleurs et contrastes **non mesurés** ; GIF (`GYOW GIF.gif`, 8 images) vu sur sa 1re image |
| Vidéos (140 uniques) | 8 images réparties sur la durée + mesure automatique des coupes franches (seuil de scène 0,3) et de la sonie (EBU R128) | concept, mise en scène, cadrages, typographie, fin de spot, nombre de coupes franches | **mouvement non vu** (images fixes) ; **son non écouté** ; les fondus et transitions animées ne sont pas comptés comme coupes (mesure = minimum) |
| Captures navigateur (69 vidéos) | idem | idem | **toutes muettes** (−70 LUFS, crête −92 dBFS) : sound design non analysable ; interface du navigateur visible ; qualité dégradée |
| docx (3) | texte extrait de `word/document.xml` | **texte lu intégralement** (3 documents) | 80 images/GIF d'exemple intégrées **non examinées** |
| exe (1) | métadonnées de version et signature | éditeur et produit | **non exécuté** (règle : pas d'exécution de fichiers téléchargés) |

## 4. Ressources réellement examinées

### 4.1 INSTRUCTION — trois guides lus en entier

| Fichier | Contenu réel (fait) |
|---|---|
| `Gemini Omni Flash and Veo offer endless customization GUIDE GOOGLE.md.docx` | Guide Google de prompting vidéo pour **Gemini Omni Flash et Veo** : anatomie d'un prompt (sujet, action, scène, angles, mouvements, optique, style, temps, audio, termes de montage, prompts négatifs), avec exemples. |
| `GUIDE RUNAWAY.docx` | Quatre articles Runway concaténés : **Runway Agent** (planification, génération, montage, crédits), **guide de prompting Gen-4**, **introduction au prompting** (texte→vidéo, image→vidéo, techniques avancées), **termes caméra** (en double avec le fichier suivant). |
| `INSTRUCTION RUNAWAY.docx` | Bibliothèque de **termes caméra Runway Gen-4.5** : tailles de plan, angles, composition, mouvements, stabilisation, mise au point, chacun avec un prompt exemple. |
| `wps_wid.cid-438508292.1793418099.exe` | **Installeur WPS Office** (éditeur « Zhuhai Kingsoft Office Software », signature WPS SOFTWARE PTE. LTD.). Ce n'est pas une instruction. |

« Mini » : **aucun modèle de ce nom** n'apparaît dans les trois guides. « VO » désigne très probablement **Veo**
(hypothèse). Les tutoriels vidéo de PUB affichent « Omni Flash » et « Gemini », pas « Mini ».

### 4.2 AFFICHE (+ 4 images de PUB) — 95 images uniques, regroupées par campagne

| Groupe | IDs | Observation | Principe extractible |
|---|---|---|---|
| LOEWE × On (26 visuels) | A008, A010, A027… (voir annexe) | logotype pleine largeur en tête **ou** centré en surimpression, monogramme On en bas à droite, crédits photo en bas à gauche ; seule l'image change | **grille de campagne fixe, image variable** : un système, pas une affiche |
| Tutoriels de grilles (@wilsonhivee) | A001, A003, A004, A007, A012, A031 | 6 grilles : radiale, colonnes, axiale, modulaire, ligne de base, hiérarchique | vocabulaire de composition directement transformable en règles |
| Dior | 8 visuels | diptyque photo sur marge blanche, logo seul en bas à droite, fond or uni | luxe par soustraction |
| Calvin Klein | 5 | portrait sur fond clair, logotype seul | idem, place du logo variable selon le regard |
| Ford « Ready Set Ford » | 4 | ours qui tournent une pub du véhicule ; montrés sur panneaux en situation | **un concept humoristique décliné en série** + présentation en maquette de panneau |
| McDonald's « heist » | 5 (+V065) | même idée (menu « volé » à l'étranger) en affiche, réseaux, packaging, film | une idée narrative irrigue tous les formats |
| Subway « Get your own way » | 4 (+V076, V136) | slogan en lettrage massif blanc, photo produit, métro / broderie / ticket | typographie = image ; déclinaison par support |
| Mike's Pastry | 3 | « From OG to OMG » : mots géants en perspective qui entourent le cannolo | texte qui interagit avec le produit |
| Wingo « Stress OFF / Weekend ON » | 3 (+V139) | lettrage 3D gonflé rouge + photo | lettrage en volume, opposition de deux mots |
| Packshots | A002, A028, A032, A060, A075, A091 | produit/gamme sur fond monochrome complémentaire (orange, bleu), ou clair-obscur | fond uni contrasté, gamme alignée |
| Pepsi, Oura, M&S, Sheba, Cheerios, Spooky Sauce, Enedis, Glorious, Orange, Awesome | voir annexe | idées produit détournées, accroche serif, détail produit (étiquette), lettrage | — |
| Captures d'écran vidéo | A014, A016, A018, A019, A021, A022 | filigrane « Activer Windows », issues des vidéos Alfa Romeo / Hublot | qualité insuffisante pour une affiche |
| Hors sujet | A044 (logo BBA Blessing Barber Academy), A095 (capture « Mode micro ») | — | à trier par le fondateur |

### 4.3 PUB — 140 vidéos uniques

| Famille | Nombre (approx.) | Exemples | Observation | Mesure (coupes franches / min, médiane) |
|---|---|---|---|---|
| Pubs produit IA verticales d'un même créateur (profil « samjhoyaarai — AI ads », V062) | 17 | menus qui se tournent (V006, V011, V013, V033, V040), mains gantées qui assemblent une boisson (V042, V044, V059, V068), déchirure qui révèle le produit (V038, V067), objets qui tombent du ciel (V019, V069), ascenseur qui s'ouvre sur l'affiche (V022), zoom Terre → Tour Eiffel → bouteille (V018) | **un seul plan continu**, révélation ou assemblage, produit au centre, logo/CTA en fin | **0** (plan-séquence) |
| Tutoriels « image + prompt → pub » (Gemini, Omni Flash) | 9 | panneau animé (V012, V015), affiche → pub 3D (V055), photo culinaire → pub (V039), logo animé (V029), enseigne (V031, V046), texte sur murs (V043) | format avant/après : image source + prompt (illisible à cette taille) + résultat | — |
| CGI produit premium (Behance) | ≈ 25 | Alfa Romeo, Hublot, Prada, SK-II, Revolut, rabbit, Rimac, Xiaomi, Fender, Nike, Salomon, TRESemmé… | fond noir ou uni, lumière directionnelle, macros de matière, **vue éclatée**, logo seul en fin | 19,2 |
| Récits filmés (humour, émotion, culture) | ≈ 26 | Weber, EDF, Bureau Vallée, Haribo, KFC (V021), Dixi (V030), Abbotts (V047), Cheerios Diwali (V024), IKEA (V080), Canal+ Barber Shop (V061), Hardys (V135) | situation reconnaissable → chute ou émotion → produit en fin | 20,8 |
| Motion design UI / typographie | ≈ 20 | Duolingo, Spotify, Apple Watch, Surface, Acer, SaaS, Wixnova, LigdiCash (V129, fintech burkinabè) | une idée par écran, texte grand, UI simplifiée, fin logo | — |
| Promotions d'outils IA | ≈ 7 | Higgsfield, EarnEdits, InVideo | démonstrations commerciales d'outils | — |
| Productions internes ou locales | 4 | V119 et V121 (rendus DR STUDIO du 20/10/2026), V057 « Beauty Station », V131 maquillage | pas des références externes | — |
| Faible valeur / hors sujet | 8 | V063 (livre PDF filmé), V064 (clip), V090, V096, V097, V120 (n8n), V132 (2,5 s), V137 (1,3 s) | — | — |

Sonie mesurée sur les 69 vidéos non muettes : médiane **−14,6 LUFS** (−23,5 à −7,2). V038 dépasse 0 dBFS en crête
(+2,2) : écrêtage probable.

## 5. Classification (une ressource peut avoir plusieurs catégories)

Comptage sur les 235 contenus image/vidéo uniques (notes de l'annexe) : direction artistique 103, affiches 76,
typographie 61, publicité produit IA 60, motion design 45, vidéo/storytelling 36, stratégie créative 32,
cinématographie/caméra 20 (+ 3 guides), prompting/outils 16 (+ 3 guides), psychologie du spectateur/rétention 10.
**Avatars IA : 0 ressource.** Design sonore : 0 ressource exploitable (son non écouté ; 69 captures muettes).
Contrôle qualité : aucune ressource dédiée ; critères à tirer des guides et de Notion.

## 6. Connaissances extraites

### 6.1 Prompting vidéo IA (instructions)

| Observation (texte des guides) | Interprétation | Application DOTENDI | Limites |
|---|---|---|---|
| Google : un prompt se décompose en sujet, action, scène, caméra (angle + mouvement), optique, style (lumière, ton, style, ambiance), temps, audio ; tous les éléments ne sont pas obligatoires | grille de rédaction exhaustive | gabarit de prompt à champs nommés dans l'agent cinématographie IA | certains angles et optiques « non officiellement pris en charge » (dit par Google) |
| Google : décrire l'audio dans des **phrases séparées** (effets, ambiance, dialogue) | séparer image et son | champ audio distinct du gabarit | qualité audio non testée |
| Google : prompts négatifs = **lister ce qu'on ne veut pas, sans « no »** | — | champ « à exclure » séparé | — |
| Runway Gen-4 : **phrasé positif uniquement**, le négatif « peut produire l'inverse » ; décrire le mouvement, pas l'image (image→vidéo) ; « the subject » ; pas de formulation conversationnelle ; une scène par clip de 5 ou 10 s | les règles **diffèrent selon le modèle** | règles de prompt **par modèle**, jamais globales | — |
| Runway : partir simple, ajouter un élément à la fois (mouvement du sujet, caméra, scène, style) ; l'itération est normale | méthode expérimentale | journal des essais : 1 changement par itération | coût en crédits à chaque essai |
| Runway : structures `[Caméra] shot of [sujet] [action] in [lieu]. [détails]` et `The camera [mouvement] as the subject [action].` ; séquence par horodatages `[00:01]…` ; prolonger en réutilisant la dernière image | gabarits concrets | gabarits de départ de l'agent | — |
| Runway : défauts de l'image d'entrée (mains, visages flous) **amplifiés** en vidéo | contrôle en amont | contrôle qualité de l'image source avant génération | — |
| Runway Agent : crédits par génération **et** par message (Opus 5.5 : 24 crédits ; GPT-6 Astra : 40) ; mode « demander avant de générer » | coûts variables | rester en mode validation ; à arbitrer avec le budget 0 FCFA | tarifs sujets à changement |
| Termes caméra (Google + Runway) : dolly ≠ zoom ; dolly zoom ; push in / pull back ; truck ; pedestal ; orbit ; arc ; crane ; whip pan ; crash zoom ; rack focus ; composition (lignes directrices, cadre dans le cadre, symétrie, espace négatif) | concorde avec la fiche `camera/dolly-zoom-distinction` (statut « à étudier ») | bibliothèque caméra (fiche Notion « obligatoire pour chaque plan ») | aucun test de rendu DOTENDI |

### 6.2 Affiches

1. **Système plutôt qu'affiche isolée** (LOEWE × On, Dior, Subway) : position fixe du logo et des crédits, image
   variable. Application : l'agent DA livre une grille de campagne, puis des déclinaisons.
2. **Un concept, plusieurs supports** (Ford, McDonald's) : l'idée narrative est trouvée avant le visuel.
   Application : en stratégie, le concept est validé avant la production (déjà règle Notion).
3. **Le texte devient image** (Mike's Pastry, Subway, Wingo, Hische) : 2 à 5 mots, très gros, en interaction avec le
   produit. Application : variante « typographique » de l'affiche, compatible avec le moteur motion existant.
4. **Le luxe retranche** (Dior, Calvin Klein, Oura) : marge, logo seul, palette réduite.
5. **Packshot sur fond uni complémentaire** (Catalina, Sprite, Greco Gum).
6. **Présenter en situation** (panneaux, métro) : maquettes de mise en contexte pour la présentation au client.
Limites : aucune mesure de contraste ni de couleur ; textes fins non lus.

### 6.3 Vidéos

1. **Accroche par perturbation dans la 1re seconde** (déchirure, porte, chute d'objets, zoom depuis l'espace).
2. **Révélation ou assemblage progressif** (cloche, mains gantées, vue éclatée, logo formé par une corde).
3. **Plan unique et continu** pour les pubs IA verticales (0 coupe franche détectée sur 17) : format adapté à une
   génération IA de 5 à 10 s. *Interprétation* : moins de raccords = moins d'incohérences entre plans générés.
4. **CGI premium** : fond sombre, lumière rasante, macro de matière, logo seul sur noir en fin.
5. **Récit filmé** : situation reconnaissable → chute → produit (humour Weber/EDF/Dixi) ou rituel culturel →
   produit (Cheerios Diwali, Canal+ Barber Shop). Application : transposer aux situations burkinabè (Notion,
   storytelling « situation → tension → solution »).
6. **Carte de fin** quasi systématique : logo seul sur fond uni.
7. Rythme mesuré (minimum) : ≈ 19 à 21 coupes franches par minute pour les récits et la CGI, 0 pour la série IA.
Limites : mouvement, transitions et son non observés ; ces principes sont des hypothèses de travail à tester.

## 7. Anomalies

| Type | Détail |
|---|---|
| Doublons exacts (16) | 14 dans AFFICHE (`… (1).ext`), 2 dans PUB (`0f48a2ac-….mp4` = `Snapchat-83502644.mp4` ; `showreel-boucle-… (1).mp4` = original) |
| Noms non descriptifs | 89/105 affiches, 63 vidéos (identifiants) |
| **Noms erronés** (titre de l'onglet actif lors de la capture) | V084 (SK-II nommé « MAP — Lodes »), V100 (Electrolux nommé « PRADA Luna Rossa »), V125 (logo infini nommé « Volvo EX60 »), V127 (chaise Manta nommée « TRESemmé ») |
| Captures d'écran de navigateur (71 noms « … Behance / Vimeo … Microsoft Edge ») | interface visible, 69 muettes, qualité dégradée ; filigrane « Activer Windows » sur 6 images |
| Incomplets / quasi vides | V132 (2,5 s), V137 (1,3 s), V090 (écran fixe), V097 (navigation) |
| Mal rangés | 4 images dans PUB ; productions internes DR STUDIO (V119, V121) mêlées aux références ; 1 installeur dans INSTRUCTION |
| Documents | `GUIDE GOOGLE.md.docx` (double extension) ; « RUNAWAY » pour Runway ; termes caméra en double entre les deux docx Runway ; 670 Mo dus aux GIF intégrés |
| Droits | toutes les références sont des œuvres de marques tiers : **inspiration seulement** (règle Notion) ; V063 = livre filmé (droits à vérifier, à ne pas diffuser) |
| Prix visibles dans des références | V054, V139, A083 : rappel, un agent créatif DOTENDI n'affiche aucun prix |

## 8. Compétences proposées pour les futurs agents (à valider, rien n'est créé)

| Agent (nom proposé) | Compétence | Sources issues de cet audit | Contrôles associés |
|---|---|---|---|
| Stratégie créative (`cr-stratege`) | concept décliné en série ; ancrage culturel ; idée avant visuel | Ford, McDonald's, Subway, Cheerios Diwali, Canal+ | concept validé avant production ; aucun prix |
| Scénario publicitaire (`cr-scenariste`) | structures : situation → chute → produit ; rituel → produit ; accroche en 1 s | récits filmés (V021, V024, V030, V047, V101-V110) | hook en 1re phrase ; produit relié au problème |
| Direction artistique (`cr-directeur-artistique`) | grille de campagne fixe ; luxe par soustraction ; packshot sur fond complémentaire ; maquettes en situation | LOEWE × On, Dior, CK, packshots, tutoriels de grilles | contraste ≥ 4,5:1 (`qc.ts`), position constante du logo |
| Affiches | 6 types de grilles ; typographie-image (2 à 5 mots) | A001-A031 (grilles), Mike's Pastry, Subway, Wingo | mots par ligne, lisibilité mobile |
| Motion design (`cr-directeur-motion`) | une idée par écran ; typographie cinétique ; UI simplifiée ; carte de fin logo seul | Apple Watch, Acer, Duolingo, LigdiCash, 26.2 Edit, Wixnova | durée, temps de lecture, zone de sécurité |
| Cinématographie IA (`cr-realisateur-ia`) | gabarit de prompt à champs (Google) ; règles **par modèle** (Runway positif seul, Google négatif listé) ; un mouvement par plan ; plan continu | 3 guides + série IA verticale | 1 changement par itération ; journal des prompts |
| Publicité produit IA | révélation (déchirure, porte, cloche), assemblage par mains, vue éclatée, zoom continu | V018-V069 (série IA), CGI Behance | fidélité produit (grille `video-produit`, critère bloquant) |
| Contrôle qualité (`cr-controle-creatif`) | défauts amplifiés de l'image source ; écrêtage audio ; lisibilité | guides Runway ; mesure V038 | crête ≤ −1 dBTP, sonie ; grilles existantes |
| Recherche documentaire (script, pas agent) | fiche par référence (Notion §5) ; empreinte SHA-256 contre les doublons ; repérage des noms erronés | cette méthode d'audit | pas de fiche « validée » sans source ni licence |

## 9. Priorités recommandées

1. **Décisions du fondateur sur le tri** (rien n'est fait sans accord) : supprimer ou non les 16 doublons et
   l'installeur WPS, sortir V119, V121, V057, V131 des références, écarter les fichiers hors sujet, renommer.
2. **Prompting et publicité produit IA** (ordre de collecte Notion : caméra et produit IA en premier) : transformer
   les 3 guides en fiches `creatif/bibliotheque` au statut « à étudier », avec les règles par modèle.
3. **Motion design** : 5 à 10 fiches de procédés (accroche par perturbation, révélation, typographie cinétique,
   carte de fin), reliées au moteur DOTENDI existant.
4. **Affiches** : fiches « grille de campagne » et « typographie-image ».
5. **Combler les manques** : aucune référence d'avatar IA, aucune référence sonore exploitable ; récupérer les
   originaux avec son pour les 69 captures muettes.
6. **Examen complémentaire** si utile : visionnage complet avec son des vidéos retenues (par le fondateur ou un
   humain ; un agent ne peut pas écouter), et extraction des 80 GIF d'exemple des docx.

## 10. Limites de l'analyse

- Vidéos jugées sur 8 images fixes : ni mouvement, ni transition, ni son observés. Les coupes comptées sont les coupes
  franches uniquement (minimum).
- Images vues à 620 px : couleurs, contrastes et petits textes non mesurés.
- Les noms de marques et de campagnes viennent de ce qui est lisible sur les images ou des noms de fichiers (dont 4
  sont faux) ; attribution non vérifiée en ligne.
- Le texte des guides a été lu, pas leurs 80 exemples animés ; aucun prompt n'a été testé sur un modèle.
- Les principes de la section 6 sont des hypothèses de travail, pas des règles validées.

---

**Fichiers inventoriés : 255.**
**Examinés : 238 contenus uniques** (95 images, 140 vidéos, 3 documents texte), plus 16 doublons couverts par
empreinte et 1 installeur identifié sans exécution.
**Restant à analyser :** 80 GIF intégrés aux docx ; le son et le mouvement des 140 vidéos (examen partiel) ; les
originaux avec son des 69 captures muettes.
