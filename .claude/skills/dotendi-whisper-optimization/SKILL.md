---
name: dotendi-whisper-optimization
description: Transcription française locale avec whisper.cpp dans DOTENDI — choix et quantification du modèle, fils CPU, modes rapide/précis, cache et réutilisation des transcriptions, progression, annulation, précision des horodatages. Mesurer avant de changer un réglage.
---

# Transcription et performance Whisper (DOTENDI)

## Quand l'utiliser
Transcription trop lente, mauvaise reconnaissance, horodatages faux, transcription relancée inutilement, ajout ou changement de modèle.

## Fichiers à examiner
- `src/server/whisper.ts` (`transcribeWav`, `installedWhisperModels`, `resolveWhisperModel`), `src/editor/transcription-mode.ts` (modes, arguments, cache, fils), `src/editor/transcript.ts` (lecture du JSON whisper.cpp, mots).
- `runTranscription` dans `src/server/pipeline.ts` (propriété du coordinateur : proposer les changements).
- Binaire réel : `whisper.cpp/main.exe` (avril 2024). Lire ses options : `whisper.cpp/main.exe -h`. Ne pas supposer qu'une option d'une version récente existe.

## Faits mesurés sur ce PC (extrait français de 8 s, texte identique dans tous les cas)
| Réglage | Temps |
|---|---|
| medium f16, faisceau 5, 4 fils (ancien défaut) | 182 s |
| medium f16, glouton, 4 fils | 201 s |
| medium f16, faisceau 5, 2 fils | 179 s |
| q5_0, glouton, 4 fils | 149 s |
| **q5_0, glouton, 2 fils (mode Rapide)** | **114 s** |
- L'ENCODEUR domine (fenêtre de 30 s) : le décodage glouton seul ne gagne rien.
- 2 fils > 4 fils : 2 cœurs physiques, l'hyper-threading ralentit whisper.cpp.
- `ggml-medium-q5_0.bin` (539 Mo) a été créé localement avec `whisper.cpp/quantize.exe` (22 s), sans téléchargement.

## Méthode
1. Mesurer sur un extrait court (8 s) extrait par FFmpeg en WAV 16 kHz mono, machine au repos (ne rien lancer en parallèle : une mesure faite pendant des tests a donné 38 min au lieu de ~7).
2. Comparer le TEXTE obtenu, pas seulement le temps.
3. Cache : la transcription est réutilisée si source, modèle, mode, langue et amorce sont identiques (`isTranscriptCacheHit`) ; un import SRT efface la clé ; les corrections de mots sont conservées.

## Sécurité
- Ne jamais télécharger de modèle (ex. large, turbo) sans accord : donner taille, RAM, gain attendu.
- Ne jamais présenter un modèle plus petit comme équivalent au medium : dire le compromis.
- Ne pas remplacer whisper.cpp par un service en ligne.

## Critères de réussite
Temps mesuré avant/après sur le même extrait, texte comparé, `npm test` vert (`tests/editor/transcription-mode.test.ts`), annulation vérifiée (le processus s'arrête, aucun fichier partiel).

## À rapporter
Format `dotendi-commun`, plus : commande whisper.cpp exacte (elle est écrite dans le journal du projet), tableau des mesures, différences de texte.
