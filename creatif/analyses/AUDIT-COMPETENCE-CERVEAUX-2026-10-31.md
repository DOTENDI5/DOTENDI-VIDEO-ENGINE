# Audit de compétence des cerveaux créatifs DOTENDI (31/10/2026)

Pièces jointes : `TESTS-CERVEAUX-2026-10-31.md` (7 tests notés), `AFFICHES-ANALYSE-2026-10-31.md`, fiches `creatives/V*.md` (14).
Aucun agent créé, aucune orchestration lancée, aucun pipeline modifié, aucun fichier supprimé, aucune source modifiée.

## 0. Constat principal
**Aucun « cerveau créatif » n'existe aujourd'hui sous forme d'agent.** Les 7 agents de `.claude/agents/` (`dotendi-*`) servent à
maintenir le **logiciel de montage**. Les « cerveaux » de Notion (stratégie, DA, motion, réalisateur IA, produit IA, avatar,
rédacteur, contrôle qualité, bibliothécaire) n'existent que comme **domaines de connaissances** répartis entre :
32 fiches `creatif/bibliotheque` (9 validées, 23 à étudier), 4 grilles QC, le code `src/creatif` (schémas, QC, journal, accès),
30 skills (`dr-*`, `ext-*`, `asset-intelligence`), les analyses `creatif/analyses/`. Les tests ont donc évalué ces connaissances
appliquées par la session principale, pas des agents autonomes.

## 1. Transcriptions (14 vidéos)
| Statut | Vidéos |
|---|---|
| Parole détectée | V024, V036, V065 (horodatage incertain), V026 et V129 (cohérence élevée avec l'image), V017, V041, V021, V060, V030 (2 passes) |
| Absence de parole détectée | V018, V022, V075 |
| Transcription incertaine | V042 (deux passes contradictoires : chant possible) |
| Hallucination probable | V042 passe 1 (crédit coréen inventé), V021 fin (« Sottotitoli… Amara.org ») |
Anomalies vérifiées : **V030** — la 2e passe sur 4,5–13,5 s retrouve « Jesus, those are good hair. Thanks. » : les répliques
sous-titrées existent, la 1re passe les avait manquées. **V042** — non résolue sans écoute humaine.
Corrections d'identification issues des transcriptions : V017 = barre protéinée (pas un pot) ; V041 = application « Goom » de
réservation d'activités pour enfants. **Aucune piste n'a été écoutée par un humain ou par moi.**

## 2. Inventaire des cerveaux

| Cerveau | Sources | Connaissances vérifiées | Méthodes disponibles | Lacunes | Contradictions / généralisations |
|---|---|---|---|---|---|
| **Stratégie créative** | Notion (décisions), fiches `strategie/*` (3 validées), schéma `Brief` | règles transverses (objectif avant demande ; fait/hypothèse/manquant ; aucun prix) **appliquées par du code** | brief structuré + validation automatique | aucun corpus d'audience ou de FAQ (Notion §6 non construit) | — |
| **Direction artistique / affiches** | `deux-parcours`, analyse de 8+12 affiches, grille `affiche`, `dr-direction-artistique`, `ext-color-motion` | correspondance profil → réglages DOTENDI (vidéo) ; mesures de couleurs sur 12 affiches | contrôle de contraste, mots par ligne, zone sûre | **aucun outil de rendu d'affiche** ; contraste texte/fond jamais mesuré sur les références ; 83 affiches seulement vues en vignette | **jaune de marque** : `#E8C547` (profil client, skills) contre `#FFD23F` (`src/motion/schema.ts`) |
| **Motion design** | moteur DOTENDI (scènes, sous-titres, zooms), skills `ext-motion-*`, `dr-motion-inserts`, fiches `motion/*`, V026, V129 | scènes réellement codées (titre, motCle, chiffre, etapes, carte, signatures) ; procédés observés image par image (compteur V129, mot par mot V030) | production locale, sans coût | 1 seul preset de la bibliothèque `/motion` exécutable ; cartes animées, lignes convergentes, triptyque **non confirmés** dans le moteur | fiche `competences-declarees` (« 1 seul preset ») vs nombreuses scènes du moteur de montage : deux périmètres à distinguer |
| **Réalisateur / cinématographie IA** | guides Runway et Google (lus en entier), 8 fiches `camera/*`, registre (1 185 segments, 26 en plages vérifiées) | vocabulaire caméra et règles de prompt **par modèle** documentés | gabarits de prompts, découpage | **aucun générateur vidéo** ; aucun prompt testé ; mesure automatique trompée par les objets (4 contradictions sur 24) | « rapprochement lent 5–15 %/s » tiré de 3 vidéos |
| **Publicité produit IA** | fiches `motion/objets-*`, `revelation-ouverture`, 17 pubs IA (série samjhoyaarai) | procédés observés (révélation, assemblage, plan continu) | aucune exécutable | **aucun générateur** ; fidélité produit non contrôlable | « plan continu » mesuré sur une seule série d'un seul créateur |
| **Avatar IA** | 1 fiche (`divulgation-et-consentement`), grille `avatar` | règles éthiques (consentement, divulgation) | aucune | **0 référence vidéo d'avatar** ; aucun outil ; droit burkinabè non vérifié | — |
| **Concepteur-rédacteur / scénariste** | fiches `storytelling/*`, `voix-off-direction-emotionnelle`, schéma `Script`, 14 fiches créatives | structures observées (obstacle → révélation, gag → produit, argumentaire en chaîne) ; transcriptions de 11 vidéos | script structuré + validation (intentions, prix, durée, débit) | aucun corpus d'histoires locales ; débit sans seuil minimal | principes tirés souvent d'1 ou 2 vidéos (marqués « à tester ») |
| **Son / voix** | `dr-son-musique`, rôles SFX du moteur, fiches `son-voix/*`, 70 pistes mesurées, 14 spectrogrammes | mesures fiables (sonie, crêtes, silences) ; rôles SFX codés dans le moteur | réglages DOTENDI, script `studio-sfx-verif` | **aucune écoute** possible ; classifieurs whoosh/voix invalidés ; pas de musique licenciée confirmée | **crête : −1,5 dBTP (`dr-son-musique`) vs −1 dBTP (`dr-controle-qualite`, `qc.ts`, fiche `mesures-sonie-references`)** ; `dr-skills-externes` dit « ne pas appliquer −14 LUFS » alors que la cible DOTENDI est aussi −14 LUFS |
| **Contrôle qualité créatif** | `qc.ts`, 4 grilles, `dr-controle-qualite`, `ext-review-loop` | contrôles déterministes **exécutés** dans les tests (ont détecté 1 contraste insuffisant, 1 zone sûre, 1 prix) | décision « à valider par un humain » | seuils provisoires (note 7, 2,8 mots/s, 7 mots/ligne) ; **pas de seuil de débit minimal** ; grilles jamais appliquées à une vraie production | nombre de corrections incluses 1 (cahier motion) vs 2 (contrat) |
| **Bibliothécaire** | `scripts/creatif-biblio.ts`, `bibliotheque.ts`, `acces.json` | vérification mécanique : 32 fiches, 0 problème | consultation filtrée par agent, refus par défaut | accès non verrouillé pour l'outil Read ; corpus petit (32 fiches) | — |

## 3. Résultats des tests (détail dans `TESTS-CERVEAUX-2026-10-31.md`)
| Cerveau | Tests | Note | Capacités démontrées | Faiblesses constatées |
|---|---|---|---|---|
| Stratégie | T1 (brief), T5, T7 | 71 / 76 / 69 | briefs complets, manquants explicites, prix refusé par le code (piège T7) | pas de données d'audience ; originalité limitée en adaptation |
| Direction artistique | T1, T2 | 71 / 72 | specs cohérentes reliées aux réglages réels | 1re proposition d'affiche avec un texte à 3,84:1 (détecté par le QC, pas par la DA) ; aucun rendu |
| Réalisateur / scénariste | T3, T5 | 74 / 76 | storyboards minutés, intentions de voix, contrôles réussis | DA visuelle pauvre ; une promesse non étayée (« rembourse vite ») |
| Cinématographie IA | T4 | 61 | prompts conformes aux règles de chaque guide | jamais testés sur un modèle ; aucun générateur |
| Son / voix | T6 | 65 | plan sonore relié aux réglages du moteur | contradiction de crête non arbitrée ; rien d'écouté |
| Contrôle qualité | (appliqué dans T1, T3, T5, T7) | non noté séparément | 4 détections réelles | pas de seuil minimal de débit |
| Produit IA, Avatar, Motion rendu, Bibliothécaire | — | **non notés (non testés)** | — | — |

Rappel : notes = auto-évaluation de la session qui a produit les sorties ; à faire relire.

## 4. Classement
| Cerveau | Niveau | Justification |
|---|---|---|
| Stratégie créative | **Opérationnel sous supervision** | 3 tests ≥ 69, validation automatique effective ; manque de données d'audience |
| Concepteur-rédacteur / scénariste | **Opérationnel sous supervision** | 2 tests ≥ 74, scripts validés par le code |
| Contrôle qualité créatif | **Opérationnel sous supervision** | contrôles déterministes efficaces dans les tests ; seuils provisoires |
| Son / voix | **Fonctionnel mais incomplet** | 65 ; contradiction de crête ; aucune écoute ; pas de musique licenciée |
| Direction artistique / affiches | **Fonctionnel mais incomplet** | 71–72 ; aucun outil de rendu d'affiche ; erreur de contraste en 1re intention |
| Motion design | **Fonctionnel mais incomplet** | moteur existant, mais non testé dans cet audit (aucun rendu) |
| Réalisateur / cinématographie IA | **Fonctionnel mais incomplet** | 61 ; prompts non testables sans générateur |
| Bibliothécaire | **Fonctionnel mais incomplet** | mécanique vérifiée, corpus petit, accès non verrouillé |
| Publicité produit IA | **Non opérationnel** | aucun outil de génération |
| Avatar IA | **Non opérationnel** | aucune référence, aucun outil |
Aucun cerveau n'est « validé sur les cas testés » : aucun test n'a été produit en image/son ni jugé par un humain.

## 5. Corrections indispensables (avant production client)
1. **Arbitrer** la crête (−1 ou −1,5 dBTP) et aligner `dr-son-musique`, `dr-controle-qualite`, `qc.ts` et la fiche sonie ;
   reformuler `dr-skills-externes` sur −14 LUFS.
2. **Arbitrer** le jaune de marque DR STUDIO (`#E8C547` vs `#FFD23F`) et aligner `src/motion/schema.ts` ou le profil.
3. Ajouter un **seuil de débit minimal** (ou une alerte « trop de temps sans voix ») au QC, après mesure sur des productions réelles.
4. Fixer le nombre de **corrections incluses** par type de prestation (1 ou 2).
5. Faire **écouter** les 14 vidéos prioritaires par un humain et compléter les sections son (V042 en premier).
6. Faire relire les 7 tests par un humain (notes non indépendantes).

## 6. Utilisables en production client sous supervision
- **Stratégie + rédacteur + contrôle qualité**, pour : qualification du brief, script et storyboard de motion design ou de vidéo
  tournée, contrôles automatiques. Supervision : validation humaine de chaque brief, script et livrable (règle Notion).
- **Motion design dans le moteur DOTENDI** pour des formats typographiques/explicatifs **déjà produits par DR STUDIO** — à
  confirmer par un test de rendu (non fait ici).
- Pas en production : affiches (pas d'outil de rendu), vidéo produit IA, avatar IA.

## 7. Prochaine étape technique (après validation de cet audit)
Exécuter un **test de bout en bout réel** sur un brief fictif : brief → script → plan motion → **rendu MP4 dans le moteur
DOTENDI** (scènes existantes) → contrôles QC (`qc.ts` + `dr-controle-qualite`) → écoute et revue humaine notée sur la grille
`motion`. Ce test donnera la première preuve d'exécution, et permettra de décider de créer les agents `cr-stratege`,
`cr-scenariste` et `cr-controle-creatif` (phase 2 de la proposition initiale).
