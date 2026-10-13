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
- Mesures du 13/10/2026 (machine au repos) : la répartition d'un extrait de 8 s est encodeur 56 s / 62 s (92 %), décodage 2 s, chargement 2 s. **Fenêtre d'encodage `-ac`** (`audioContextFor`, `transcription-mode.ts`) : 8 s 62 → 27 s (768), 16 s 69 → 39 s (896), 24,8 s 68 → 58 s, texte identique ; 448 sur 8 s DÉGRADE le texte → plancher 768, marge 10 %, jamais au-delà de 30 s d'audio (l'option s'appliquerait à chaque fenêtre).
- Chemin réel de l'éditeur, 24,9 s, au repos : rapide 63,8 s (2,6 s/s), précis 99,6 s (4,0 s/s). La même transcription a pris 638 s pendant un rendu lancé par un AUTRE processus (les tests e2e ont leur propre file de tâches) : toujours mesurer machine au repos.
- Estimation affichée : médiane des 5 dernières mesures (`estimateWhisperSpeed`), fichier `workspace/whisper-vitesse.json` en version 2 ; l'ancienne moyenne glissante avait appris 29,9 s/s sous charge.
- **Mode Rapide = medium q8_0 dès 10 s d'audio** (`ggml-medium-q8_0.bin`, 823 Mo, créé localement : `quantize.exe ggml-medium.bin … q8_0`, 31 s). Sur ce processeur le calcul 8 bits est mieux optimisé que la décompression 5 bits : vidéos complètes 15 à 30 % plus rapides (VIDEO 10 57 → 47 s, VIDEO 08 56 → 47 s, 30,6 s 136 → 120 s), 22 erreurs contre 27 face au mode Précis. Sur un extrait de 8 s coupé en plein mot, q8_0 boucle (2 reprises du décodage, 63 s, 6 erreurs) → q5_0 sous 10 s (`Q8_MIN_AUDIO_SEC`). q4_0 : aussi rapide mais 2 erreurs sur 47 mots.
- **Modèle small q5_1 (officiel, 190 Mo, testé hors projet, NON installé)** : 2 fois plus rapide que medium q8_0 (VIDEO 10 24 s, VIDEO 08 21 s, 30,6 s 57 s) mais nettement moins juste : 34 erreurs contre 22 sur les vidéos complètes (« les tâchères », « une entreprise aérienne », « ils perversent les découvertes ») et texte incompréhensible sur l'extrait de 8 s (« commande tu le tuer »). À ne proposer que comme brouillon explicite, jamais par défaut.
- **whisper.cpp v1.9.1 (binaire officiel, testé hors projet) n'est PAS plus rapide ici** : q5_0 30/55/69/80/143 s contre 28/44/57/56/136 s ; l'attention « flash » activée par défaut ralentit l'encodeur sur 2 cœurs (-nfa : 59 s au lieu de 69). Seul gain : audio > 30 s avec q8_0 (95 s au lieu de 120). v1.9.5 ne publie pas de binaire Windows. Version d'avril 2024 conservée.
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
