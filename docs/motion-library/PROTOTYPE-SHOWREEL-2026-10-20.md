# Prototype « Showreel en boucle » — rapport du 20/10/2026

Inspiré de la référence 1 (`pm-01-showreel-15s`, corps identique aux références 4 et 7). Objectif : rendre
disponibles les cinq capacités marquées ✗ dans sa fiche. Rien n'est commité.

## Les cinq capacités
| Capacité | Réalisation | Preuve |
|---|---|---|
| Morphing de formes et de texte | `src/motion/fx/morph.ts` : formes = rayon en fonction de l'angle (96 points, mêmes angles pour toutes les formes) ; texte = plus longue sous-suite commune, lettres communes qui glissent, autres qui se replient ou se déplient (aucune opacité) ; largeurs des capitales par lettre | tests + images f0–f449 |
| Passage 2D → 3D | CSS 3D (perspective, `preserve-3d`) : la carte bascule, les barres deviennent des colonnes extrudées (dessus + 4 côtés) ; sans WebGL | images f250–f345 |
| Bande-son générée en code, 120 BPM | `src/motion/fx/synth.ts` : grosse caisse sur chaque temps, charleston, basse, montée, impacts aux changements de scène ; WAV `data:` lu par `<Audio>`. **Pas Web Audio** : un son joué en direct n'est pas capturé par le rendu Remotion ; la synthèse PCM applique les mêmes principes | synthèse : 29/29 temps à 0 ms |
| Flou de mouvement par sous-images | composition `ShowreelBoucleSousImages` à 90 i/s → `ffmpeg tmix` (3 → 1) à l'export (`src/motion/fx/tmix.ts`, `src/server/motion-export.ts`) | traînées visibles sur les mouvements rapides |
| Boucle | état pur `showreelState(t)` ; la fin se replie dans le cercle du début | f0 = f449 et 3 premières = 3 dernières sous-images, **identiques au pixel** (PNG) |

## Export par l'application
Bouton « Exporter en MP4 » de `/motion` → `workspace/exports/motion/showreel-boucle-20261020-013735.mp4` :
H.264 1920×1080, 30 i/s, 450 images, 15,000 s, AAC 48 kHz, 1,6 Mo ; rendu 252 s + tmix 27,6 s ; −15,5 LUFS,
crête −3,9 dBTP. Le worker n'a reçu qu'un ajout : `ShowreelBoucleSousImages` dans sa liste fermée.

## Défauts restants
- **Son décalé de +40 ms dans le MP4** (constant sur les 29 temps) alors que la synthèse est exacte : introduit par
  la chaîne d'export (rééchantillonnage / encodage AAC de Remotion). À diagnostiquer : peut concerner tous les exports.
- Première et dernière images du MP4 non identiques au bit près (PSNR 49 dB) : compression H.264 (image I contre
  image P) ; identiques au pixel avant encodage.
- Flou à 3 sous-images : sur les mouvements très rapides (balayages, bascule de la carte), on voit 3 copies au lieu
  d'une traînée continue. Plus de sous-images = rendu proportionnellement plus long.
- 30 i/s au lieu de 60 ; police Archivo au lieu de Geist / Inter (non présentes dans le dépôt).
- Fins de mouvements exponentiels presque immobiles sur 2 à 7 images (toujours < 0,5 s, testé).

## Tests
423 exécutés, 423 réussis (dont 8 `showreel-boucle.test.ts`) ; typecheck et lint sans erreur.
