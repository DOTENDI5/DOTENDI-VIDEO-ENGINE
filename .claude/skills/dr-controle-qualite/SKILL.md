---
name: dr-controle-qualite
description: Rendu, contrôle qualité et livraison d'une production DR STUDIO — export vers le dossier de production, mesures du MP4 (ffprobe, sonie, crête), planche de l'accroche image par image, visionnage complet, conformité au profil, rapport QC et archivage. À utiliser aux étapes 7 à 9 de la procédure, avant de dire qu'une vidéo est prête.
---

# Contrôle qualité et livraison

**Entrées** : plan validé, profil, brief, journal. **Sorties** : MP4 dans `<P>/exports/`, `<P>/rapport-qc.md` rempli
(modèle : `studio/modeles/RAPPORT-QC.md`), verdict, dernière entrée du journal.

## Avant l'export
- Transcription relue, plan sans avertissement non traité, musique présente (ou absence autorisée), licences notées.
- `export.outputDir` = chemin complet de `<P>/exports` ; `export.fileName` = `<client>-<sujet>-v<N>`.
- Une seule tâche lourde ; autres applications fermées ; ne pas fermer le capot (veille constatée le 21/10).
- Compter environ 10 s d'export par seconde de vidéo sur ce PC.

## Mesures du MP4 (commandes de `studio/PROCEDURE-STANDARD.md`, testées le 23/10)
1. ffprobe : dimensions, i/s, durée, codecs.
2. loudnorm summary : sonie intégrée (cible ± 1 LU) et crête vraie (≤ −1 dBTP).
3. Planche de l'accroche 0–4 s à 10 i/s : zoom qui revient en pleine phrase ? visage coupé ? première image noire ?
4. Planche 1 i/s de toute la vidéo : raccords, scènes, sous-titres hors zone.
5. Vérification intégrée du logiciel (historique des rendus du projet) : aucun problème signalé.

## Visionnage complet (obligatoire)
À vitesse normale, avec le son (casque) : sous-titres exacts et synchronisés, inserts lisibles, musique et ducking,
SFX, fin et appel à l'action. Noter chaque défaut avec son minutage.

## Verdict
- **Validé** seulement si toutes les lignes obligatoires du rapport ont une preuve et que `profil.validation.criteres`
  et `profil.interdits` sont respectés.
- Sinon **À corriger** (nouvelle version `v<N+1>`, jamais d'écrasement — le logiciel ajoute `(2)`) ou **Bloqué**.

## Livraison
Copie de la version validée en `<client>-<sujet>-FINAL.mp4` dans `<P>/exports/`, dernière entrée du journal (version,
date, points ouverts). Rien n'est commité ; aucun média n'entre dans `studio/`.

## Erreurs à éviter
- « Prêt pour le client » sans visionnage complet ni mesures.
- Mesurer la sonie de la source au lieu de celle du MP4 exporté.
- Supprimer les versions intermédiaires sans accord.
