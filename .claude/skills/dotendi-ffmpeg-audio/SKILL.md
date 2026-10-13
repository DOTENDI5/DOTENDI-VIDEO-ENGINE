---
name: dotendi-ffmpeg-audio
description: Audio et FFmpeg dans DOTENDI — détection et suppression des silences, mesure des niveaux (LUFS, crête, RMS), réduction de bruit, musique, ducking, fondus, anti-saturation, SFX et bibliothèque de ressources audio. Commandes FFmpeg fiables sous Windows, vérifiées sur l'installation réelle.
---

# Audio et FFmpeg (DOTENDI)

## Quand l'utiliser
Tout ce qui touche au son : silences, volume, bruit, musique, effets sonores, export audio, catalogue de ressources (`/library`).

## Fichiers à examiner
- `src/server/media.ts` (silencedetect, sonie EBU R128, normalisation, limiteur, vérification d'export), `src/server/denoise.ts`, `src/server/library.ts`.
- `src/editor/silence.ts`, `audio.ts` (fondus aux coupes, volume de musique, ducking), `sfx.ts`, `denoise.ts`.
- `src/library/**` (catalogue, analyse audio, recommandations de volume) + skill `asset-intelligence`.
- Appel de processus : `src/server/proc.ts` (`runProcess`, arguments séparés, jamais de shell).

## Méthode
1. **Vérifier les filtres réellement compilés** avant de les proposer : `ffmpeg -hide_banner -filters`. Sur ce PC (FFmpeg 9.0.1 gyan.dev full) : `afftdn`, `anlmdn`, `afwtdn`, `agate`, `highpass`, `lowpass`, `adeclick`, `dynaudnorm`, `speechnorm`, `loudnorm`, `arnndn` (mais AUCUN modèle `.rnnn` installé : ne pas télécharger sans accord).
2. **Mesurer avant/après** sur les bons intervalles : bruit = RMS pendant les silences détectés (`aselect='between(t,a,b)+…'` puis `astats=measure_overall=RMS_level`), voix = le complément. `RMS trough` n'est pas disponible dans ce build.
3. Ne pas confondre volume d'un fichier et sonie perçue : utiliser les LUFS (`loudnorm`/`ebur128`) pour la sonie, la crête vraie (dBTP) contre la saturation.
4. Traitement non destructif : écrire dans un fichier temporaire puis renommer ; l'original n'est jamais modifié ; une seule copie traitée par projet.

## Faits mesurés
Réduction de bruit (voix réelle + bruit rose à −40 dB ; bruit pendant les silences / niveau voix) : original −40,4 / −16,1 dB · modérée `highpass=f=80,afftdn=nr=12:nf=-35:tn=1` −50,5 / −16,2 dB · forte `highpass=f=90,afftdn=nr=40:nf=-25:tn=1,lowpass=f=12000` −60,4 / −16,3 dB. Le gate n'apportait que 1 dB et risque de couper les fins de mots. Débruitage d'une vidéo de 25 s : 6,3 s (image copiée sans réencodage).

## Sécurité
- Une réduction forte peut adoucir les consonnes et créer des artefacts : ne jamais promettre un résultat parfait ; l'utilisateur doit pouvoir revenir à l'original.
- Ne jamais télécharger de musique ni inventer de titre, de licence ou de durée.
- Vérifier l'espace disque (`checkDiskSpace` de `src/server/render.ts`) avant de créer une copie de vidéo.

## Critères de réussite
Mesures chiffrées avant/après, `npm test` vert, export e2e sans saturation (crête ≤ objectif) et sonie conforme.

## À rapporter
Format `dotendi-commun`, plus : commande FFmpeg exacte, mesures, ce qui reste à écouter à l'oreille.
