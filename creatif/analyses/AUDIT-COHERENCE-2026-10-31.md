# Audit de cohérence — rapport, registre et bibliothèque (31/10/2026)

Périmètre : relecture des résultats déjà produits. **Aucun traitement complet relancé, aucun média source modifié, aucun
fichier supprimé, aucun agent créé, aucun outil installé.** Les corrections apportées sont listées au §9 avec leur justification.

## 1. 1 163 segments annoncés contre 1 185 lignes au registre

- **1 163** = segments de **mouvement de cadre** (au moins une composante au-dessus des seuils : 3 %/s de translation, 2,5 %/s
  d'échelle, 4 °/s de rotation), durée ≥ 0,4 s.
- **+ 22** = segments **« cadre fixe, sujets/objets en mouvement »** (code S), inclus dans le registre mais pas dans les 1 163.
- **= 1 185** lignes au registre. Les **1 055 segments quasi fixes** (code F) ne figurent ni dans les 1 163 ni dans le registre.
- Recomptage depuis les données : mouvements 1163, S 22, F 1055.
- **Coïncidence vérifiée** : 1 055 est aussi le nombre de lignes de confiance faible du registre (1 035 mouvements + 20 segments S).
  Les deux ensembles sont disjoints. Le rapport juxtaposait ces deux nombres sans le signaler : corrigé (§9).
- Le rapport parlait de « 26 vérifiés » : ce sont 26 lignes situées dans une plage vérifiée, dont **10 confirmées**, 7 partielles,
  4 contredites et 5 non confirmées. Formulation corrigée (§9).

## 2. Les 16 groupes de doublons

Chaque copie a été revérifiée par SHA-256 juste avant son envoi à la Corbeille Windows ; l'exemplaire conservé aussi.

| # | Exemplaire conservé | Copie envoyée à la Corbeille | SHA-256 | Date |
|---|---|---|---|---|
| 1 | 0c5be31b30f1e9378f1e7795651d421d.webp | 0c5be31b30f1e9378f1e7795651d421d (1).webp | `10509ed148ac8de6cb471ceae87f8f2423fa3aef17d22457d539adca3758e517` | 2026-10-31 05:27:48 |
| 2 | 13cd873b5e5f301d95e1515b2cc9d487.webp | 13cd873b5e5f301d95e1515b2cc9d487 (1).webp | `6b802767eb6f4ac27bea93e9d57cc4239452c9863b45157c14e7ab4cf53f3324` | 2026-10-31 05:27:49 |
| 3 | 1462dd39b8c20b3ab97709c758a098ec.webp | 1462dd39b8c20b3ab97709c758a098ec (1).webp | `533438c7d1718b677bea201f16725c9d49c23ad5e3139ada414298a28d5f3ef9` | 2026-10-31 05:27:49 |
| 4 | 1wd2v16gc202gx7tmcy51p7m6blb.jpg | 1wd2v16gc202gx7tmcy51p7m6blb (1).jpg | `143c906684e27ec36e867af2f4d7838d99c9e9e6618c0e833bdfab966c319a2f` | 2026-10-31 05:27:49 |
| 5 | 4c85122964528913c0b28c6d6a9acc53.webp | 4c85122964528913c0b28c6d6a9acc53 (1).webp | `4f94c3c6249e2f16952dab007b055d57cad9cb0170b72638cbd600530725d1a3` | 2026-10-31 05:27:49 |
| 6 | 6d95ce76b9caeea5f4fa63a1890803a8.webp | 6d95ce76b9caeea5f4fa63a1890803a8 (1).webp | `2ab6ecb3cd97db84c8749e6c4636f9d7f90ad7b793bfec48fa5e3cc5a10c6988` | 2026-10-31 05:27:49 |
| 7 | a2q5zxropbdoyg6bz3plkqp1ajg9.png | a2q5zxropbdoyg6bz3plkqp1ajg9 (1).png | `9ac10bc504491b1dd160fe079f80a7964457341d7fc4700b2763e3c4ae737cf3` | 2026-10-31 05:27:49 |
| 8 | d74490d0259bc080352bddc8f472e91d.webp | d74490d0259bc080352bddc8f472e91d (1).webp | `9ef6a569a3ccb8ee1805e0edc1661c08685e1e5804ebf43844a28bacfc9c9ea8` | 2026-10-31 05:27:49 |
| 9 | fxq9dct3blolhnzo0eh05bdv6ui0.jpg | fxq9dct3blolhnzo0eh05bdv6ui0 (1).jpg | `918965fcd4bd8667e18dea0bddc134ebbbd0b6a1d92525bce51ed337da88ab44` | 2026-10-31 05:27:50 |
| 10 | jochj6ukledidn8tcxbp8dalr0ip.jpg | jochj6ukledidn8tcxbp8dalr0ip (1).jpg | `ea7b28200206bbea56015fee974e3aa41766ccec6b54b2c4be08c720152f90e4` | 2026-10-31 05:27:50 |
| 11 | tx7e87qqqwb69fur92s4ija77f7z.jpg | tx7e87qqqwb69fur92s4ija77f7z (1).jpg | `6f772736697b8ff60e99d9d4882f9c1d026aef18a11d1d8a237a4b73d8e81a28` | 2026-10-31 05:27:50 |
| 12 | w5zkh4mk33yodt380fpzcwjhk47t.png | w5zkh4mk33yodt380fpzcwjhk47t (1).png | `71f54e2c59c6e2ae1cff206ff85a439479c59a69ce49c4bb58a5641093d8fa29` | 2026-10-31 05:27:50 |
| 13 | wg3sjaw4h78oug8y2oyfmtr6yp7d.jpg | wg3sjaw4h78oug8y2oyfmtr6yp7d (1).jpg | `400be990697d24a9af53433736f1c61ed82e4e08f2a7eab4a904251d4d346a64` | 2026-10-31 05:27:50 |
| 14 | xztgvvqvpmj5djpjp865lblzqa6e.png | xztgvvqvpmj5djpjp865lblzqa6e (1).png | `e12e1060f285676e515cb31346b0542b545419dde84cedf06866ba6ce58d0b7f` | 2026-10-31 05:27:51 |
| 15 | 0f48a2ac-d1e9-42e3-a9be-8148ca5b89bf.mp4 | Snapchat-83502644.mp4 | `657cf9ccbfab0582ca2db97e881fc20c1182519527af090a39162594823694e0` | 2026-10-31 05:27:51 |
| 16 | showreel-boucle-20261020-013735.mp4 | showreel-boucle-20261020-013735 (1).mp4 | `8047f6e5fe23ea7b54985441892b6ae92ef0c27441c1bd672d45698e979da7af` | 2026-10-31 12:37:40 |

Décompte : **16 groupes, 16 copies identiques, 16 en Corbeille** (15 le 31/10 à 05:27–05:28, 1 à 12:37 sur validation explicite).
Manifeste : 16 groupes ; tous marqués identiques : true.

## 3. Fichiers à cadence variable

Cadence déclarée = `r_frame_rate` du conteneur ; cadence mesurée = `nb_frames ÷ durée` (égale à `avg_frame_rate`).
**72 fichiers** : les **71** enregistrements d'écran, plus **V130** (vidéo WhatsApp), absente de la première version du rapport.

| ID | Enregistrement d'écran | Déclarée | Mesurée (i/s) | Images | Durée (s) |
|---|---|---|---|---|---|
| V007 | oui | 60/1 | 29.63 | 1219 | 41.14 |
| V008 | oui | 60/1 | 30.02 | 1536 | 51.17 |
| V009 | oui | 60/1 | 29.75 | 1129 | 37.95 |
| V047 | oui | 60/1 | 30.01 | 2942 | 98.05 |
| V049 | oui | 60/1 | 30.03 | 991 | 33 |
| V050 | oui | 60/1 | 29.78 | 1441 | 48.39 |
| V051 | oui | 60/1 | 30.05 | 1227 | 40.83 |
| V052 | oui | 60/1 | 30.03 | 1975 | 65.77 |
| V053 | oui | 60/1 | 29.62 | 2262 | 76.36 |
| V058 | oui | 60/1 | 29.88 | 1048 | 35.07 |
| V061 | oui | 60/1 | 30.04 | 1584 | 52.73 |
| V063 | oui | 60/1 | 27.7 | 527 | 19.03 |
| V064 | oui | 60/1 | 30 | 6223 | 207.4 |
| V072 | oui | 60/1 | 30.02 | 1838 | 61.22 |
| V073 | oui | 60/1 | 29.87 | 1930 | 64.61 |
| V074 | oui | 60/1 | 29.98 | 1767 | 58.94 |
| V077 | oui | 60/1 | 29.85 | 1868 | 62.59 |
| V078 | oui | 60/1 | 29.87 | 526 | 17.61 |
| V079 | oui | 60/1 | 29.81 | 1160 | 38.92 |
| V080 | oui | 60/1 | 30.01 | 3685 | 122.79 |
| V081 | oui | 60/1 | 30.02 | 1940 | 64.63 |
| V082 | oui | 60/1 | 29.25 | 747 | 25.54 |
| V083 | oui | 60/1 | 30.05 | 1129 | 37.57 |
| V084 | oui | 60/1 | 29.89 | 581 | 19.44 |
| V085 | oui | 60/1 | 29.91 | 2896 | 96.83 |
| V086 | oui | 60/1 | 29.93 | 1707 | 57.03 |
| V087 | oui | 60/1 | 29.76 | 1671 | 56.15 |
| V088 | oui | 60/1 | 29.21 | 2558 | 87.56 |
| V089 | oui | 60/1 | 30.05 | 925 | 30.78 |
| V090 | oui | 60/1 | 24.57 | 483 | 19.66 |
| V091 | oui | 60/1 | 29.85 | 448 | 15.01 |
| V092 | oui | 60/1 | 30.03 | 560 | 18.65 |
| V093 | oui | 60/1 | 29.93 | 1253 | 41.87 |
| V094 | oui | 60/1 | 29.99 | 2929 | 97.65 |
| V095 | oui | 60/1 | 30.1 | 584 | 19.4 |
| V096 | oui | 60/1 | 30.01 | 1712 | 57.05 |
| V097 | oui | 60/1 | 29.22 | 3856 | 131.96 |
| V098 | oui | 60/1 | 29.99 | 1916 | 63.89 |
| V099 | oui | 60/1 | 29.65 | 817 | 27.55 |
| V100 | oui | 60/1 | 29.96 | 1864 | 62.21 |
| V101 | oui | 60/1 | 30.07 | 845 | 28.11 |
| V102 | oui | 60/1 | 30.08 | 749 | 24.9 |
| V103 | oui | 60/1 | 30.04 | 1561 | 51.97 |
| V104 | oui | 60/1 | 29.96 | 4329 | 144.49 |
| V105 | oui | 60/1 | 30.04 | 1679 | 55.9 |
| V106 | oui | 60/1 | 30.01 | 4178 | 139.2 |
| V107 | oui | 60/1 | 30.02 | 2335 | 77.77 |
| V108 | oui | 60/1 | 30.05 | 1129 | 37.57 |
| V109 | oui | 60/1 | 30.04 | 1038 | 34.55 |
| V110 | oui | 60/1 | 30.06 | 1040 | 34.6 |
| V111 | oui | 60/1 | 29.95 | 1900 | 63.44 |
| V112 | oui | 60/1 | 30.01 | 800 | 26.66 |
| V113 | oui | 60/1 | 30 | 507 | 16.9 |
| V114 | oui | 60/1 | 30.06 | 448 | 14.91 |
| V115 | oui | 60/1 | 30.09 | 432 | 14.36 |
| V116 | oui | 60/1 | 29.93 | 1572 | 52.52 |
| V117 | oui | 60/1 | 30.03 | 1988 | 66.2 |
| V118 | oui | 60/1 | 30 | 1007 | 33.57 |
| V120 | oui | 60/1 | 30.02 | 597 | 19.89 |
| V122 | oui | 60/1 | 30.01 | 483 | 16.09 |
| V123 | oui | 60/1 | 30.05 | 1146 | 38.13 |
| V124 | oui | 60/1 | 28.95 | 2576 | 88.97 |
| V125 | oui | 60/1 | 29.44 | 1071 | 36.38 |
| V126 | oui | 60/1 | 29.45 | 1240 | 42.1 |
| V127 | oui | 60/1 | 29.36 | 1942 | 66.13 |
| V128 | oui | 60/1 | 29.53 | 1166 | 39.49 |
| V130 | non | 30/1 | 28.65 | 487 | 17 |
| V132 | oui | 60/1 | 28.51 | 70 | 2.46 |
| V133 | oui | 60/1 | 30.03 | 1947 | 64.84 |
| V137 | oui | 60/1 | 17.99 | 24 | 1.33 |
| V138 | oui | 60/1 | 30.05 | 890 | 29.62 |
| V140 | oui | 60/1 | 30.01 | 1148 | 38.26 |

Les analyses ont porté sur les images réelles (nb_frames) : la cadence variable n'a fait perdre aucune image. Elle rend en
revanche les vitesses en « %/s » légèrement approximatives sur ces fichiers (pas de temps irrégulier entre images).

## 4. Correspondance des 140 fiches vidéo avec les sources

Contrôle : chemin de la fiche existant, SHA-256 du fichier = empreinte de l'inventaire pour l'identifiant, durée de la fiche =
durée sondée lors de la mesure (±0,02 s), titre portant le bon identifiant, sonde de mesure = chemin de l'inventaire.
**Résultat : 140/140 conformes.** Cas particulier : V119 a été mesurée sur la copie `showreel-boucle-20261020-013735 (1).mp4`
(depuis à la Corbeille) ; sa fiche pointe vers l'exemplaire conservé, d'empreinte identique. Après l'ajout de la colonne de
confiance (§9), contrôle léger refait (chemin, durée, titre) : 140/140.
Rappel : 4 fichiers ont un nom trompeur (V084, V100, V125, V127, titre d'onglet du navigateur) ; leurs fiches décrivent le contenu réel.

## 5. Fiches de bibliothèque (20) : hypothèses présentées comme acquises ?

Les 20 fiches sont au statut « à étudier » et possèdent toutes les sections Observation, Interprétation, Principe reproductible,
Recommandation et Hypothèse à tester. **Écarts trouvés** :

| Fiche | Problème | Correction |
|---|---|---|
| camera/mvt-rotation | principe « effet spirale » jamais observé | reformulé en HYPOTHÈSE non observée |
| son-voix/detecteurs-audio-limites | « temps des transitoires = fiables » alors que non vérifiés à l'écoute | reformulé : détection automatique non vérifiée |
| camera/mvt-eloignement | « ≥ 2 s » tiré du seul V133 | base explicitée |
| motion/revelation-ouverture | « dernier tiers » tiré du seul V022 | base explicitée |
| les 20 fiches | les principes ne disaient pas sur combien d'observations ils reposent | ligne « Base du principe » ajoutée + rappel qu'une observation isolée n'est pas une règle |

## 6. Segments de faible confiance

- Registre : 1 185 lignes, **toutes** avec une confiance ; 1 055 marquées « faible ».
- **Écart trouvé** : les tableaux de mouvements des fiches vidéo n'affichaient pas la confiance. Corrigé : colonne « Confiance »
  ajoutée (même règle que le registre) et confiance indiquée pour les segments « cadre fixe, sujets en mouvement ».
  Décompte dans les fiches après correction : 1 035 faibles + 20 faibles (S) = 1 055, identique au registre.

## 7. Affirmations sonores invalidées

Recherche dans les 140 fiches, le registre, les 32 fiches de bibliothèque et les deux rapports :
- « souffle/balayage », « whoosh probable », « sweep probable », « riser probable » : **0 occurrence**.
- Mentions restantes : uniquement des invalidations explicites (« aucun whoosh n'est affirmé ») ou des libellés hypothétiques
  (« variation large bande, nature non déterminée : whoosh, voix ou musique », « montée d'énergie, riser possible, non confirmé »).
- La voix : chaque fiche indique « détecteur NON VALIDÉ ». Les natures de transitoires (« impact/coup probable », « clic probable »)
  restent sous l'intitulé « Interprétation (non confirmée à l'écoute) » ; elles n'ont pas été invalidées, mais pas validées non plus.

## 8. Tests logiciels et analyses audiovisuelles

Aucun rapport, fiche ou registre n'invoque les tests logiciels (recherche « npm », « 555 », « typecheck » : les seules
correspondances sont des chiffres contenus dans des empreintes ou des tailles de fichier). Les 555 tests vérifient le **code**
de DOTENDI et le **format** des fiches de bibliothèque (en-tête, statut, licence) ; ils ne disent rien de la justesse d'un
mouvement, d'une coupe ou d'un son. La validité des analyses repose uniquement sur les mesures et les 24 vérifications visuelles.

## 9. Corrections apportées (justification)

| Fichier | Modification | Justification |
|---|---|---|
| `creatif/analyses/videos/*.md` (140) | colonne « Confiance » + confiance des segments S ; régénérées depuis les mesures brutes déjà produites (aucune nouvelle mesure) | §6 |
| `creatif/bibliotheque/*` (20 fiches) | ligne « Base du principe » ; 2 principes reformulés | §5 |
| `RAPPORT-VALIDATION-AUDIOVISUEL-2026-10-31.md` | 1 185 = 1 163 + 22 expliqué ; « 26 vérifiés » précisé ; coïncidence 1 055 signalée ; V130 ajoutée aux cadences variables | §1, §3 |
| `REGISTRE-MOUVEMENTS.md` | « 4 segments sur 24 » corrigé en « 4 des 24 vidéos » | les 24 contrôles portent sur des vidéos |

Aucune mesure, aucun verdict de vérification et aucun comptage validé n'a été modifié.

## 10. Vidéos prioritaires pour une vérification humaine approfondie

Méthode : score indicatif (0 à 4) = richesse des mouvements de confiance moyenne ou confirmés (types distincts) + densité de montage
+ storytelling (catégories VS/SC de la phase 1) + son disponible (transitoires, pulsation, dynamique). Les productions internes,
fragments et hors-sujet sont exclus (V119, V121, V063, V064, V090, V096, V097, V120, V132, V137). **Le score sert à ordonner,
pas à juger la qualité créative.**

### A. Son disponible : visionnage et écoute complets (à faire en premier)

| Rang | ID | Pourquoi | Score |
|---|---|---|---|
| 1 | [V021](videos/V021.md) | récit humoristique à personnage, 31 coupes, 40 transitoires : rythme de comédie et calage son | 2.73 |
| 2 | [V017](videos/V017.md) | storytelling rétro, 17 coupes, 34 transitoires ; segment vérifié | 2.54 |
| 3 | [V024](videos/V024.md) | rituel culturel → produit, phrase manuscrite en fondu (vérifiée), LRA 8,2 LU | 2.48 |
| 4 | [V060](videos/V060.md) | étude de cas marketing (stunt), montage très dense (59 coupes) | 3.08 |
| 5 | [V065](videos/V065.md) | film de braquage pour une offre menu, pulsation ≈ 75 BPM mesurée | 2.18 |
| 6 | [V030](videos/V030.md) | chute humoristique + typographie mot par mot (vérifiée) ; voix probable au spectrogramme | 1.71 |
| 7 | [V036](videos/V036.md) | pub cinématographique à récit (agents IA), dynamique sonore large (LRA 5,8) | 2.16 |
| 8 | [V075](videos/V075.md) | typographie serif sur vidéo, 47 transitoires, pulsation ≈ 65 BPM | 1.98 |
| 9 | [V018](videos/V018.md) | pub IA : rapprochement continu accéléré (vérifié), nappe puis pulsation au spectrogramme | 1.6 |
| 10 | [V022](videos/V022.md) | pub IA en plan fixe, structure obstacle → révélation (vérifiée de bout en bout) | 1.47 |
| 11 | [V042](videos/V042.md) | pub IA d'assemblage par mains (mesure contredite : bon cas d'école) | 0.56 |
| 12 | [V129](videos/V129.md) | motion fintech burkinabè (LigdiCash), compteur vérifié, 72 transitoires | 2.05 |
| 13 | [V041](videos/V041.md) | mascotte + enfants, univers couleur unique | 1.97 |
| 14 | [V026](videos/V026.md) | motion design argumentatif d'agence, 5 types de mouvements fiables | 2.61 |

### B. Image riche mais piste muette : récupérer l'original avec son avant écoute

| ID | Pourquoi | Score |
|---|---|---|
| [V061](videos/V061.md) | Canal+ Barber Shop : culture locale, 42 coupes (vérifiées sur 2 s) | 2 |
| [V085](videos/V085.md) | Mercedes : rapprochement lent vérifié, 43 coupes | 2.12 |
| [V049](videos/V049.md) | Alfa Romeo : orbite vérifiée, faux positif de coupe | 1 |
| [V073](videos/V073.md) | Gatorade : montage sportif dense, coupe vérifiée | 1.99 |
| [V109](videos/V109.md) | Weber Hamster : comédie de situation | 2.07 |
| [V133](videos/V133.md) | Wimbledon : éloignement vérifié, récit de supporters | 2 |
| [V074](videos/V074.md) | Gatorlyte : 44 coupes, récit chaleur → produit | 2 |
| [V117](videos/V117.md) | Sapporo : 49 coupes, nuit et néons | 2 |

Pour chaque vidéo : vérifier à vitesse réelle les mouvements du registre (direction, vitesse, nature caméra/objet), les coupes et
transitions, l'instant d'apparition du produit, et **écouter** la piste (musique, voix, effets, silences) avant toute fiche « validée ».
