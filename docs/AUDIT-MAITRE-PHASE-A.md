# Mission maître — Phase A (audit initial), 18/10/2026

Rapport de référence pour les sessions suivantes : le relire au lieu de refaire l'audit.

## 1. État réel du dépôt
- Branche `perf/video-rendu-media` : 54247a0 (décodage Chrome au rendu final) conservé intact,
  puis bae2411 (validation sur projet réel) et 077015b (annuler / rétablir). Non poussée, non fusionnée.
- `auto-editor` s'arrête à faebdd4 ; `interface-pro` (e2f3012, bb91da2, ce1806d) est la base de la branche perf.
- Contrôles au 18/10 : `npm test` 315/315, `npm run typecheck` et `npm run lint` sans erreur.

## 2. Fonctionnalités
**Prouvées** (tests + parcours réel VIDEO 11 / VIDEO 23) : import, détection des silences, transcription
whisper.cpp locale (rapide / précis), sous-titres stylés, zooms + suivi du visage, B-roll, SFX, musique avec
ducking, étalonnage / LUT, débruitage, scènes graphiques, formats 9:16 / 16:9 / 1:1, aperçu Player,
enregistrement automatique (600 ms), export MP4, annuler / rétablir des réglages (077015b, testé dans le navigateur).

**À vérifier ou absentes** :
- Pas de timeline visuelle éditable (seulement les bandes Visage et Scènes).
- Annuler / rétablir : réglages seulement, pas les corrections de transcription ; historique perdu au rechargement.
- ~~Pas de contrôle qualité de l'export~~ : CORRECTION 18/10 — il existe (`verifyExport` + loudness dans `pipeline.ts`, badge « Fichier vérifié »).
- Décalage audio constant de −42 à −57 ms par rapport à la source (A et B), préexistant, mesuré à 8 kHz : à confirmer.
- Essai 2 (18 coupes) de la branche perf : à faire avant toute fusion.

## 3. Outils disponibles et utiles
FFmpeg/ffprobe, chrome-headless-shell de Remotion (captures), navigateur intégré (tests interface),
`node --test`, agents `dotendi-*` (coordinateur, remotion), skills du projet. Pas de Python, pas de GPU.

## 4. Captions Mobile — faits et inconnues
- **Confirmé** (aide officielle Android, [captions.ai/help/platforms/android](https://captions.ai/help/platforms/android)) :
  version gratuite et Lite : import, ajout et traduction de sous-titres, caméra, zoom, format, coupe automatique,
  images, musique / sons / voix off / clips / texte. Lite seulement : doublage, styles de sous-titres,
  téléprompteur, script IA, contact visuel IA, débruitage, sons générés, copie du transcript.
- **Non confirmé** (sources tierces) : « AI Edit » en un geste sur iOS, Lip Dub, nombre de langues.
- **Manque** : l'appareil et l'offre utilisés, captures des écrans clés (éditeur, styles, timeline, export).

## 5. Priorités (ordre proposé)
1. Annuler / rétablir — fait (réglages) ; étendre aux corrections de transcription.
2. Timeline visuelle (segments gardés / coupés, mots, zooms) avec navigation au clic.
3. Contrôle qualité automatique de l'export (ffprobe + niveaux + durée attendue).
4. Essai 2 de la branche perf puis décision de fusion (rendu long : à annoncer avant).
5. Examen du décalage audio −42 à −57 ms (mesure à 48 kHz d'abord, correction seulement si prouvé).

## 6. Économie de sessions
Une priorité par session, critère de fin = tests verts + preuve (navigateur ou mesure) + commit.
Réutiliser ce fichier et `VALIDATION-PERF-RENDU.md` ; ne pas relancer les rendus ou recherches déjà faits.
