---
name: dr-montage-zooms
description: Coupes, accroche, zooms et transitions d'une production DR STUDIO dans DOTENDI — réglage des silences, intensité des zooms selon le profil, protection de l'accroche contre le zoom mot-clé qui revient en pleine phrase, contrôle image par image sans rendu. À utiliser à l'étape 4 de la procédure.
---

# Montage : coupes, accroche, zooms

**Entrées** : `profil.camera`, `profil.objectif.dureeCibleSec`, transcription, silences. **Sorties** : réglages
`silence.*` et `zoom.*`, plan vérifié (commande de l'étape 4 de `studio/PROCEDURE-STANDARD.md`), entrée au journal.

## Coupes
- Modes de silences : Prudent, Dynamique, ou `personnalise` (ex. VIDEO 16 : `minSilenceSec` 0,28, marges 0,07 / 0,1,
  `minKeepSec` 0,5 — les pauses de 0,2–0,45 s n'étaient pas coupées en Dynamique).
- Vérifier dans la timeline qu'aucune fin de mot n'est mangée ; restaurer ou couper à la main si besoin (coupes manuelles).

## Accroche (première phrase) — défaut connu du moteur au 23/10
Le zoom automatique « punchline » sur un mot-clé entre en 0,32 s puis **revient à 1,0 au bout de la page de
sous-titres, même au milieu de la phrase** (mesuré sur VIDEO 16 : retour entre 2,07 et 2,67 s). Tant que la règle
d'accroche n'est pas dans le moteur, selon `profil.camera.accroche` :
- `statique` : pas de zoom sur la 1re phrase — `zoom.onKeywords` laissé actif mais le 1er mot-clé retiré de
  `captions.keywords`, ou zoom manuel d'échelle 1 (à vérifier au plan).
- `pousseeLente` : un zoom manuel `lentIn` (3 s, +8 %) qui commence au 1er mot et dont le maintien couvre toute la
  phrase ; vérifier au plan qu'aucun autre zoom ne démarre avant la fin de la phrase.
- `punch` : garder le zoom mot-clé mais vérifier que son retour tombe sur une coupe ou après la fin de phrase.
Toujours : contrôle image par image des 4 premières secondes (planche 10 i/s, `dr-controle-qualite`).

## Intensité
`camera.intensiteZoom` → `zoom.intensity` : douce 0,4 ; moyenne 0,7 ; forte 0,9 ; aucune → `zoom.enabled` false.
`alternanceSurCoupes` → `zoom.alternateOnCuts` (recadrage serré une coupe sur deux : masque les jump cuts).
Visage : `zoom.faceMode` = `auto` après la détection, sinon le cadrage ignore le visage détecté.

## Critères de réussite
- Aucun zoom ne revient en pleine phrase importante ; le visage n'est jamais coupé (front et menton visibles).
- Durée finale dans la cible du profil.

## Erreurs à éviter
- Empiler zoom mot-clé + zoom de phrase + transition sur la même seconde.
- Juger un zoom sur une image fixe seulement : regarder aussi à vitesse normale.
- Modifier `src/editor/zoom.ts` pendant une production : c'est une correction du moteur, phase séparée.
