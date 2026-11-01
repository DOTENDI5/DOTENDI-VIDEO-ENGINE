# Rapport de validation — analyse audiovisuelle des 140 vidéos (31/10/2026)

Sources : `C:\Users\PC\Downloads\PUB` (vidéos), `AFFICHE` et `INSTRUCTION` (inchangés hormis le retrait des doublons, §7).
Fiches par vidéo : `creatif/analyses/videos/Vxxx.md` · Registre des mouvements : `creatif/analyses/REGISTRE-MOUVEMENTS.md` ·
Inventaire actualisé : `creatif/analyses/INVENTAIRE-ACTUALISE.md` · Bibliothèque enrichie : `creatif/bibliotheque/`.

**Ce qui a réellement été fait et ce qui ne l'a pas été.**
- *Fait, sur les 140 vidéos et sur toute leur durée* : mesures automatiques FFmpeg/ffprobe : score de changement de scène image par
  image, champs de mouvement vidstabdetect (320 px) avec ajustement d'une similitude 2D (translation, échelle, rotation),
  information temporelle (SI/TI), images figées, passages au noir, sonie EBU R128 (intégrée, momentanée, LRA, true peak),
  RMS et crête (astats), silences (< −50 dB, ≥ 0,3 s), analyse spectrale maison (STFT 1024 points sur PCM 16 kHz mono),
  spectrogramme.
- *Fait, sur un échantillon* : vérification sur **séquences d'images successives** horodatées (2 à 12 i/s) de 24 vidéos
  et de leurs segments mesurés, plus 2 contrôles de coupes et 2 lectures de spectrogramme.
- *Pas fait* : **aucune écoute** (un agent ne peut pas entendre) ; **aucun visionnage continu** des 140 vidéos ; aucune
  identification de musique, de voix ou d'effet confirmée par l'oreille.

---

## 1. Vidéos réellement analysées (identifiant et statut)

| ID | Durée | Statut | Coupes | Mouvements (hors fixe) | Sonie intégrée | Fiche |
|---|---|---|---|---|---|---|
| V001 | 15.2 s | analysée (automatique, non vérifiée visuellement) | 3 | 3 | -18.2 LUFS | [fiche](videos/V001.md) |
| V002 | 32.2 s | analysée, vérifiée visuellement (confirmé) | 2 | 6 | -18.7 LUFS | [fiche](videos/V002.md) |
| V003 | 43.67 s | analysée (automatique, non vérifiée visuellement) | 7 | 7 | -20.7 LUFS | [fiche](videos/V003.md) |
| V004 | 36.87 s | analysée, vérifiée visuellement (confirmé) | 11 | 8 | -22.3 LUFS | [fiche](videos/V004.md) |
| V005 | 12.41 s | analysée (automatique, non vérifiée visuellement) | 0 | 2 | -14.2 LUFS | [fiche](videos/V005.md) |
| V006 | 11.26 s | analysée, vérifiée visuellement (partiel) | 0 | 2 | -14.1 LUFS | [fiche](videos/V006.md) |
| V007 | 41.14 s | analysée (automatique), audio inaccessible | 12 | 11 | muette | [fiche](videos/V007.md) |
| V008 | 51.17 s | analysée (automatique), audio inaccessible | 11 | 16 | muette | [fiche](videos/V008.md) |
| V009 | 37.95 s | analysée (automatique), audio inaccessible | 9 | 12 | muette | [fiche](videos/V009.md) |
| V010 | 26.41 s | analysée (automatique, non vérifiée visuellement) | 5 | 3 | -12.5 LUFS | [fiche](videos/V010.md) |
| V011 | 10.73 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.1 LUFS | [fiche](videos/V011.md) |
| V012 | 24.82 s | analysée (automatique, non vérifiée visuellement) | 2 | 0 | -14.2 LUFS | [fiche](videos/V012.md) |
| V013 | 10.66 s | analysée (automatique, non vérifiée visuellement) | 0 | 2 | -14.1 LUFS | [fiche](videos/V013.md) |
| V014 | 21.85 s | analysée (automatique, non vérifiée visuellement) | 8 | 5 | -8.8 LUFS | [fiche](videos/V014.md) |
| V015 | 20.46 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.4 LUFS | [fiche](videos/V015.md) |
| V016 | 30.14 s | analysée (automatique, non vérifiée visuellement) | 7 | 6 | -21.5 LUFS | [fiche](videos/V016.md) |
| V017 | 63.61 s | analysée, vérifiée visuellement (confirmé) | 17 | 7 | -17.4 LUFS | [fiche](videos/V017.md) |
| V018 | 16.6 s | analysée, vérifiée visuellement (confirmé) | 5 | 5 | -14.2 LUFS | [fiche](videos/V018.md) |
| V019 | 7.52 s | analysée, vérifiée visuellement (contredit) | 0 | 3 | -15.5 LUFS | [fiche](videos/V019.md) |
| V020 | 18.05 s | analysée (automatique, non vérifiée visuellement) | 0 | 7 | -12.5 LUFS | [fiche](videos/V020.md) |
| V021 | 85.08 s | analysée (automatique, non vérifiée visuellement) | 31 | 14 | -15.3 LUFS | [fiche](videos/V021.md) |
| V022 | 10.12 s | analysée, vérifiée visuellement (confirmé) | 0 | 0 | -14.1 LUFS | [fiche](videos/V022.md) |
| V023 | 26.4 s | analysée (automatique, non vérifiée visuellement) | 9 | 9 | -22.7 LUFS | [fiche](videos/V023.md) |
| V024 | 15.02 s | analysée, vérifiée visuellement (non confirmé) | 8 | 5 | -17.4 LUFS | [fiche](videos/V024.md) |
| V025 | 12.12 s | analysée (automatique, non vérifiée visuellement) | 0 | 1 | -16.4 LUFS | [fiche](videos/V025.md) |
| V026 | 26.72 s | analysée (automatique, non vérifiée visuellement) | 5 | 10 | -14.2 LUFS | [fiche](videos/V026.md) |
| V027 | 5.14 s | analysée (automatique, non vérifiée visuellement) | 0 | 1 | -16.4 LUFS | [fiche](videos/V027.md) |
| V028 | 11.26 s | analysée (automatique, non vérifiée visuellement) | 0 | 8 | -14.4 LUFS | [fiche](videos/V028.md) |
| V029 | 20.15 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.6 LUFS | [fiche](videos/V029.md) |
| V030 | 20 s | analysée, vérifiée visuellement (partiel) | 5 | 3 | -9.9 LUFS | [fiche](videos/V030.md) |
| V031 | 15.16 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.3 LUFS | [fiche](videos/V031.md) |
| V032 | 23.3 s | analysée (automatique, non vérifiée visuellement) | 8 | 5 | -22.3 LUFS | [fiche](videos/V032.md) |
| V033 | 10.89 s | analysée (automatique, non vérifiée visuellement) | 0 | 2 | -14.2 LUFS | [fiche](videos/V033.md) |
| V034 | 33.94 s | analysée (automatique, non vérifiée visuellement) | 0 | 4 | -17.6 LUFS | [fiche](videos/V034.md) |
| V035 | 11.28 s | analysée (automatique, non vérifiée visuellement) | 0 | 3 | -14.2 LUFS | [fiche](videos/V035.md) |
| V036 | 30 s | analysée (automatique, non vérifiée visuellement) | 5 | 7 | -14.8 LUFS | [fiche](videos/V036.md) |
| V037 | 29.17 s | analysée (automatique, non vérifiée visuellement) | 9 | 12 | -23.5 LUFS | [fiche](videos/V037.md) |
| V038 | 7.99 s | analysée (automatique, non vérifiée visuellement) | 1 | 0 | -18.2 LUFS | [fiche](videos/V038.md) |
| V039 | 16.83 s | analysée (automatique, non vérifiée visuellement) | 1 | 7 | -14.7 LUFS | [fiche](videos/V039.md) |
| V040 | 10.66 s | analysée (automatique, non vérifiée visuellement) | 0 | 1 | -14.8 LUFS | [fiche](videos/V040.md) |
| V041 | 39.73 s | analysée (automatique, non vérifiée visuellement) | 6 | 6 | -17.1 LUFS | [fiche](videos/V041.md) |
| V042 | 10.56 s | analysée, vérifiée visuellement (contredit) | 0 | 2 | -15 LUFS | [fiche](videos/V042.md) |
| V043 | 16 s | analysée (automatique, non vérifiée visuellement) | 3 | 0 | -14.1 LUFS | [fiche](videos/V043.md) |
| V044 | 10.12 s | analysée (automatique, non vérifiée visuellement) | 0 | 5 | -14.6 LUFS | [fiche](videos/V044.md) |
| V045 | 6.01 s | analysée (automatique, non vérifiée visuellement) | 2 | 2 | -15.7 LUFS | [fiche](videos/V045.md) |
| V046 | 15.16 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.7 LUFS | [fiche](videos/V046.md) |
| V047 | 98.05 s | analysée (automatique), audio inaccessible | 42 | 35 | muette | [fiche](videos/V047.md) |
| V048 | 41 s | analysée (automatique, non vérifiée visuellement) | 0 | 12 | -17.2 LUFS | [fiche](videos/V048.md) |
| V049 | 33 s | analysée, vérifiée visuellement (partiel), audio inaccessible | 26 | 8 | muette | [fiche](videos/V049.md) |
| V050 | 48.39 s | analysée (automatique), audio inaccessible | 24 | 6 | muette | [fiche](videos/V050.md) |
| V051 | 40.83 s | analysée (automatique), audio inaccessible | 0 | 3 | muette | [fiche](videos/V051.md) |
| V052 | 65.77 s | analysée (automatique), audio inaccessible | 21 | 7 | muette | [fiche](videos/V052.md) |
| V053 | 76.36 s | analysée (automatique), audio inaccessible | 13 | 24 | muette | [fiche](videos/V053.md) |
| V054 | 11.26 s | analysée (automatique, non vérifiée visuellement) | 0 | 3 | -14.1 LUFS | [fiche](videos/V054.md) |
| V055 | 25.12 s | analysée (automatique, non vérifiée visuellement) | 2 | 12 | -14.3 LUFS | [fiche](videos/V055.md) |
| V056 | 30.31 s | analysée (automatique, non vérifiée visuellement) | 8 | 4 | -20.3 LUFS | [fiche](videos/V056.md) |
| V057 | 55.84 s | analysée (automatique, non vérifiée visuellement) | 0 | 27 | -15.6 LUFS | [fiche](videos/V057.md) |
| V058 | 35.07 s | analysée (automatique), audio inaccessible | 16 | 13 | muette | [fiche](videos/V058.md) |
| V059 | 10.62 s | analysée (automatique, non vérifiée visuellement) | 0 | 4 | -14.6 LUFS | [fiche](videos/V059.md) |
| V060 | 123 s | analysée (automatique, non vérifiée visuellement) | 59 | 11 | -7.2 LUFS | [fiche](videos/V060.md) |
| V061 | 52.73 s | analysée, vérifiée visuellement (partiel), audio inaccessible | 42 | 6 | muette | [fiche](videos/V061.md) |
| V062 | 10.12 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -14.2 LUFS | [fiche](videos/V062.md) |
| V063 | 19.03 s | analysée (automatique, non vérifiée visuellement) | 0 | 1 | -19.6 LUFS | [fiche](videos/V063.md) |
| V064 | 207.4 s | analysée (automatique), audio inaccessible | 37 | 53 | muette | [fiche](videos/V064.md) |
| V065 | 30 s | analysée, vérifiée visuellement (non confirmé) | 7 | 7 | -9.2 LUFS | [fiche](videos/V065.md) |
| V066 | 15.02 s | analysée (automatique, non vérifiée visuellement) | 14 | 6 | -19 LUFS | [fiche](videos/V066.md) |
| V067 | 8.13 s | analysée (automatique, non vérifiée visuellement) | 0 | 3 | -14.8 LUFS | [fiche](videos/V067.md) |
| V068 | 10.12 s | analysée (automatique, non vérifiée visuellement) | 0 | 6 | -15.1 LUFS | [fiche](videos/V068.md) |
| V069 | 6.52 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -15.2 LUFS | [fiche](videos/V069.md) |
| V070 | 45.9 s | analysée (automatique, non vérifiée visuellement) | 5 | 19 | -11.7 LUFS | [fiche](videos/V070.md) |
| V071 | 30.55 s | analysée (automatique, non vérifiée visuellement) | 5 | 13 | -11.1 LUFS | [fiche](videos/V071.md) |
| V072 | 61.22 s | analysée (automatique), audio inaccessible | 44 | 19 | muette | [fiche](videos/V072.md) |
| V073 | 64.61 s | analysée, vérifiée visuellement (contredit), audio inaccessible | 32 | 14 | muette | [fiche](videos/V073.md) |
| V074 | 58.94 s | analysée (automatique), audio inaccessible | 44 | 10 | muette | [fiche](videos/V074.md) |
| V075 | 23.5 s | analysée (automatique, non vérifiée visuellement) | 9 | 7 | -9.5 LUFS | [fiche](videos/V075.md) |
| V076 | 20 s | analysée (automatique, non vérifiée visuellement) | 2 | 3 | -12.1 LUFS | [fiche](videos/V076.md) |
| V077 | 62.59 s | analysée (automatique), audio inaccessible | 13 | 30 | muette | [fiche](videos/V077.md) |
| V078 | 17.61 s | analysée, vérifiée visuellement (partiel), audio inaccessible | 4 | 4 | muette | [fiche](videos/V078.md) |
| V079 | 38.92 s | analysée (automatique), audio inaccessible | 3 | 12 | muette | [fiche](videos/V079.md) |
| V080 | 122.79 s | analysée (automatique), audio inaccessible | 59 | 16 | muette | [fiche](videos/V080.md) |
| V081 | 64.63 s | analysée (automatique), audio inaccessible | 41 | 14 | muette | [fiche](videos/V081.md) |
| V082 | 25.54 s | analysée (automatique), audio inaccessible | 28 | 4 | muette | [fiche](videos/V082.md) |
| V083 | 37.57 s | analysée (automatique), audio inaccessible | 10 | 7 | muette | [fiche](videos/V083.md) |
| V084 | 19.44 s | analysée (automatique), audio inaccessible | 4 | 3 | muette | [fiche](videos/V084.md) |
| V085 | 96.83 s | analysée, vérifiée visuellement (confirmé), audio inaccessible | 43 | 23 | muette | [fiche](videos/V085.md) |
| V086 | 57.03 s | analysée (automatique), audio inaccessible | 31 | 19 | muette | [fiche](videos/V086.md) |
| V087 | 56.15 s | analysée (automatique), audio inaccessible | 13 | 10 | muette | [fiche](videos/V087.md) |
| V088 | 87.56 s | analysée (automatique), audio inaccessible | 27 | 17 | muette | [fiche](videos/V088.md) |
| V089 | 30.78 s | analysée (automatique), audio inaccessible | 12 | 8 | muette | [fiche](videos/V089.md) |
| V090 | 19.66 s | analysée (automatique), audio inaccessible | 0 | 0 | muette | [fiche](videos/V090.md) |
| V091 | 15.01 s | analysée (automatique), audio inaccessible | 5 | 9 | muette | [fiche](videos/V091.md) |
| V092 | 18.65 s | analysée (automatique), audio inaccessible | 0 | 0 | muette | [fiche](videos/V092.md) |
| V093 | 41.87 s | analysée, vérifiée visuellement (confirmé), audio inaccessible | 10 | 17 | muette | [fiche](videos/V093.md) |
| V094 | 97.65 s | analysée (automatique), audio inaccessible | 24 | 24 | muette | [fiche](videos/V094.md) |
| V095 | 19.4 s | analysée (automatique), audio inaccessible | 2 | 0 | muette | [fiche](videos/V095.md) |
| V096 | 57.05 s | analysée (automatique), audio inaccessible | 17 | 2 | muette | [fiche](videos/V096.md) |
| V097 | 131.96 s | analysée (automatique), audio inaccessible | 17 | 24 | muette | [fiche](videos/V097.md) |
| V098 | 63.89 s | analysée, vérifiée visuellement (partiel), audio inaccessible | 17 | 19 | muette | [fiche](videos/V098.md) |
| V099 | 27.55 s | analysée (automatique), audio inaccessible | 10 | 6 | muette | [fiche](videos/V099.md) |
| V100 | 62.21 s | analysée (automatique), audio inaccessible | 6 | 18 | muette | [fiche](videos/V100.md) |
| V101 | 28.11 s | analysée (automatique), audio inaccessible | 15 | 5 | muette | [fiche](videos/V101.md) |
| V102 | 24.9 s | analysée (automatique), audio inaccessible | 12 | 2 | muette | [fiche](videos/V102.md) |
| V103 | 51.97 s | analysée (automatique), audio inaccessible | 15 | 6 | muette | [fiche](videos/V103.md) |
| V104 | 144.49 s | analysée (automatique), audio inaccessible | 9 | 16 | muette | [fiche](videos/V104.md) |
| V105 | 55.9 s | analysée (automatique), audio inaccessible | 13 | 14 | muette | [fiche](videos/V105.md) |
| V106 | 139.2 s | analysée (automatique), audio inaccessible | 32 | 35 | muette | [fiche](videos/V106.md) |
| V107 | 77.77 s | analysée (automatique), audio inaccessible | 48 | 10 | muette | [fiche](videos/V107.md) |
| V108 | 37.57 s | analysée (automatique), audio inaccessible | 11 | 2 | muette | [fiche](videos/V108.md) |
| V109 | 34.55 s | analysée, vérifiée visuellement (non confirmé), audio inaccessible | 12 | 6 | muette | [fiche](videos/V109.md) |
| V110 | 34.6 s | analysée (automatique), audio inaccessible | 6 | 10 | muette | [fiche](videos/V110.md) |
| V111 | 63.44 s | analysée (automatique), audio inaccessible | 16 | 32 | muette | [fiche](videos/V111.md) |
| V112 | 26.66 s | analysée (automatique), audio inaccessible | 5 | 9 | muette | [fiche](videos/V112.md) |
| V113 | 16.9 s | analysée (automatique), audio inaccessible | 15 | 4 | muette | [fiche](videos/V113.md) |
| V114 | 14.91 s | analysée (automatique), audio inaccessible | 0 | 4 | muette | [fiche](videos/V114.md) |
| V115 | 14.36 s | analysée (automatique), audio inaccessible | 6 | 1 | muette | [fiche](videos/V115.md) |
| V116 | 52.52 s | analysée, vérifiée visuellement (non confirmé), audio inaccessible | 17 | 18 | muette | [fiche](videos/V116.md) |
| V117 | 66.2 s | analysée (automatique), audio inaccessible | 49 | 9 | muette | [fiche](videos/V117.md) |
| V118 | 33.57 s | analysée, vérifiée visuellement (confirmé), audio inaccessible | 12 | 10 | muette | [fiche](videos/V118.md) |
| V119 | 15.06 s | analysée (automatique, non vérifiée visuellement) | 0 | 0 | -15.5 LUFS | [fiche](videos/V119.md) |
| V120 | 19.89 s | incomplète : mouvement non identifiable | 0 | 0 | -23.5 LUFS | [fiche](videos/V120.md) |
| V121 | 12.05 s | analysée (automatique), audio inaccessible | 3 | 3 | muette | [fiche](videos/V121.md) |
| V122 | 16.09 s | analysée (automatique), audio inaccessible | 0 | 5 | muette | [fiche](videos/V122.md) |
| V123 | 38.13 s | analysée (automatique), audio inaccessible | 12 | 8 | muette | [fiche](videos/V123.md) |
| V124 | 88.97 s | analysée (automatique), audio inaccessible | 36 | 21 | muette | [fiche](videos/V124.md) |
| V125 | 36.38 s | analysée (automatique), audio inaccessible | 19 | 7 | muette | [fiche](videos/V125.md) |
| V126 | 42.1 s | analysée (automatique), audio inaccessible | 12 | 15 | muette | [fiche](videos/V126.md) |
| V127 | 66.13 s | analysée (automatique), audio inaccessible | 18 | 8 | muette | [fiche](videos/V127.md) |
| V128 | 39.49 s | analysée (automatique), audio inaccessible | 25 | 7 | muette | [fiche](videos/V128.md) |
| V129 | 89.82 s | analysée, vérifiée visuellement (confirmé) | 0 | 7 | -14.5 LUFS | [fiche](videos/V129.md) |
| V130 | 17 s | analysée (automatique, non vérifiée visuellement) | 7 | 4 | -13.4 LUFS | [fiche](videos/V130.md) |
| V131 | 13.58 s | analysée (automatique, non vérifiée visuellement) | 6 | 0 | -14.1 LUFS | [fiche](videos/V131.md) |
| V132 | 2.46 s | analysée (automatique), audio inaccessible | 1 | 0 | muette | [fiche](videos/V132.md) |
| V133 | 64.84 s | analysée, vérifiée visuellement (confirmé), audio inaccessible | 23 | 23 | muette | [fiche](videos/V133.md) |
| V134 | 14.96 s | analysée (automatique, non vérifiée visuellement) | 15 | 0 | -16.1 LUFS | [fiche](videos/V134.md) |
| V135 | 30 s | analysée (automatique, non vérifiée visuellement) | 16 | 4 | -17.2 LUFS | [fiche](videos/V135.md) |
| V136 | 20 s | analysée (automatique, non vérifiée visuellement) | 4 | 1 | -14.4 LUFS | [fiche](videos/V136.md) |
| V137 | 1.33 s | analysée (automatique), audio inaccessible | 1 | 0 | muette | [fiche](videos/V137.md) |
| V138 | 29.62 s | analysée (automatique), audio inaccessible | 17 | 3 | muette | [fiche](videos/V138.md) |
| V139 | 15 s | analysée, vérifiée visuellement (contredit) | 2 | 3 | -14 LUFS | [fiche](videos/V139.md) |
| V140 | 38.26 s | analysée (automatique), audio inaccessible | 8 | 17 | muette | [fiche](videos/V140.md) |

## 2. Vidéos échouées, ignorées ou incomplètes

- **Échouées : 0.** Les 140 vidéos ont été décodées intégralement par toutes les passes. Le nombre d'images analysées est égal
  au `nb_frames` réel de chaque fichier. **72 fichiers sont à cadence variable** : les 71 enregistrements d'écran (déclarés 60/1,
  mesurés 18,0 à 30,1 i/s, médiane 30) et V130 (vidéo WhatsApp, déclarée 30/1, mesurée 28,65 i/s) — V130 manquait dans la
  première version de ce rapport (correction de l'audit de cohérence, `AUDIT-COHERENCE-2026-10-31.md` §3). Ce n'est pas une perte.
- **Ignorées : 0.**
- **Incomplètes (mouvement non identifiable sur la majeure partie)** : V120 (0 % d'images exploitables — Modèle de workflow n8n (capture)).
- **Audio inaccessible (piste muette)** : 70 vidéos : les 69 enregistrements d'écran Behance/Vimeo
  (piste présente mais vide : −70 LUFS, crête ≈ −92 dBFS) et V121 (rendu DOTENDI sans son). Aucun son n'est déduit pour elles.
- **Fichiers trop courts pour une analyse utile** : V132 (2,5 s), V137 (1,3 s) — analysés mais sans valeur de référence.

## 3. Mouvements détectés

- **Mesuré** : 1163 segments de mouvement de cadre (≥ 0,4 s), 22 segments « cadre fixe, sujets en mouvement »,
  1055 segments quasi fixes ; **69 combinaisons distinctes** de 8 primitives
  (rapprochement, éloignement, cadre gauche/droite, haut/bas, rotation horaire/antihoraire).
- Chaque segment figure au registre avec timecodes, direction, vitesses (%/s, °/s), évolution (accélère, ralentit, constante),
  résidu et confiance. Le registre compte **1 185 lignes = 1 163 segments de mouvement + 22 segments « cadre fixe, sujets en
  mouvement »** (les 1 055 segments quasi fixes n'y figurent pas). Confiance : **26 lignes situées dans une plage vérifiée**
  (10 confirmées, 7 partielles, 4 contredites, 5 non confirmées), **104 de confiance moyenne** (non vues), **1 055 de confiance
  faible**. L'égalité « 1 055 quasi fixes » / « 1 055 faibles » est une coïncidence numérique vérifiée : ce sont deux ensembles
  disjoints (correction de l'audit de cohérence, §1).
- **Vérification visuelle (24 vidéos, 1 segment ou plus chacune)** : 10 confirmé, 6 partiel, 4 contredit, 4 non confirmé.

| Vidéo | Plage vérifiée | Verdict | Ce qui a été vu sur les images successives |
|---|---|---|---|
| V002 | 00:16.10–00:17.20 (6 i/s) | confirmé | Observation : le panneau d'interface se déplace vers la droite et le haut en grossissant ; la mesure (cadre vers la gauche et le bas + rapprochement) correspond. Limite : un seul calque domine l'image ; caméra virtuelle et déplacement de calque ne se distinguent pas. |
| V004 | 00:14.78–00:15.69 (7,7 i/s) | confirmé | Observation : la montre rétrécit continûment au centre ; le fond rose s'éclaircit jusqu'au blanc. Mesure confirmée : éloignement ≈ 60 %/s. Nature (caméra virtuelle ou échelle de l'objet) indiscernable sur fond uni. |
| V006 | 00:01.22–00:02.09 (8 i/s) | partiel | Observation : la page du menu achève de se rabattre et s'aplatit ; la pizza grossit légèrement ; de la vapeur apparaît. L'agrandissement mesuré (4,5 %/s) existe mais vient de l'objet (page), pas d'une caméra. |
| V017 | 00:50.11–00:51.20 (6,6 i/s) | confirmé | Observation : cadre fixe ; la femme se penche et entre dans la voiture. Mesure confirmée : cadre fixe, sujet en mouvement. |
| V018 | 00:00.00–00:01.75 (4 i/s) | confirmé | Observation : la Terre grossit et descend dans le cadre ; le rapprochement s'accélère vers 1,5 s. Mesure confirmée : rapprochement de 28 %/s puis 70 %/s (« accélère »). Sert de référence pour la convention de signe. |
| V019 | 00:04.08–00:05.04 (7,3 i/s) | contredit | Observation : vue en contre-plongée ; des boîtes et des papiers tombent vers la caméra et grossissent ; le cadre semble fixe. La mesure (cadre vers le haut + éloignement, résidu 1,75) ne décrit pas une caméra : ce sont des objets qui bougent. Résidu élevé = mesure non fiable. |
| V022 | 00:00.00–00:09.00 (1 i/s) | confirmé | Observation : cadre parfaitement fixe pendant toute la vidéo ; le sujet donne un coup de pied dans la porte vers 3 s ; les portes s'ouvrent entre 7 et 9 s sur une affiche du wrap. Mesure confirmée : aucune coupe, aucun mouvement de cadre. |
| V024 | 00:10.74–00:11.79 (6,8 i/s) | non confirmé | Observation : la mère mange une cuillerée tendue par l'enfant ; une phrase manuscrite (« Every firework needs a spark ») apparaît en fondu vers 11,5 s. L'éloignement mesuré (5 %/s) est trop faible pour être vu sur ces images. |
| V030 | 00:15.01–00:16.09 (6,6 i/s) | partiel | Observation : le texte « REALLY GOD HAIR » apparaît mot par mot au-dessus du flacon (animation typographique confirmée). Le rapprochement mesuré (8,6 %/s) est plausible mais peu visible. |
| V042 | 00:08.18–00:09.11 (7,5 i/s) | contredit | Observation : verre fixe ; la main gantée émiette des morceaux qui tombent ; la chantilly apparaît vers 8,98 s ; des mains montent en bas du cadre. La mesure (cadre vers le bas + rapprochement) attribue à la caméra le mouvement des objets. |
| V049 | 00:20.06–00:21.43 (5,1 i/s) ; 00:20.90–00:21.75 (12 i/s) | partiel | Observation : orbite continue de la caméra autour de la voiture, de l'arrière (20,9 s) à l'avant phares allumés (≈ 21,6 s), soit un demi-tour en ≈ 0,7 s. La mesure 2D (translation + rotation + rapprochement, résidu 4,98) ne nomme pas l'orbite ; la « coupe » mesurée à 21,52 s est un faux positif dû à l'allumage des phares. |
| V061 | 00:11.79–00:12.61 (8,6 i/s) ; 00:02.00–00:04.00 (8 i/s, contrôle des coupes) | partiel | Coupes mesurées à 2,25, 3,15 et 3,65 s : confirmées à une image près (noir puis gros plan de tondeuse, puis plan de dos, puis groupe). Le tilt vers le haut mesuré (6,8 %/s) n'est pas visible avec certitude. |
| V065 | 00:04.65–00:05.51 (8,2 i/s) | non confirmé | Observation : caisse dans un entrepôt, poussière ; cadre très proche d'une image à l'autre. Rapprochement mesuré faible (5,9 %/s) : non confirmé visuellement. |
| V073 | 00:36.71–00:37.64 (7,5 i/s) | contredit | Observation : gros plan fixe d'une athlète qui boit, puis coupe vers une piscine à ≈ 37,64 s (coupe mesurée à 37,66 s : confirmée). Le mouvement mesuré sur ce segment vient de la coupe en bordure : segment contaminé. |
| V078 | 00:05.35–00:06.81 (4,8 i/s) | partiel | Observation : les maillons du bracelet tournent et se déploient en arc dans le noir. La rotation mesurée (28 °/s) correspond à un mouvement visible, mais l'objet et la caméra virtuelle ne se distinguent pas. |
| V085 | 00:29.02–00:31.30 (3,1 i/s) | confirmé | Observation : plongeoir et nageuse ; le cadre se resserre lentement sur le sujet. Rapprochement lent mesuré (7,3 %/s, résidu 0,27) : confirmé. |
| V093 | 00:14.53–00:15.83 (5,4 i/s) | confirmé | Observation : forme 3D blanche et molle qui grossit légèrement dans le cadre. Rapprochement mesuré (12 %/s) : confirmé. |
| V098 | 00:57.02–01:00.52 (2 i/s) | partiel | Observation : horizon nocturne ; le logo PORSCHE apparaît vers 59 s. Rapprochement lent mesuré (9 %/s) : plausible mais peu visible ; apparition du logo confirmée. |
| V109 | 00:12.58–00:13.42 (8,6 i/s) | non confirmé | Observation : femme qui manipule une roue de hamster ; cadre presque identique d'une image à l'autre. Mouvement mesuré non visible. |
| V116 | 00:38.60–00:39.52 (7,5 i/s) | non confirmé | Observation : chaussure sur socle dans l'ombre, petite dans le cadre. Rotation mesurée (19 °/s) non visible avec certitude. |
| V118 | 00:11.63–00:13.62 (3,5 i/s) | confirmé | Observation : au-dessus d'un troupeau de zèbres, le ciel apparaît en haut du cadre et une tête de zèbre se lève. Cadre vers le haut mesuré (6,6 %/s, résidu 0,28) : cohérent. |
| V129 | 01:17.27–01:18.11 (8,2 i/s) | confirmé | Observation : compteur animé de 0+ à 9984+ « partenaires » en ≈ 0,85 s sur cadre fixe. Mesure confirmée : cadre fixe, contenu animé. |
| V133 | 00:05.44–00:07.50 (3,4 i/s) | confirmé | Observation : le joueur accroupi au centre rapetisse régulièrement ; le cadre s'élargit sur le gazon. Éloignement mesuré (9 %/s, résidu 0,44) : confirmé. |
| V139 | 00:10.61–00:11.53 (7,5 i/s) | contredit | Observation : fond flou fixe ; un badge de prix en forme de fleur surgit et grossit vers 11,27 s. La mesure (cadre vers la gauche + rapprochement) attribue à la caméra l'apparition d'un objet. |

**Enseignements de la vérification (observations, pas des règles) :**
1. Les 4 contradictions (V019, V042, V073, V139) viennent d'objets qui bougent (chute, ingrédients, pop-in) ou d'une coupe en
   bordure de segment : **la mesure globale attribue à la caméra le mouvement des objets**.
2. Les mouvements lents (< ≈ 8 %/s d'échelle, < ≈ 6 %/s de translation) ne sont généralement pas visibles sur des bandes de 2–9 i/s :
   ils restent « non confirmés ».
3. Une **orbite** (V049) n'est pas nommée par le modèle 2D ; elle apparaît comme translation + rotation + résidu très élevé.
4. Pan ≠ travelling et zoom ≠ dolly ne sont jamais distingués ; en motion design, caméra virtuelle et déplacement de calque non plus.

## 4. Changements de plans, transitions et effets de montage

- **Mesuré** : 1558 coupes franches ; médiane 13.9 coupes/min (vidéos > 5 s) ;
  192 changements progressifs probables ; 125 passages au noir ; 506 images figées ≥ 0,5 s.
- **Vérifié** : coupes exactes à une image près sur V061 (2,25, 3,15, 3,65 s) et V073 (37,66 s) ; aucune coupe et plan fixe intégral
  sur V022 ; **faux positif** sur V049 (21,52 s, allumage de phares pendant une orbite).
- **Effets de montage et d'animation vus sur images successives** : apparition typographique mot par mot (V030 ≈ 15,2–16,1 s),
  phrase en fondu (V024 ≈ 11,5 s), compteur animé (V129 01:17.3–01:18.1), apparition par agrandissement (V139 ≈ 11,3 s),
  apparition de logo (V098 ≈ 59 s), rapprochement accéléré continu (V018 0–2 s).
- **Non établis** : speed ramps, ralentis, accélérés. L'indicateur « accélère/ralentit » porte sur la vitesse du cadre, pas sur la
  vitesse de lecture ; aucun ralenti n'a été confirmé visuellement. Les « changements progressifs » de 0,1 s sont plus probablement
  des mouvements rapides que des fondus (V095).

## 5. Audio : mesures et interprétations séparées

**Mesures (70 vidéos non muettes)**
- Sonie intégrée médiane -14.6 LUFS (min -23.5, max -7.2) ; LRA médiane 2.8 LU.
- True peak > −1 dBTP : 45 vidéos (risque d'écrêtage) ; RMS médian -16.6 dB.
- Silences (< −50 dB, ≥ 0,3 s) : 12 vidéos en contiennent.
- Transitoires (attaques brusques d'énergie, horodatées) : 1377.
- Pulsation régulière (autocorrélation) : 34 vidéos, toutes à confiance faible ou moyenne.
- Synchronisation : médiane 20 % des coupes à ±80 ms d'un événement sonore, contre ≈ 14 % attendu au hasard.

**Interprétations (hypothèses, non confirmées à l'écoute)**
- Nature des transitoires (grave = impact probable, aigu = clic probable) : classement spectral, non validé.
- **Classifieur « whoosh » invalidé** : sur V030, les « souffles » détectés coïncident avec des structures harmoniques mobiles
  (voix probable) visibles au spectrogramme. Il est renommé « variation large bande, nature non déterminée ». **Aucun whoosh,
  riser ou sweep n'est affirmé dans les fiches.**
- **Détecteur de voix invalidé** (0 % sur V030 malgré une voix probable au spectrogramme) : aucune conclusion sur la voix.
- Lecture de spectrogramme (examen visuel de la représentation, pas écoute) : V018 = nappe tonale grave 0–4,4 s puis pulsation
  régulière à partir de ≈ 7,7 s, courtes coupures du signal vers 5,0 / 6,0 / 9,6 / 12,3 / 14,4 s ; V030 = ambiance continue grave
  et passages harmoniques compatibles avec une voix.

## 6. Spectrogrammes

- 140/140 générés sans erreur (`showspectrumpic` 1200×300, échelle log), dans le dossier de travail de la session
  (`…/scratchpad/p2/raw/Vxxx.spec.png`, non versionné).
- 70 d'entre eux représentent une piste muette (image vide de contenu) : générés, sans valeur d'analyse.
- **Erreur corrigée en cours de route** : la première passe (`-map 0:a -lavfi`) échouait pour toutes les vidéos (« Encoder not found »,
  sortie audio au lieu d'image) ; la passe séparée `-filter_complex [0:a:0]showspectrumpic` a réussi pour 140/140.
- **Examinés à l'œil** : 2 (V018, V030).

## 7. Doublons : 16 copies envoyées à la Corbeille Windows

Méthode : empreintes SHA-256 recalculées avant tout retrait ; exemplaire conservé et copie revérifiés juste avant l'envoi ;
`Microsoft.VisualBasic.FileIO.FileSystem.DeleteFile(..., SendToRecycleBin)` (récupérable) ; aucune suppression définitive.
Références internes cherchées : dépôt DOTENDI, `workspace/`, `studio/`, texte et relations des 3 docx → aucune hors des rapports d'audit.

| Copie retirée (Corbeille) | Exemplaire conservé | SHA-256 | Statut |
|---|---|---|---|
| 0c5be31b30f1e9378f1e7795651d421d (1).webp | 0c5be31b30f1e9378f1e7795651d421d.webp | `10509ed148ac8de6cb471ceae87f8f2423fa3aef17d22457d539adca3758e517` | envoyé à la Corbeille |
| 13cd873b5e5f301d95e1515b2cc9d487 (1).webp | 13cd873b5e5f301d95e1515b2cc9d487.webp | `6b802767eb6f4ac27bea93e9d57cc4239452c9863b45157c14e7ab4cf53f3324` | envoyé à la Corbeille |
| 1462dd39b8c20b3ab97709c758a098ec (1).webp | 1462dd39b8c20b3ab97709c758a098ec.webp | `533438c7d1718b677bea201f16725c9d49c23ad5e3139ada414298a28d5f3ef9` | envoyé à la Corbeille |
| 1wd2v16gc202gx7tmcy51p7m6blb (1).jpg | 1wd2v16gc202gx7tmcy51p7m6blb.jpg | `143c906684e27ec36e867af2f4d7838d99c9e9e6618c0e833bdfab966c319a2f` | envoyé à la Corbeille |
| 4c85122964528913c0b28c6d6a9acc53 (1).webp | 4c85122964528913c0b28c6d6a9acc53.webp | `4f94c3c6249e2f16952dab007b055d57cad9cb0170b72638cbd600530725d1a3` | envoyé à la Corbeille |
| 6d95ce76b9caeea5f4fa63a1890803a8 (1).webp | 6d95ce76b9caeea5f4fa63a1890803a8.webp | `2ab6ecb3cd97db84c8749e6c4636f9d7f90ad7b793bfec48fa5e3cc5a10c6988` | envoyé à la Corbeille |
| a2q5zxropbdoyg6bz3plkqp1ajg9 (1).png | a2q5zxropbdoyg6bz3plkqp1ajg9.png | `9ac10bc504491b1dd160fe079f80a7964457341d7fc4700b2763e3c4ae737cf3` | envoyé à la Corbeille |
| d74490d0259bc080352bddc8f472e91d (1).webp | d74490d0259bc080352bddc8f472e91d.webp | `9ef6a569a3ccb8ee1805e0edc1661c08685e1e5804ebf43844a28bacfc9c9ea8` | envoyé à la Corbeille |
| fxq9dct3blolhnzo0eh05bdv6ui0 (1).jpg | fxq9dct3blolhnzo0eh05bdv6ui0.jpg | `918965fcd4bd8667e18dea0bddc134ebbbd0b6a1d92525bce51ed337da88ab44` | envoyé à la Corbeille |
| jochj6ukledidn8tcxbp8dalr0ip (1).jpg | jochj6ukledidn8tcxbp8dalr0ip.jpg | `ea7b28200206bbea56015fee974e3aa41766ccec6b54b2c4be08c720152f90e4` | envoyé à la Corbeille |
| tx7e87qqqwb69fur92s4ija77f7z (1).jpg | tx7e87qqqwb69fur92s4ija77f7z.jpg | `6f772736697b8ff60e99d9d4882f9c1d026aef18a11d1d8a237a4b73d8e81a28` | envoyé à la Corbeille |
| w5zkh4mk33yodt380fpzcwjhk47t (1).png | w5zkh4mk33yodt380fpzcwjhk47t.png | `71f54e2c59c6e2ae1cff206ff85a439479c59a69ce49c4bb58a5641093d8fa29` | envoyé à la Corbeille |
| wg3sjaw4h78oug8y2oyfmtr6yp7d (1).jpg | wg3sjaw4h78oug8y2oyfmtr6yp7d.jpg | `400be990697d24a9af53433736f1c61ed82e4e08f2a7eab4a904251d4d346a64` | envoyé à la Corbeille |
| xztgvvqvpmj5djpjp865lblzqa6e (1).png | xztgvvqvpmj5djpjp865lblzqa6e.png | `e12e1060f285676e515cb31346b0542b545419dde84cedf06866ba6ce58d0b7f` | envoyé à la Corbeille |
| Snapchat-83502644.mp4 | 0f48a2ac-d1e9-42e3-a9be-8148ca5b89bf.mp4 | `657cf9ccbfab0582ca2db97e881fc20c1182519527af090a39162594823694e0` | envoyé à la Corbeille |
| showreel-boucle-20261020-013735 (1).mp4 | showreel-boucle-20261020-013735.mp4 | `8047f6e5fe23ea7b54985441892b6ae92ef0c27441c1bd672d45698e979da7af` | envoyé à la Corbeille |

Contrôle après retrait : 239 fichiers restants identiques octet pour octet à l'inventaire initial ; 16 absents = exactement les 16 copies
ci-dessus ; 0 fichier modifié.

## 8. Fichier conservé temporairement (groupe V119)

- `C:\Users\PC\Downloads\PUB\showreel-boucle-20261020-013735 (1).mp4` (SHA-256 `8047f6e5fe23ea7b54985441892b6ae92ef0c27441c1bd672d45698e979da7af`,
  1 606 061 octets) : conservé pendant la mesure de V119, puis **envoyé à la Corbeille le 31/10/2026 à 12:37 sur validation explicite**,
  après revérification de son empreinte et de celle de l’exemplaire conservé `showreel-boucle-20261020-013735.mp4` (identiques).

---

## Bilan chiffré

| Indicateur | Valeur |
|---|---|
| Vidéos traitées (toutes passes, toute la durée) | 140 / 140 |
| Vidéos validées visuellement sur images successives | 24 (10 confirmé, 6 partiel, 4 contredit, 4 non confirmé) |
| Vidéos analysées automatiquement sans vérification visuelle | 116 |
| Vidéos incomplètes (mouvement non identifiable) | 1 (V120) |
| Vidéos à audio inaccessible | 70 |
| Vidéos échouées | 0 |
| Fiches vidéo générées | 140 |
| Mouvements au registre | 1 185 lignes (1 163 mouvements + 22 cadre fixe/sujets mobiles) : 26 en plage vérifiée dont 10 confirmées, 104 moyenne, 1 055 faible ; 69 combinaisons distinctes |
| Fiches de bibliothèque ajoutées (statut « à étudier ») | 20 |
| Spectrogrammes générés | 140 / 140 (70 exploitables, 2 examinés) |
| Doublons vérifiés par SHA-256 | 16 groupes, 16 copies identiques, 16 en Corbeille (dont V119 sur validation) |
| Médias sources modifiés | 0 (fichiers restants revérifiés par SHA-256) |
