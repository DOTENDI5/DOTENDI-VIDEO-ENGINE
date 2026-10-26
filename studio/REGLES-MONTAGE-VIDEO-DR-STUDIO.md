# Règles de montage vidéo automatique — DR STUDIO (document maître)

Version du 25/10/2026. Ce document rassemble les règles de montage ; il **ne remplace pas** la procédure
(`studio/PROCEDURE-STANDARD.md`), le point d'entrée (`studio/DR_STUDIO_VIDEO_SYSTEM.md`) ni les skills `dr-*`.

**Statut de chaque règle** (indiqué entre crochets) :
- **[CONFIRMÉE]** : demandée ou validée explicitement par l'utilisateur (date de la demande indiquée).
- **[TECHNIQUE]** : imposée par le moteur tel qu'il est codé (fichier et valeur cités ; « implémenté » = existe dans le code).
- **[PROPOSITION]** : repère proposé par Claude ou constaté sur une seule vidéo — **à valider**, jamais à appliquer comme une règle établie.

Sources internes : `CLAUDE.md`, `AGENTS.md`, `studio/DR_STUDIO_VIDEO_SYSTEM.md`, `studio/PROCEDURE-STANDARD.md`,
`studio/NOUVELLE-MISSION.md`, `studio/prompts-motion/CATALOGUE.md`, `studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md`,
`studio/inventaire/INVENTAIRE-RESSOURCES.md`, `studio/clients/dr-studio/profil.json`, `docs/AUDIT-SYSTEME-PRODUCTION-2026-10-23.md`,
`docs/STABILITE-ET-CHECKLIST-2026-10-21.md`, `workspace/productions/2026-10-24-dr-studio-video-24/rapport-qc.md` (local, non versionné),
code : `src/editor/*.ts`, `src/library/sfx-roles.ts`, `src/remotion/AutoEdit/*.tsx`.

---

## 1. Objectif éditorial et positionnement
- [CONFIRMÉE 22/10] Le montage vise le résultat d'un monteur expert, dans le style des vidéos de référence
  EXEMPLE et EXEMPLE 02 (fichiers fournis le 22/10, **introuvables** dans `Downloads` au 25/10).
- [CONFIRMÉE 25/10] La voix porte le message ; le motion design illustre ; le sound design renforce les événements.
- [CONFIRMÉE 23/10] Rendu professionnel, très lisible sur téléphone, sans surcharge ni effets bon marché.
- [CONFIRMÉE 20/10] Traitement local : aucune vidéo client envoyée à un service distant (`CLAUDE.md`, skill `dotendi-commun`).

## 2. Brief obligatoire avant montage
- [CONFIRMÉE 23/10] Une production charge **un seul** profil client (`studio/clients/<slug>/profil.json`) ; aucune règle
  d'un autre client n'est réutilisée. Modèle : `studio/clients/_MODELE/` ; brief : `studio/modeles/BRIEF.md`.
- [TECHNIQUE] Le profil est validé par `node --no-warnings scripts/studio-paquet.ts <slug>` (refuse champs manquants,
  médias, chemins absolus, statut « approuve » sans approbation datée).
- [CONFIRMÉE 23/10] Ne jamais compléter un brief par supposition : écrire « inconnu » ou « à confirmer ».
- Contenu minimal (`studio/PROCEDURE-STANDARD.md` étape 1) : message unique, public, action attendue, durée cible,
  plateforme et format, rushes, musique, noms propres à bien transcrire.

## 3. Structure narrative
- [CONFIRMÉE 25/10] Trois temps éditoriaux de planification : **après le hook**, **développement**, **conclusion / CTA**
  (`studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md` § 2). Ce n'est **pas** une obligation de remplir chaque zone.
- [CONFIRMÉE 25/10] Le premier insert se place **en général** dans les 3ᵉ ou 4ᵉ phrases, quand le hook a installé le sujet.
- [CONFIRMÉE 23/10] Le hook reste porté par le visage ; pas de zoom ou d'effet qui affaiblit l'accroche.
- [CONFIRMÉE 25/10] Ne pas transformer automatiquement toute conclusion en animation de logo si le message en souffre.
- [PROPOSITION] Rétention : une relance visuelle ou sonore dans chaque longue portion du développement, seulement si une
  idée concrète le justifie (aucun seuil de durée n'est établi).

## 4. Transcription
- [CONFIRMÉE 24/10] Le texte peut être corrigé avant le montage final ; horodatages et identifiants de mots sont préservés.
- [CONFIRMÉE 24/10] Les passages douteux sont **signalés**, jamais corrigés en silence ; une correction est notée au
  journal et confirmée par l'utilisateur (ex. VIDEO 24 : 3 corrections confirmées le 24/10 — cas particulier, pas une règle).
- [TECHNIQUE] whisper.cpp tourne avec `-ojf` ; confiance d'un mot = moyenne des probabilités de ses tokens ; seuil
  « à vérifier » `DOUBTFUL_CONFIDENCE = 0.6` (`src/editor/transcript.ts`, mesuré sur un seul extrait de 6 s) ; un mot
  corrigé ou confirmé passe à 1 et n'est plus signalé. Le plan liste les passages à vérifier.
- [TECHNIQUE] Mode Précis recommandé pour une livraison client (`studio/PROCEDURE-STANDARD.md` étape 3) ; champ
  « Noms propres à reconnaître » à remplir.
- [CONFIRMÉE 24/10] Ne jamais couper un nom, un sigle ou une expression indissociable entre deux pages de sous-titres.

## 5. Découpage, rythme, respirations
- [TECHNIQUE] Modes de silence (`src/editor/silence.ts`) : « prudent » par défaut (seuil −38 dB, silence ≥ 0,7 s,
  marges 0,18 / 0,28 s, segment conservé ≥ 0,5 s), « dynamique », ou « personnalisé ».
- [PROPOSITION] Réglage utilisé pour VIDEO 16 et VIDEO 24 (débit rapide) : personnalisé, silence ≥ 0,28 s, marges
  0,07 / 0,1 s, segment ≥ 0,5 s. Sur VIDEO 24, aucune pause ≥ 0,28 s → aucune coupe : c'est normal, pas un défaut.
- [PROPOSITION — procédure] Pas de coupe qui mange une fin de mot ; vérifier dans la timeline, restaurer à la main si besoin.
- [TECHNIQUE] Phrases = ponctuation finale, pause ≥ 0,3 s (`SENTENCE_PAUSE_SEC`), ou majuscule **seulement** si Whisper
  n'a presque pas ponctué (`src/editor/sentences.ts`).

## 6. Facecam : cadrage et zooms
- [CONFIRMÉE 23/10–24/10] Zooms motivés par le discours, fluides ; le zoom suit une phrase ou une intention complète ;
  jamais de retour brusque au cadrage normal au milieu d'une phrase ; visage jamais coupé.
- [TECHNIQUE] Un zoom sur mot-clé tient jusqu'à la fin de **sa** phrase ou jusqu'à la coupe suivante, au plus
  `MAX_KEYWORD_HOLD_SEC = 6` s ; entrées « punchline » et « rapideIn » en 0,45 s, retours en 0,8 s, courbe sans à-coup
  (`src/editor/zoom.ts`). Mesuré sur VIDEO 16 : vitesse max 1,5 % d'échelle par image (avant : 2,1 %).
- [TECHNIQUE] Cadrage sur le visage détecté si `zoom.faceMode = "auto"` ; échelle plafonnée pour garder front et menton.
- [TECHNIQUE] Alternance de cadrage aux coupes (`zoom.alternateOnCuts`) pour masquer les jump cuts.
- [PROPOSITION] Intensité « moyenne » (0,7) pour DR STUDIO (profil brouillon).

## 7. Sous-titres
- [CONFIRMÉE 22/10] Suivre le style des vidéos de référence EXEMPLE et EXEMPLE 02.
- [PROPOSITION — analyse de Claude du 22/10, appliquée à VIDEO 16 et 24] Lecture de ces références : 2 à 3 mots par page,
  mot clé très grand et coloré, mot en italique qui chevauche ; petits mots en Cormorant Garamond, mot clé en Cinzel, or.
- [TECHNIQUE] Style `editorial` (`src/remotion/AutoEdit/EditorialCaption.tsx`) : chaque mot apparaît quand il est
  prononcé, le mot en cours est éclairé, le mot clé s'illumine pendant qu'il est dit, sortie de page en 0,14 s ; taille
  ajustée à la largeur utile ; zone sûre verticale haut 10 %, bas 20 %, côtés 6 % / 12 % (`SAFE_ZONES`, `src/editor/captions.ts`).
- [TECHNIQUE] Sous-titres masqués pendant les scènes signature (le texte y est déjà mis en scène).
- [TECHNIQUE] Expressions indissociables : sigle + nom (« DR Studio »), nombre + unité, petit mot + mot suivant,
  expressions du projet (`captions.keepTogether`).
- [CONFIRMÉE 23/10] Émojis : facultatifs par profil, pertinents, avec modération (« pas un émoji à chaque phrase »),
  remplacement si le glyphe n'est pas disponible.
- [TECHNIQUE] Émojis : bibliothèque fermée de 26 émojis liés à des mots de sens (`src/editor/emoji.ts`), seulement sur un
  mot mis en évidence, plafond par minute et écart minimal réglables, jamais deux fois le même de suite ; omis si non
  dessinable. Désactivés par défaut ; activés pour DR STUDIO : non (profil brouillon).
- [PROPOSITION] Taille 100 px (choisie pour VIDEO 24 parce que 86 px était trop petit sur les images de contrôle) ;
  position verticale 0,64 (profil brouillon). À confirmer sur téléphone réel.

## 8. Motion design
- [CONFIRMÉE 23/10] Inserts tirés de Prompt Motion, choisis par le **sens** du discours, jamais par le numéro ou le
  titre du prompt ; pas de vidéo stock générique à la place d'un insert ; « aucun prompt adapté » est une réponse valable.
- [CONFIRMÉE 25/10] Variété, lisibilité, cohérence avec la direction artistique ; inserts répartis (pas tous au début ni
  à la fin) ; pas d'inserts successifs trop rapprochés ; facecam dominante.
- [CONFIRMÉE 24/10–25/10] Un tiers de la durée en inserts est un **seuil d'alerte**, pas un plafond.
- [TECHNIQUE] Alerte au-delà de `INSERT_SHARE_ALERT = 1/3` ; alerte si moins de `MIN_FACECAM_BETWEEN_INSERTS_SEC = 1.5` s
  de facecam entre deux inserts ; alerte si une scène reçoit plus d'éléments qu'elle n'en affiche (`src/editor/scenes.ts`).
- [TECHNIQUE] Familles réelles des 22 prompts : 6 (A showreel à morphing, B galerie 3D, C sting keynote, D film à objet
  conducteur, E survol de landing page, F film keynote 2D) — `scripts/studio-prompts-familles.ts`, `CATALOGUE.md`.
- Scènes **implémentées** (panneau Scènes) : `titre`, `motCle`, `phrase`, `chiffre`, `etapes` (énumération synchronisée),
  `carte`, `nom`, scènes signature `murCartes` (1 à 6 cartes), `pageProfil` (textes propres à VIDEO 16), `manifeste`,
  `chrono`, `filConducteur` (prompt 8), `logoFin` (prompts 8 + 20), `depart` (prompt 20).
  **Validées par un rendu réel** : `murCartes`, `pageProfil`, `manifeste`, `chrono` (VIDEO 16) ; `filConducteur`,
  `logoFin`, `depart` (VIDEO 24 v3) — chacune sur une seule vidéo.
- **Souhaité, non implémenté** : interface réelle reconstruite, curseur, WebGL, 60 i/s, scène de morphing dans le
  montage, scène « remise à zéro » (passage S06 de VIDEO 24).
- [PROPOSITION] Repères de l'instruction de sélection : insert de 2 à 7 s, au moins ~4 s de facecam entre deux inserts
  (le moteur n'alerte qu'en dessous de 1,5 s : écart à trancher, voir § 17).

## 9. B-rolls et inserts vidéo
- [CONFIRMÉE 23/10] Chaque insert illustre une idée précise ; ne jamais remplacer un insert motion par du stock générique.
- [TECHNIQUE] 5 B-rolls Mixkit disponibles (licence « à vérifier », `INVENTAIRE-RESSOURCES.md`) ; un B-roll recouvert par
  une scène est signalé.
- [PROPOSITION] Un B-roll n'est utilisé que si sa licence est confirmée et s'il correspond au propos exact.

## 10. Sound design
- [CONFIRMÉE 23/10] SFX nets, synchronisés, sans couvrir la voix ; ne pas remplacer les sons existants sans validation.
- [CONFIRMÉE 25/10] Déclencher sur des événements visuels réels ; choisir par fonction et caractère ; varier ; fondus
  contre les clics ; ambiance seulement si elle renforce la scène ; vérifier pics, sonie et synchronisation après export.
- [TECHNIQUE, implémenté] Catalogue des rôles `public/assets/sfx-roles.json` (régénéré par
  `scripts/build-sfx-roles.ts`, table `ROLE_RULES` de `src/library/sfx-roles.ts`) : 20 sons classés, 9 exclus avec
  raison ; gain qui ramène la crête à −3 dBFS (borne +26 dB) ; transitoire du fichier placé sur l'événement visuel ;
  durée utile et fondu de sortie ; à rôle égal, le fichier demandant le moins de gain d'abord ; rotation (jamais deux
  fois le même fichier de suite si la catégorie en a deux).
- [TECHNIQUE, implémenté] Événements : entrée d'insert, chaque élément d'une scène, départ, retour à la facecam, zoom
  visible (swoosh + impact, un impact au plus toutes les `IMPACT_ON_ZOOM_MIN_GAP_SEC = 8` s), carte finale (riser qui
  aboutit sur la révélation du logo à 0,55 s, puis accent) ; aucun son pour un zoom caché sous une scène ; nappe
  d'ambiance optionnelle (`sfx.ambianceUnderScenes`, désactivée par défaut). Niveaux par rôle : `SFX_LEVELS`
  (`src/editor/sfx.ts`).
- [TECHNIQUE] Vérification sans écoute : `node --no-warnings scripts/studio-sfx-verif.ts <id> "<MP4>"` (présence par
  corrélation, décalage, niveau par rapport à la voix). VIDEO 24 v3 : 12/24 SFX nettement présents, synchro médiane −3 ms.
- [PROPOSITION] Niveau visé : crête des accents 5 à 8 dB au-dessus du niveau RMS de la voix, pops 3 à 5 dB (repère
  utilisé pour régler `SFX_LEVELS` sur VIDEO 24, non validé à l'écoute).
- **Limites** : sons classés d'après leur nom et leurs mesures, **jamais écoutés par Claude** ; un seul vrai fichier
  d'impact (faible, licence inconnue) ; clics d'interface et révélation du logo encore faiblement détectés sur VIDEO 24.

## 11. Musique
- [CONFIRMÉE 23/10] Musique de fond **obligatoire** dans le montage final quand une musique autorisée est disponible ;
  voix parfaitement intelligible ; ducking, fondus ; ne jamais inventer un fichier ; signaler si aucune musique autorisée.
- [TECHNIQUE] Défauts : volume 0,22, fondus 1 / 1,5 s, ducking à 0,35 (attaque 0,15 s, relâche 0,4 s), baisse sur les
  moments forts (`src/editor/presets.ts`) ; le plan avertit si aucune musique n'est prévue.
- [TECHNIQUE] Une seule piste mixée à l'export (pas de pistes séparées).
- [PROPOSITION] Volume 0,16 utilisé pour VIDEO 16 et VIDEO 24 (« Driving Ambition », bibliothèque DR STUDIO, licence
  Mixkit **non confirmée**).

## 12. Identité DR STUDIO
- [CONFIRMÉE 22/10] Bleu nuit et jaune / or ; polices **Cinzel** et **Cormorant Garamond** ; logo : monogramme DR.
- [TECHNIQUE / profil brouillon] Valeurs : fond `#0A1F44`, texte `#FFFFFF`, accent `#E8C547`, secondaire `#9AA3B2` ;
  titres Cinzel, texte Cormorant Garamond ; logo `dr-studio-monogramme-or.svg` (`studio/clients/dr-studio/profil.json`,
  statut **brouillon**, non approuvé).
- [PROPOSITION — utilisé pour VIDEO 24] Le monogramme peut clore la vidéo quand le message porte sur la marque (carte `logoFin`).

## 13. Export
- [TECHNIQUE] Défauts : vertical 1080×1920, 30 i/s (`src/editor/presets.ts`) ; H.264 + AAC (encodage AAC par FFmpeg :
  corrige le décalage de 43 ms, commit `53df12d`) ; normalisation optionnelle à −14 LUFS, plafond de crête −1,5 dBTP.
- [TECHNIQUE] Chaque export final enregistre son plan exact à côté du MP4 (`<MP4>.plan.json`) ; un export n'écrase
  jamais le précédent (« (2) », « (3) »).
- [CONFIRMÉE 25/10] Format vertical par défaut seulement si le brief le demande (le profil précise plateforme et format).
- [PROPOSITION] −14 LUFS pour les réseaux sociaux (valeur du profil, à confirmer par plateforme).

## 14. Contrôle qualité
- [CONFIRMÉE 20/10] Ne jamais déclarer une vidéo ou une fonction prête sans vérification ; distinguer vérification
  automatique, inspection visuelle et écoute humaine.
- Automatique [TECHNIQUE] : vérification intégrée du logiciel (dimensions, durée, codecs, crête), mesures ffprobe et
  loudnorm, `studio-sfx-verif.ts`, plan sans avertissement non traité.
- Visuel : planches d'images extraites du MP4 (accroche 0–4 s à 10 i/s, vidéo entière à 1 i/s), trois temps vérifiés.
- **Écoute humaine obligatoire** : voix, musique, SFX, nappe — Claude ne peut pas écouter.
- Transcription : relue mot à mot, mots douteux confirmés.
- Rapport : `studio/modeles/RAPPORT-QC.md` ; verdict validé / à corriger / bloqué.

## 15. Gestion des ressources
- [CONFIRMÉE 23/10] Ne jamais inventer un asset, une licence, une durée ou un fichier ; vérifier l'existence, la
  provenance et la licence avant usage ; aucun téléchargement payant ni clé API sans accord.
- [TECHNIQUE] Inventaire : `studio/inventaire/INVENTAIRE-RESSOURCES.md` (`scripts/studio-inventaire.ts`) ; une licence
  absente est écrite « inconnue ».
- [TECHNIQUE] Ressources DR STUDIO hors dépôt : `C:\DR_STUDIO_PUB\assets` (jonctions), absentes d'un clone cloud
  (`studio/CLOUD-PREPARATION.md`).

## 16. Livrables, validation, archivage
- Dossier de production `workspace/productions/<date>-<client>-<sujet>/` : brief, journal des décisions, sélection des
  inserts, réglages, rapport QC, exports (`studio/NOUVELLE-MISSION.md`).
- [CONFIRMÉE 23/10] Rien n'est commité ni publié sans accord ; médias clients jamais versionnés.
- [PROPOSITION] Version livrée renommée `<client>-<sujet>-FINAL.mp4` après validation (procédure étape 9).

## 17. Synthèse
**Confirmées par l'utilisateur** : suivre le style des références EXEMPLE (sans la lecture détaillée qu'en fait Claude) ; DA bleu nuit / or, Cinzel, Cormorant Garamond,
monogramme ; un profil par production ; traitement local ; transcription corrigeable, doutes signalés ; expressions
indissociables ; zoom fluide qui suit une phrase complète ; sous-titres premium lisibles ; émojis facultatifs et modérés ;
Prompt Motion par le sens, pas de stock générique ; trois temps éditoriaux sans obligation ; tiers = seuil d'alerte ;
facecam dominante ; SFX nets sans couvrir la voix, variés, sur des événements réels ; musique obligatoire quand
autorisée ; aucun asset inventé ; rien de « prêt » sans vérification.

**Techniques (moteur actuel)** : seuils et durées cités ci-dessus avec leur fichier (`DOUBTFUL_CONFIDENCE`,
`SENTENCE_PAUSE_SEC`, `MAX_KEYWORD_HOLD_SEC`, `INSERT_SHARE_ALERT`, `MIN_FACECAM_BETWEEN_INSERTS_SEC`,
`IMPACT_ON_ZOOM_MIN_GAP_SEC`, `SFX_LEVELS`, `SAFE_ZONES`, presets d'export et de musique).

**Propositions à valider** : lecture détaillée du style des références ; carte de fin avec logo ; pas de coupe dans une fin de mot ; réglage de silence « personnalisé » des VIDEO 16 / 24 ; intensité de zoom 0,7 ; taille de
sous-titres 100 px et position 0,64 ; inserts de 2 à 7 s ; ~4 s de facecam entre inserts ; niveau des SFX +5 à +8 dB ;
volume musique 0,16 ; −14 LUFS par plateforme ; nommage FINAL.

**Questions ouvertes** :
1. Écart minimal de facecam entre deux inserts : 1,5 s (alerte du moteur) ou ~4 s (repère de l'instruction) ?
2. Taille et position des sous-titres validées sur un vrai téléphone ?
3. Émojis pour DR STUDIO : oui ou non ?
4. Nappe d'ambiance sous les scènes : à garder après écoute de VIDEO 24 v3 ?
5. Licences : 10 WAV suivis d'origine inconnue, musiques et SFX Mixkit — confirmer ou remplacer par des fichiers fournis.
6. Fichiers de référence EXEMPLE et EXEMPLE 02 : où sont-ils maintenant ?
7. Profil DR STUDIO : approuver (objectif, CTA, plateformes, critères de validation) ?
