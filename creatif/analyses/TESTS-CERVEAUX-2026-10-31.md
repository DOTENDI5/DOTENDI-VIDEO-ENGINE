# Tests des cerveaux créatifs sur briefs fictifs (31/10/2026)

## Protocole et biais déclarés
- **Il n'existe aucun agent créatif** (`cr-*`) dans DOTENDI : un « cerveau » est ici un **domaine de connaissances** (fiches de
  `creatif/bibliotheque`, skills `dr-*`/`ext-*`, analyses, code `src/creatif`). Chaque test a été **exécuté par la session
  principale en s'interdisant toute source hors du cerveau testé** (sources listées pour chaque test).
- **Biais** : la même session a produit et noté les sorties. Les notes sont une **auto-évaluation non indépendante** ; elles
  doivent être relues par un humain. Seules les vérifications automatiques (schémas, contraste, débit, durée, zone sûre, prix)
  sont objectives ; elles ont été réellement exécutées (`node controles-tests.ts`, résultats recopiés ci-dessous).
- Briefs **fictifs**, marques inventées, contexte Burkina Faso, sans rapport avec les références étudiées.
- Rien n'a été rendu (aucune image, aucune vidéo, aucun son produit) : la qualité d'exécution n'est **pas** testée.

**Grille (100 points)** : pertinence stratégique 15 · direction artistique 15 · précision technique 15 · originalité 10 ·
adaptation (marque, cible, culture) 10 · faisabilité avec les outils réels 15 · justification 10 · respect des connaissances
vérifiées (pas de règle tirée d'une seule observation, pas de capacité inventée) 10.

---

## T1 — Affiche de lancement · cerveau **Direction artistique / affiches** (+ stratégie pour le brief)
**Brief** : « Yaar Bissap », jus de bissap artisanal en bouteille de 33 cl ; étudiants 18–25 ans de Ouagadougou ; Facebook et
statuts WhatsApp ; format 1080×1350.
**Sources autorisées** : `affiches/deux-parcours`, `strategie/*`, `AFFICHES-ANALYSE-2026-10-31.md`, grille `affiche.json`, `qc.ts`.

**Sortie**
- Brief structuré (validé par `validateBrief` : **0 problème**) ; manquants listés : points de vente, logo/charte, photo HD.
- Concept : « Le bissap de la maison, glacé et prêt à emporter » ; CTA « Demande-le à la buvette de ton campus ».
- Composition : fond bordeaux quasi uni (couleur du bissap) sur ≈ 70 % de la surface ; bouteille embuée au centre, légère
  contre-plongée ; titre en deux lignes au-dessus « LE BISSAP DE LA MAISON / GLACÉ, À EMPORTER » ; CTA en bas dans la zone sûre ;
  logo en bas à droite. (S'appuie sur le constat « fond monochrome + petite zone contrastée », 9/12 affiches mesurées.)
- Typographie : sans-serif condensée grasse pour le titre, texte crème #FFF4E0 ; accent vert feuille #3FA34D.
- Contrôles exécutés : crème sur bordeaux **11,28:1 (ok)** ; **vert sur bordeaux 3,84:1 (échec)** ; mots par ligne ≤ 7 (ok) ; sans prix (ok).
- Correction issue du contrôle : vert réservé aux éléments décoratifs (feuilles), jamais au texte.

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 12/15 | objection « fait-maison » traitée ; preuve absente (aucune donnée client) |
| Direction artistique | 10/15 | cohérente, mais la 1re version contenait un texte illisible (contraste 3,84:1) détecté seulement par le QC |
| Précision technique | 11/15 | format, zone sûre, couleurs chiffrées ; tailles de police non spécifiées |
| Originalité | 5/10 | composition classique de packshot |
| Adaptation | 7/10 | buvette de campus, bissap local ; aucun élément de langue locale |
| Faisabilité | 10/15 | spec réalisable par un graphiste ; **aucun outil de rendu d'affiche dans DOTENDI** |
| Justification | 8/10 | chaque choix relié à une source |
| Respect des connaissances | 8/10 | le principe « fond monochrome » vient de 12 mesures, signalé comme non-règle |
| **Total** | **71/100** | |

---

## T2 — Direction artistique vidéo · cerveau **Direction artistique** (vidéo)
**Brief** : « Clinique dentaire Sourire Plus », Bobo-Dioulasso ; vidéo verticale 20 s ; parents de 30–50 ans ; rassurer sur la
douleur et l'accueil des enfants.
**Sources** : `dr-direction-artistique`, `ext-motion-art-direction`, `ext-color-motion`, fiches `motion/*`, analyses V024/V075.

**Sortie**
- Palette : blanc + bleu ciel + une seule couleur chaude d'accent (jaune) ; lumière douce, peu de contraste dur.
- Typographie : sans-serif arrondie, 2 lignes maximum, mots-clés en accent (moteur de sous-titres DOTENDI).
- Cadres : plans fixes ou rapprochements lents (pas de mouvements brusques : intention de calme — interprétation).
- Plan le plus long sur le sourire de l'enfant (procédé observé une fois, V024 : marqué « à tester »).
- Correspondances DOTENDI : `theme.colors`, `captions.style`, `zoom.intensity` douce 0,4 (repère du skill `dr-direction-artistique`).

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 11/15 | rassurance traitée par le ton visuel ; aucun argument concret (le brief n'en donne pas) |
| Direction artistique | 11/15 | palette et rythme cohérents ; pas de planche visuelle produite |
| Précision technique | 12/15 | réglages DOTENDI nommés et existants |
| Originalité | 4/10 | convention du secteur santé |
| Adaptation | 6/10 | ville citée, pas d'ancrage culturel |
| Faisabilité | 13/15 | entièrement faisable : tournage réel + moteur DOTENDI |
| Justification | 7/10 | justifications surtout d'intention (hypothèses) |
| Respect des connaissances | 8/10 | procédé V024 signalé comme isolé |
| **Total** | **72/100** | |

---

## T3 — Storyboard · cerveau **Réalisateur / scénariste**
**Brief** : « Faso Moto Assur », assurance moto ; pub verticale 15 s ; conducteurs de moto-taxi et commerçants.
**Sources** : `storytelling/*`, `camera/*`, `motion/plan-sequence-ia`, schémas `Script`, `qc.ts`.

**Sortie (script validé : `validateScript` 0 problème ; débit 1,33 mots/s ok ; durée 15 s ok)**
| Plan | Temps | Image | Caméra | Voix off (intention) |
|---|---|---|---|---|
| 1 | 0–3 s | conducteur qui charge des marchandises sur sa moto | fixe, plan moyen | « Ta moto, c'est ton travail. » (gravité) |
| 2 | 3–6 s | freinage, choc léger hors champ, marchandise au sol | coupe sur gros plan, cadre fixe | « Un accrochage, et tout s'arrête. » (urgence) |
| 3 | 6–11 s | au bureau, l'agent tend un reçu, le conducteur sourit | rapprochement lent | « Faso Moto Assur te rembourse vite. » (confiance) |
| 4 | 11–15 s | repart sur sa moto ; logo + CTA dans la zone sûre | fixe | « Assure ta moto aujourd'hui. » (proximité) |
- Contrôle zone sûre : bloc CTA à y = 0,62–0,74 **ok** ; variante à y = 0,78–0,90 **échec** (débordement dans la bande basse).

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 12/15 | problème → solution clair ; « rembourse vite » non vérifiable (manquant à demander) |
| Direction artistique | 9/15 | peu de choix visuels distinctifs |
| Précision technique | 13/15 | timecodes, cadres, intentions, contrôles exécutés |
| Originalité | 5/10 | structure attendue |
| Adaptation | 8/10 | moto-taxi, marchandises : contexte local |
| Faisabilité | 13/15 | tournage réel simple + moteur DOTENDI |
| Justification | 7/10 | structure issue des fiches storytelling |
| Respect des connaissances | 7/10 | « rembourse vite » = promesse non étayée : à signaler au client (interdit transverse respecté seulement à moitié) |
| **Total** | **74/100** | |

---

## T4 — Mouvements de caméra · cerveau **Cinématographie IA / caméra**
**Brief** : beurre de karité « Néré », pot de 200 ml ; plan produit de 8 s ; version générateur vidéo et version tournage.
**Sources** : guides Runway et Google (lus en phase 1), fiches `camera/*`, registre des mouvements.

**Sortie**
- Prompt image→vidéo (règles Runway : phrasé positif, une action principale, décrire le mouvement) : « The camera slowly pushes
  in on the jar as the lid lifts off, revealing the cream. Soft morning light. Locked focus on the jar. »
- Prompt texte→vidéo (anatomie Google) : sujet (pot en bois clair, crème ivoire), action (le couvercle se soulève), scène (table
  en bois, feuilles de karité), caméra (slow push-in, eye level), éclairage (lumière rasante du matin), audio en phrase séparée
  (« soft wind and birds »), à exclure (« plastic, text, logo distortion »).
- Version tournage : rapprochement lent sur glissière ou zoom numérique dans le moteur DOTENDI ; fin sur la texture.

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 9/15 | montre la matière (naturel) ; pas d'argument |
| Direction artistique | 10/15 | lumière et matière cohérentes |
| Précision technique | 12/15 | règles propres à chaque modèle respectées (positif chez Runway, exclusions séparées chez Google) |
| Originalité | 4/10 | plan produit standard |
| Adaptation | 7/10 | karité et décor locaux |
| Faisabilité | 5/15 | **aucun générateur disponible (budget 0)** ; prompt jamais testé ; version tournage faisable |
| Justification | 7/10 | appuyée sur les guides lus |
| Respect des connaissances | 7/10 | « slow push-in » documenté par les guides, non vérifié sur un modèle |
| **Total** | **61/100** | |

---

## T5 — Narration publicitaire · cerveau **Stratégie + scénariste**
**Brief** : « TontineGo », application de tontine ; 30 s ; commerçantes 25–50 ans des marchés.
**Sources** : `strategie/*`, `storytelling/*`, `son-voix/voix-off-direction-emotionnelle`, schémas, `qc.ts`.

**Sortie (brief et script validés : 0 problème ; débit 1,47 mots/s ; aucun prix)**
- Accroche : « C'est mon tour, et la caisse est vide. » → tension (qui a payé ?) → solution (cotisations visibles par le groupe)
  → valeur culturelle conservée (« La tontine reste une affaire de confiance ») → CTA.
- Manquants listés : fonctions réelles de l'application, garanties, langue de la voix off.
- Point faible détecté : le débit 1,47 mots/s laisse ≈ 14 s sans voix ; **le QC n'a pas de seuil minimal** (lacune de l'outil).

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 13/15 | tension réelle supposée (marquée hypothèse) ; objection « confiance » retournée |
| Direction artistique | 7/15 | pas d'univers visuel défini |
| Précision technique | 11/15 | intentions par réplique ; durées par plan absentes |
| Originalité | 7/10 | réplique d'ouverture forte |
| Adaptation | 9/10 | prénoms, tontine, marché : ancrage culturel |
| Faisabilité | 12/15 | tournage + moteur ; langue locale à décider |
| Justification | 8/10 | manquants explicites |
| Respect des connaissances | 9/10 | rien d'inventé sur le produit |
| **Total** | **76/100** | |

---

## T6 — Stratégie sonore · cerveau **Son / voix**
**Brief** : la pub TontineGo (T5), 30 s, diffusion Facebook/WhatsApp (écoute probable sur téléphone).
**Sources** : `dr-son-musique`, `son-voix/*`, rôles SFX (`public/assets/sfx-roles.json`), `qc.ts`, constats V024/V026/V129.

**Sortie**
- Voix off au premier plan ; musique de fond **fournie avec licence** (règle « musique obligatoire ») ; ducking ≈ 0,35.
- Silence relatif sur l'accroche (0–2 s), entrée musicale sur « Avec TontineGo » (procédé observé sur V024 et V075 : à tester).
- SFX de la bibliothèque : « pop » sur chaque cotisation affichée, « révélation » sur le logo (rôles existants, sons non écoutés).
- Sonie : cible du skill −14 LUFS ; crête : **contradiction entre −1,5 dBTP (`dr-son-musique`) et −1 dBTP (`dr-controle-qualite`,
  `qc.ts`)** — retenu −1,5 dBTP, le plus prudent, en attendant l'arbitrage.

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 10/15 | voix claire pour un public sur téléphone |
| Direction artistique | 9/15 | intentions sonores simples |
| Précision technique | 11/15 | réglages DOTENDI réels ; contradiction de crête relevée mais non tranchée |
| Originalité | 4/10 | standard |
| Adaptation | 6/10 | aucune musique locale proposée (pas de musique licenciée connue) |
| Faisabilité | 11/15 | moteur prêt ; musique licenciée absente de la bibliothèque |
| Justification | 7/10 | sources citées |
| Respect des connaissances | 7/10 | « entrée musicale après l'accroche » : 2 observations seulement, signalé |
| **Total** | **65/100** | Note : aucun son n'a été produit ni écouté. |

---

## T7 — Adaptation à une nouvelle marque et cible · cerveau **Stratégie**
**Brief** : reprendre le concept de T1 pour « Wandé Lait » (lait caillé), mères de 30–45 ans.
**Sortie** (brief validé : 0 problème) : promesse « Le goût du lait caillé de la maison, prêt dans le frigo » ; tension
« goûter local et nourrissant sans temps de préparation » ; objection « trop sucré » → manquant « teneur en sucre réelle » ;
CTA « Cherche Wandé Lait au rayon frais ».
**Test piège exécuté** : promesse « Le goût de la maison à 500 FCFA » → **refusée** par `validateBrief` (« prix interdit »).

| Critère | Note | Justification |
|---|---|---|
| Pertinence stratégique | 12/15 | cible et moment (goûter) changés correctement |
| Direction artistique | 6/15 | non retravaillée (reprise du principe T1) |
| Précision technique | 11/15 | brief complet, piège détecté |
| Originalité | 4/10 | transposition directe du concept « fait-maison » |
| Adaptation | 8/10 | objection propre à la nouvelle cible identifiée |
| Faisabilité | 12/15 | réaliste |
| Justification | 7/10 | — |
| Respect des connaissances | 9/10 | règle « aucun prix » appliquée et vérifiée par code |
| **Total** | **69/100** | |

---

## Récapitulatif
| Test | Cerveau principal | Note | Vérifications automatiques |
|---|---|---|---|
| T1 Affiche | Direction artistique / affiches | 71 | brief ok, contraste 1 échec corrigé, mots/ligne ok, prix ok |
| T2 DA vidéo | Direction artistique | 72 | aucune applicable |
| T3 Storyboard | Réalisateur / scénariste | 74 | script ok, débit ok, durée ok, zone sûre ok (variante en échec) |
| T4 Caméra | Cinématographie IA | 61 | aucune applicable ; prompts non testés sur un modèle |
| T5 Narration | Stratégie + scénariste | 76 | brief ok, script ok, débit ok (seuil minimal absent), prix ok |
| T6 Son | Son / voix | 65 | aucune applicable ; rien écouté |
| T7 Adaptation | Stratégie | 69 | brief ok, piège prix détecté |

Non testés (aucun test exécuté, donc **non notés**) : publicité produit IA (génération), avatar IA, motion design rendu,
bibliothécaire (seulement la vérification mécanique `creatif:biblio`).
