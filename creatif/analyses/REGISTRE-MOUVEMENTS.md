# Registre des mouvements mesurés (31/10/2026)

Une ligne = un segment de mouvement mesuré automatiquement (vidstabdetect + ajustement d'une similitude 2D, voir
`RAPPORT-VALIDATION-AUDIOVISUEL-2026-10-31.md`). Vitesses : % de la largeur d'image par seconde (horizontal, vertical),
% d'agrandissement par seconde (échelle), degrés par seconde (rotation). Sens = point de vue de la caméra (réelle ou
virtuelle). Pan/travelling, zoom/dolly, caméra/calque ne sont PAS distingués.

Confiance : **vérifiée** = segment contrôlé sur images successives (verdict entre parenthèses) ; **moyenne** = résidu
< 0,7, vitesse au-dessus du seuil de visibilité, hors capture d'écran et loin d'une coupe ; **faible** = tout le reste
(dont résidu ≥ 1 : objets ou parallaxe probables). La vérification visuelle a contredit les mesures sur 4 des 24 vidéos contrôlées : une
mesure n'est pas une observation.

| Vidéo | Début | Fin | Durée | Mouvement | Horiz. | Vert. | Échelle | Rot. | Évolution | Résidu | Confiance |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [V001](videos/V001.md) | 00:02.70 | 00:03.33 | 0.63 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.16 | 25.64 | 5.7 | -0.23 | ralentit | 0.73 | faible |
| [V001](videos/V001.md) | 00:03.33 | 00:03.90 | 0.57 | cadre vers le bas (tilt ou pedestal) | 0.18 | 18.66 | 0.75 | 0.08 | accélère | 0.51 | moyenne |
| [V001](videos/V001.md) | 00:04.27 | 00:04.77 | 0.5 | cadre vers le bas (tilt ou pedestal) | 0.73 | 37.27 | -1.31 | -0.13 | ralentit | 0.5 | moyenne |
| [V002](videos/V002.md) | 00:14.57 | 00:15.33 | 0.77 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.2 | 28.44 | -30.52 | 6.87 | ralentit | 0.74 | faible |
| [V002](videos/V002.md) | 00:16.23 | 00:17.10 | 0.87 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -13.82 | 16.32 | 32.82 | 0.05 | constante | 0.79 | vérifiée (confirmé) |
| [V002](videos/V002.md) | 00:18.47 | 00:18.90 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -25.36 | -20.54 | -40.1 | -13.75 | ralentit | 3.7 | faible |
| [V002](videos/V002.md) | 00:24.73 | 00:25.13 | 0.4 | cadre vers la droite (pan ou travelling) | 56.71 | 0.28 | 0.01 | 0.86 | constante | 0.11 | moyenne |
| [V002](videos/V002.md) | 00:25.53 | 00:26.00 | 0.47 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 6.7 | 0.05 | -30.68 | 0.04 | ralentit | 0.21 | moyenne |
| [V002](videos/V002.md) | 00:29.20 | 00:29.60 | 0.4 | éloignement (zoom arrière ou dolly-out) | -0.67 | 0.56 | -22.77 | -0.68 | accélère | 0.45 | moyenne |
| [V003](videos/V003.md) | 00:03.04 | 00:03.54 | 0.5 | rapprochement (zoom avant ou dolly-in) | -0.16 | -0.27 | 25.09 | 0.52 | — | 0.33 | moyenne |
| [V003](videos/V003.md) | 00:23.46 | 00:24.04 | 0.58 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 5.85 | 1.05 | -40.01 | -45.86 | constante | 2.78 | faible |
| [V003](videos/V003.md) | 00:24.38 | 00:24.79 | 0.42 | cadre vers le haut (tilt ou pedestal) + rotation antihoraire du cadre (roll) | -0.56 | -21.17 | 0.08 | -10.2 | accélère | 0.74 | faible |
| [V003](videos/V003.md) | 00:30.25 | 00:30.67 | 0.42 | cadre vers le haut (tilt ou pedestal) | 0.51 | -8.54 | -0.66 | 1.5 | ralentit | 0.3 | moyenne |
| [V003](videos/V003.md) | 00:32.46 | 00:32.92 | 0.46 | éloignement (zoom arrière ou dolly-out) | 0.81 | 0.16 | -34.56 | -0.32 | — | 0.31 | moyenne |
| [V003](videos/V003.md) | 00:33.33 | 00:33.83 | 0.5 | éloignement (zoom arrière ou dolly-out) | -0.1 | 0.07 | -21.4 | 0.6 | — | 0.4 | moyenne |
| [V003](videos/V003.md) | 00:41.33 | 00:41.83 | 0.5 | éloignement (zoom arrière ou dolly-out) | 1.26 | -0.26 | -24.84 | 0.31 | — | 0.33 | moyenne |
| [V004](videos/V004.md) | 00:03.10 | 00:03.77 | 0.67 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 40 | 25.62 | -109.25 | -67.54 | constante | 11.47 | faible |
| [V004](videos/V004.md) | 00:03.93 | 00:04.40 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 17.14 | -5.55 | -35.78 | -18.23 | accélère | 3.81 | faible |
| [V004](videos/V004.md) | 00:05.50 | 00:05.93 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 36.33 | 16.5 | 130.19 | 21.86 | ralentit | 3.98 | faible |
| [V004](videos/V004.md) | 00:12.23 | 00:12.73 | 0.5 | rapprochement (zoom avant ou dolly-in) | -0.03 | 0.31 | 42.22 | 1.46 | constante | 0.87 | faible |
| [V004](videos/V004.md) | 00:13.27 | 00:13.70 | 0.43 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.13 | 21.79 | 47.27 | -0.82 | accélère | 0.88 | faible |
| [V004](videos/V004.md) | 00:14.93 | 00:15.67 | 0.73 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.01 | -4.2 | -59.82 | 1.25 | constante | 0.69 | vérifiée (confirmé) |
| [V004](videos/V004.md) | 00:16.67 | 00:17.13 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.29 | -1.04 | -14.85 | 0.15 | constante | 0.62 | moyenne |
| [V004](videos/V004.md) | 00:34.27 | 00:34.70 | 0.43 | cadre vers le bas (tilt ou pedestal) | -0.06 | 27.04 | 1.32 | 1.68 | accélère | 0.57 | moyenne |
| [V005](videos/V005.md) | 00:02.42 | 00:02.88 | 0.46 | éloignement (zoom arrière ou dolly-out) | -0.98 | 0.25 | -4.5 | -0.95 | constante | 0.32 | faible |
| [V005](videos/V005.md) | 00:10.97 | 00:12.30 | 1.33 | rapprochement (zoom avant ou dolly-in) | -0.21 | -0.3 | 19.37 | -0.46 | — | 0.31 | moyenne |
| [V006](videos/V006.md) | 00:00.63 | 00:01.03 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 29.4 | -5.27 | 5.59 | -23.33 | ralentit | 2.7 | faible |
| [V006](videos/V006.md) | 00:01.37 | 00:02.07 | 0.7 | rapprochement (zoom avant ou dolly-in) | 0.11 | -1 | 4.45 | 0.29 | constante | 0.53 | vérifiée (partiel) |
| [V007](videos/V007.md) | 00:03.27 | 00:03.94 | 0.67 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -10.5 | 0.15 | -6.7 | -2.38 | constante | 1.58 | faible |
| [V007](videos/V007.md) | 00:04.89 | 00:05.29 | 0.4 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0.95 | 0.48 | 52.18 | 7.8 | — | 0.76 | faible |
| [V007](videos/V007.md) | 00:07.45 | 00:07.85 | 0.4 | éloignement (zoom arrière ou dolly-out) | -0.31 | 0.02 | -19.67 | 0.18 | — | 0.3 | faible |
| [V007](videos/V007.md) | 00:08.80 | 00:09.20 | 0.4 | rapprochement (zoom avant ou dolly-in) | -1.14 | 0.46 | 4.17 | -0.58 | constante | 0.82 | faible |
| [V007](videos/V007.md) | 00:13.55 | 00:14.69 | 1.15 | rapprochement (zoom avant ou dolly-in) | 0.61 | 0.84 | 14.36 | -0.48 | constante | 0.52 | faible |
| [V007](videos/V007.md) | 00:17.93 | 00:18.81 | 0.88 | rapprochement (zoom avant ou dolly-in) | -0.11 | -0.34 | 4.13 | 0.71 | — | 0.37 | faible |
| [V007](videos/V007.md) | 00:19.18 | 00:19.61 | 0.44 | rapprochement (zoom avant ou dolly-in) | -0.46 | 0.06 | 4.1 | -0.31 | — | 0.29 | faible |
| [V007](videos/V007.md) | 00:20.86 | 00:21.27 | 0.4 | rapprochement (zoom avant ou dolly-in) | -2.35 | -0.25 | 4.1 | 0.59 | constante | 0.63 | faible |
| [V007](videos/V007.md) | 00:23.19 | 00:23.76 | 0.57 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -1.09 | -1.62 | -5.84 | 6.9 | ralentit | 0.75 | faible |
| [V007](videos/V007.md) | 00:28.75 | 00:29.66 | 0.91 | éloignement (zoom arrière ou dolly-out) | -0.98 | 1.23 | -31.71 | -0.03 | ralentit | 1 | faible |
| [V007](videos/V007.md) | 00:39.43 | 00:39.83 | 0.4 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0.03 | 0.53 | 3.63 | 6.99 | — | 0.21 | faible |
| [V008](videos/V008.md) | 00:01.83 | 00:02.66 | 0.83 | éloignement (zoom arrière ou dolly-out) | -0.23 | -0.37 | -15.44 | -0.43 | — | 0.5 | faible |
| [V008](videos/V008.md) | 00:05.49 | 00:06.29 | 0.8 | éloignement (zoom arrière ou dolly-out) | -1.1 | 0.51 | -19.96 | -0.16 | ralentit | 0.44 | faible |
| [V008](videos/V008.md) | 00:07.39 | 00:07.92 | 0.53 | rapprochement (zoom avant ou dolly-in) | 2.07 | 1.06 | 5.88 | 0.85 | constante | 0.62 | faible |
| [V008](videos/V008.md) | 00:08.65 | 00:09.15 | 0.5 | rapprochement (zoom avant ou dolly-in) | -1.87 | 0.53 | 5.48 | -2.48 | accélère | 0.36 | faible |
| [V008](videos/V008.md) | 00:11.71 | 00:12.71 | 1 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -14.75 | -12.26 | -59.34 | 24.16 | accélère | 2.75 | faible |
| [V008](videos/V008.md) | 00:13.58 | 00:14.14 | 0.57 | rapprochement (zoom avant ou dolly-in) | 1.99 | -0.02 | 6.42 | -0.45 | ralentit | 0.29 | faible |
| [V008](videos/V008.md) | 00:23.69 | 00:24.36 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -26.77 | 14.09 | 75.7 | 19.52 | accélère | 3.04 | faible |
| [V008](videos/V008.md) | 00:25.06 | 00:25.52 | 0.47 | rapprochement (zoom avant ou dolly-in) | 0.89 | -1.67 | 6.6 | 2.84 | constante | 0.44 | faible |
| [V008](videos/V008.md) | 00:26.82 | 00:27.35 | 0.53 | éloignement (zoom arrière ou dolly-out) | -1.39 | 0.33 | -7.14 | 0.85 | constante | 0.4 | faible |
| [V008](videos/V008.md) | 00:28.65 | 00:29.42 | 0.77 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 10.66 | 28.04 | 46.59 | -48.07 | accélère | 2.25 | faible |
| [V008](videos/V008.md) | 00:33.54 | 00:34.11 | 0.57 | éloignement (zoom arrière ou dolly-out) | 2.24 | 1.72 | -4.67 | -0.47 | constante | 0.6 | faible |
| [V008](videos/V008.md) | 00:34.91 | 00:35.37 | 0.47 | rapprochement (zoom avant ou dolly-in) | 0.15 | -0.1 | 3.84 | 2.91 | constante | 0.46 | faible |
| [V008](videos/V008.md) | 00:36.67 | 00:37.47 | 0.8 | éloignement (zoom arrière ou dolly-out) | 1.22 | -0.23 | -9.08 | -1.16 | constante | 0.45 | faible |
| [V008](videos/V008.md) | 00:38.24 | 00:38.74 | 0.5 | rapprochement (zoom avant ou dolly-in) | -0.54 | -0.24 | 9.07 | 1.39 | accélère | 0.43 | faible |
| [V008](videos/V008.md) | 00:39.03 | 00:39.50 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -16.21 | 8.12 | -66.4 | -17.26 | ralentit | 2.42 | faible |
| [V008](videos/V008.md) | 00:39.87 | 00:40.30 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -16.84 | 0.67 | -76.81 | -10.33 | accélère | 2.26 | faible |
| [V009](videos/V009.md) | 00:02.75 | 00:03.63 | 0.87 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -8.45 | 24.62 | -63.7 | -18.12 | accélère | 1.7 | faible |
| [V009](videos/V009.md) | 00:04.60 | 00:05.00 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 6.82 | -22.08 | 66.04 | -28.72 | constante | 1.33 | faible |
| [V009](videos/V009.md) | 00:08.93 | 00:09.33 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -13.5 | -6.59 | 34.62 | 24.11 | constante | 2.65 | faible |
| [V009](videos/V009.md) | 00:10.00 | 00:10.41 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -18.97 | 13.44 | -19.15 | -14.09 | constante | 2.12 | faible |
| [V009](videos/V009.md) | 00:17.56 | 00:18.13 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -6.86 | -9.13 | -45.97 | -22.37 | constante | 0.78 | faible |
| [V009](videos/V009.md) | 00:18.76 | 00:19.23 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -29.77 | 23.93 | 46.49 | -74.56 | constante | 3.64 | faible |
| [V009](videos/V009.md) | 00:19.77 | 00:20.21 | 0.44 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.79 | 0.19 | -55.12 | -30.7 | constante | 0.96 | faible |
| [V009](videos/V009.md) | 00:20.71 | 00:21.21 | 0.5 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -1.72 | 6.26 | 50.05 | -53.87 | constante | 1.11 | faible |
| [V009](videos/V009.md) | 00:22.89 | 00:23.60 | 0.7 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 8.24 | -14.17 | 159.59 | 13.68 | constante | 2.7 | faible |
| [V009](videos/V009.md) | 00:26.25 | 00:26.65 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 10.23 | 9.4 | -35.16 | 13.28 | constante | 1.98 | faible |
| [V009](videos/V009.md) | 00:34.47 | 00:35.28 | 0.81 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -0.3 | 0.44 | 16.36 | 8.18 | ralentit | 0.62 | faible |
| [V009](videos/V009.md) | 00:35.28 | 00:36.96 | 1.68 | rapprochement (zoom avant ou dolly-in) | -1.25 | 0.76 | 10.51 | -0.51 | ralentit | 0.32 | faible |
| [V010](videos/V010.md) | 00:06.73 | 00:07.50 | 0.77 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 33.99 | -8.54 | -60.46 | -8.02 | constante | 2.11 | faible |
| [V010](videos/V010.md) | 00:10.67 | 00:11.13 | 0.47 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 14.01 | 0.16 | -62.3 | -0.38 | constante | 1.54 | faible |
| [V010](videos/V010.md) | 00:22.87 | 00:23.27 | 0.4 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0.78 | 6.84 | 9.47 | 7.9 | ralentit | 0.58 | moyenne |
| [V013](videos/V013.md) | 00:00.73 | 00:01.13 | 0.4 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.07 | 22.38 | -8.83 | 0.73 | constante | 3.61 | faible |
| [V013](videos/V013.md) | 00:06.33 | 00:06.73 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 53.87 | 12.49 | 13.34 | 11.25 | constante | 5.37 | faible |
| [V014](videos/V014.md) | 00:00.03 | 00:00.47 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 10.84 | 0.5 | 13.92 | -29.71 | ralentit | 2.88 | faible |
| [V014](videos/V014.md) | 00:10.07 | 00:10.57 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 110.4 | -22.06 | -44.62 | 24.06 | accélère | 5.37 | faible |
| [V014](videos/V014.md) | 00:10.67 | 00:11.47 | 0.8 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 38.82 | -0.31 | -89.26 | 0.3 | ralentit | 0.69 | moyenne |
| [V014](videos/V014.md) | 00:14.00 | 00:14.83 | 0.83 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 40.09 | -0.32 | -5.47 | -5.68 | constante | 0.67 | faible |
| [V014](videos/V014.md) | 00:16.83 | 00:17.33 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 22.02 | -5.02 | -27.45 | -14.45 | constante | 1.37 | faible |
| [V016](videos/V016.md) | 00:02.25 | 00:02.67 | 0.42 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.31 | 44.22 | -6.32 | -1.49 | ralentit | 0.73 | faible |
| [V016](videos/V016.md) | 00:04.46 | 00:05.08 | 0.63 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 7.53 | 7.21 | 28.85 | -0.1 | constante | 0.57 | moyenne |
| [V016](videos/V016.md) | 00:09.33 | 00:09.75 | 0.42 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.23 | 18.56 | 11.34 | 2.43 | constante | 2.13 | faible |
| [V016](videos/V016.md) | 00:11.54 | 00:12.00 | 0.46 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -1.16 | -4.44 | -14.97 | 7.45 | constante | 1.06 | faible |
| [V016](videos/V016.md) | 00:19.63 | 00:20.21 | 0.58 | cadre vers la droite (pan ou travelling) | 14.18 | 0.51 | 0.97 | -0.64 | ralentit | 0.57 | faible |
| [V016](videos/V016.md) | 00:25.46 | 00:25.88 | 0.42 | rapprochement (zoom avant ou dolly-in) | 1.92 | 0.04 | 3.74 | -0.07 | constante | 0.34 | faible |
| [V017](videos/V017.md) | 00:05.09 | 00:05.84 | 0.75 | éloignement (zoom arrière ou dolly-out) | 0.04 | 0.93 | -7.76 | -0.54 | constante | 0.81 | faible |
| [V017](videos/V017.md) | 00:09.97 | 00:10.47 | 0.5 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -0.47 | 4.29 | 3.74 | 6.58 | constante | 0.82 | faible |
| [V017](videos/V017.md) | 00:19.44 | 00:20.02 | 0.58 | éloignement (zoom arrière ou dolly-out) | -1.35 | -0.19 | -4.74 | 0.99 | constante | 0.38 | faible |
| [V017](videos/V017.md) | 00:25.48 | 00:25.90 | 0.42 | cadre fixe, sujets/objets en mouvement | -1.11 | 0.16 | 1.21 | 0.18 | — | 0.41 | faible |
| [V017](videos/V017.md) | 00:28.95 | 00:29.40 | 0.46 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 22.93 | 16.22 | -19.88 | -16.18 | constante | 4.69 | faible |
| [V017](videos/V017.md) | 00:37.87 | 00:38.33 | 0.46 | cadre vers la droite (pan ou travelling) | 6.82 | -0.42 | 0.94 | 0.35 | constante | 0.57 | faible |
| [V017](videos/V017.md) | 00:47.63 | 00:48.38 | 0.75 | cadre fixe, sujets/objets en mouvement | -0.25 | -0.01 | -0.02 | -0.26 | — | 0.36 | faible |
| [V017](videos/V017.md) | 00:50.26 | 00:51.18 | 0.92 | cadre fixe, sujets/objets en mouvement | -0.01 | -0.02 | -0.31 | 0.06 | — | 0.2 | vérifiée (confirmé) |
| [V017](videos/V017.md) | 00:53.93 | 00:54.43 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) | -5.33 | 4.17 | -1.15 | 2.53 | constante | 1.14 | faible |
| [V017](videos/V017.md) | 00:54.80 | 00:55.60 | 0.79 | cadre vers la gauche (pan ou travelling) | -5.73 | 0.81 | 0.78 | 2.83 | constante | 0.89 | faible |
| [V017](videos/V017.md) | 00:56.14 | 00:56.85 | 0.71 | cadre fixe, sujets/objets en mouvement | -0.12 | -0.2 | 0.46 | 0.16 | accélère | 0.43 | faible |
| [V018](videos/V018.md) | 00:00.23 | 00:01.53 | 1.3 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 2.04 | -5.49 | 28.34 | 1.06 | accélère | 0.79 | vérifiée (confirmé) |
| [V018](videos/V018.md) | 00:01.53 | 00:02.00 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 3.73 | -11.28 | 70.47 | 2.71 | constante | 1.48 | vérifiée (confirmé) |
| [V018](videos/V018.md) | 00:04.73 | 00:05.37 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -8.31 | 10.23 | 73.29 | -9.26 | ralentit | 2.12 | faible |
| [V018](videos/V018.md) | 00:06.07 | 00:07.10 | 1.03 | rapprochement (zoom avant ou dolly-in) | 1.21 | -0.63 | 14.52 | 0.14 | constante | 0.47 | moyenne |
| [V018](videos/V018.md) | 00:09.60 | 00:10.27 | 0.67 | rapprochement (zoom avant ou dolly-in) | -0.48 | 0.77 | 6.43 | 0.42 | constante | 0.7 | faible |
| [V019](videos/V019.md) | 00:01.57 | 00:02.03 | 0.47 | rapprochement (zoom avant ou dolly-in) | -0.21 | -1.63 | 4.33 | 0.02 | constante | 1 | faible |
| [V019](videos/V019.md) | 00:02.23 | 00:02.83 | 0.6 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.97 | -14.96 | 20 | -0.03 | accélère | 2.75 | faible |
| [V019](videos/V019.md) | 00:04.23 | 00:05.03 | 0.8 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.51 | -12.68 | -14.22 | -1.35 | constante | 1.75 | vérifiée (contredit) |
| [V020](videos/V020.md) | 00:01.37 | 00:02.00 | 0.63 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 23.17 | 37.13 | -34.44 | -21.07 | ralentit | 3.98 | faible |
| [V020](videos/V020.md) | 00:02.40 | 00:03.30 | 0.9 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 1.16 | -7.44 | 52.24 | 7.97 | ralentit | 0.84 | faible |
| [V020](videos/V020.md) | 00:05.77 | 00:06.40 | 0.63 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 25.08 | 10.71 | -15.33 | -6.94 | accélère | 0.8 | faible |
| [V020](videos/V020.md) | 00:07.27 | 00:07.70 | 0.43 | cadre vers le bas (tilt ou pedestal) | 0 | 10.29 | -1.27 | 0.3 | constante | 0.3 | moyenne |
| [V020](videos/V020.md) | 00:07.83 | 00:08.27 | 0.43 | cadre vers le bas (tilt ou pedestal) | -0.1 | 16.88 | -1.46 | -1.52 | constante | 0.42 | moyenne |
| [V020](videos/V020.md) | 00:08.27 | 00:08.83 | 0.57 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.3 | 12.32 | -9.4 | 0.2 | constante | 0.52 | moyenne |
| [V020](videos/V020.md) | 00:10.53 | 00:11.00 | 0.47 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 13.73 | -0.33 | -38.53 | -0.69 | ralentit | 1.09 | faible |
| [V021](videos/V021.md) | 00:04.46 | 00:04.96 | 0.5 | cadre fixe, sujets/objets en mouvement | 0.09 | 0.33 | 0.36 | -1.11 | constante | 0.49 | faible |
| [V021](videos/V021.md) | 00:10.92 | 00:11.58 | 0.67 | cadre fixe, sujets/objets en mouvement | 0.12 | 0.46 | 0.06 | 0.42 | accélère | 0.54 | faible |
| [V021](videos/V021.md) | 00:17.58 | 00:18.00 | 0.42 | éloignement (zoom arrière ou dolly-out) | -0.79 | -0.76 | -5.43 | -0.34 | ralentit | 0.49 | faible |
| [V021](videos/V021.md) | 00:19.46 | 00:20.00 | 0.54 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.45 | -0.11 | -5.42 | 6.84 | constante | 1 | faible |
| [V021](videos/V021.md) | 00:21.08 | 00:21.50 | 0.42 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 3.31 | 1.26 | -8.19 | 11.34 | constante | 0.95 | faible |
| [V021](videos/V021.md) | 00:21.63 | 00:22.42 | 0.79 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 3.67 | -0.51 | -21.53 | 9.13 | constante | 1.65 | faible |
| [V021](videos/V021.md) | 00:23.46 | 00:23.92 | 0.46 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -2.17 | -8.27 | 70.08 | 22.53 | constante | 3.75 | faible |
| [V021](videos/V021.md) | 00:25.17 | 00:25.63 | 0.46 | éloignement (zoom arrière ou dolly-out) | -1.34 | -1.69 | -5.86 | 0.2 | constante | 0.73 | faible |
| [V021](videos/V021.md) | 00:26.50 | 00:27.04 | 0.54 | rapprochement (zoom avant ou dolly-in) | -2.07 | -1.45 | 20.81 | 0.72 | constante | 0.63 | moyenne |
| [V021](videos/V021.md) | 00:27.63 | 00:28.29 | 0.67 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -2.05 | -5.22 | 47.43 | -0.41 | constante | 1.24 | faible |
| [V021](videos/V021.md) | 00:30.96 | 00:31.38 | 0.42 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 41.79 | 29.51 | 22.3 | 18.7 | constante | 0.78 | faible |
| [V021](videos/V021.md) | 00:56.42 | 00:56.88 | 0.46 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.03 | -6.24 | 64.73 | -1.96 | constante | 0.76 | faible |
| [V021](videos/V021.md) | 01:04.96 | 01:05.46 | 0.5 | rotation horaire du cadre (roll) | -0.06 | -2.22 | 0.29 | 6.6 | constante | 0.49 | faible |
| [V021](videos/V021.md) | 01:09.04 | 01:09.46 | 0.42 | rapprochement (zoom avant ou dolly-in) | -0.12 | -0.56 | 18.86 | 0.97 | — | 0.25 | moyenne |
| [V021](videos/V021.md) | 01:12.21 | 01:12.63 | 0.42 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.85 | -9.05 | 42.09 | -6.74 | ralentit | 1.24 | faible |
| [V021](videos/V021.md) | 01:19.42 | 01:20.08 | 0.67 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.02 | -7.57 | 27.62 | -0.83 | accélère | 0.8 | faible |
| [V023](videos/V023.md) | 00:06.17 | 00:06.57 | 0.4 | cadre vers la droite (pan ou travelling) | 10.38 | 0 | -1.17 | 0.41 | ralentit | 0.05 | moyenne |
| [V023](videos/V023.md) | 00:06.90 | 00:07.67 | 0.77 | cadre vers la droite (pan ou travelling) | 16.33 | -0.02 | 0.42 | -0.03 | accélère | 0.03 | moyenne |
| [V023](videos/V023.md) | 00:09.80 | 00:10.60 | 0.8 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 19.41 | -0.2 | 36.41 | 1.36 | constante | 0.43 | moyenne |
| [V023](videos/V023.md) | 00:10.77 | 00:12.10 | 1.33 | cadre vers la gauche (pan ou travelling) | -30.31 | 0 | 0.1 | 0.57 | ralentit | 0.26 | moyenne |
| [V023](videos/V023.md) | 00:12.73 | 00:13.20 | 0.47 | rapprochement (zoom avant ou dolly-in) | -0.63 | 0.01 | 10.69 | -0.07 | — | 0.21 | moyenne |
| [V023](videos/V023.md) | 00:14.17 | 00:15.47 | 1.3 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 12.72 | 0.17 | -32.28 | -0.84 | constante | 0.46 | moyenne |
| [V023](videos/V023.md) | 00:18.53 | 00:19.37 | 0.83 | éloignement (zoom arrière ou dolly-out) | -0.06 | -0.43 | -38.94 | -0.43 | — | 0.36 | moyenne |
| [V023](videos/V023.md) | 00:21.27 | 00:21.93 | 0.67 | éloignement (zoom arrière ou dolly-out) | -0.45 | 0.03 | -27.85 | 0.42 | — | 0.37 | moyenne |
| [V023](videos/V023.md) | 00:22.57 | 00:23.00 | 0.43 | rapprochement (zoom avant ou dolly-in) | -0.06 | 0.01 | 7.79 | 0.6 | — | 0.17 | faible |
| [V024](videos/V024.md) | 00:00.29 | 00:00.88 | 0.58 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 7.5 | 0.47 | 13.91 | 0.32 | constante | 0.83 | faible |
| [V024](videos/V024.md) | 00:03.71 | 00:04.13 | 0.42 | cadre vers la droite (pan ou travelling) | 3.95 | 0.02 | 1.25 | -0.04 | constante | 0.57 | faible |
| [V024](videos/V024.md) | 00:06.51 | 00:07.01 | 0.5 | éloignement (zoom arrière ou dolly-out) | -0.07 | 2.21 | -5.15 | -2.37 | constante | 0.83 | faible |
| [V024](videos/V024.md) | 00:10.89 | 00:11.76 | 0.88 | éloignement (zoom arrière ou dolly-out) | -1.77 | -0.3 | -5.19 | 2.25 | ralentit | 0.56 | vérifiée (non confirmé) |
| [V024](videos/V024.md) | 00:12.39 | 00:12.97 | 0.58 | rapprochement (zoom avant ou dolly-in) | 2.09 | 0.17 | 5.1 | -0.92 | accélère | 0.55 | faible |
| [V025](videos/V025.md) | 00:01.67 | 00:02.07 | 0.4 | cadre vers la gauche (pan ou travelling) | -6.93 | -0.24 | 0.96 | -2.71 | constante | 1.16 | faible |
| [V025](videos/V025.md) | 00:04.97 | 00:05.90 | 0.93 | cadre fixe, sujets/objets en mouvement | 0.37 | 0.06 | 0.02 | 0.38 | — | 0.09 | faible |
| [V025](videos/V025.md) | 00:06.17 | 00:07.10 | 0.93 | cadre fixe, sujets/objets en mouvement | -0.78 | -0.03 | 0.04 | -0.82 | — | 0.18 | faible |
| [V025](videos/V025.md) | 00:07.33 | 00:07.73 | 0.4 | cadre fixe, sujets/objets en mouvement | 0.64 | 0.07 | 0.04 | 0.68 | — | 0.15 | faible |
| [V025](videos/V025.md) | 00:08.53 | 00:09.50 | 0.97 | cadre fixe, sujets/objets en mouvement | -0.89 | -0.04 | 0.05 | -0.88 | — | 0.23 | faible |
| [V025](videos/V025.md) | 00:09.73 | 00:10.13 | 0.4 | cadre fixe, sujets/objets en mouvement | 0.47 | 0.01 | -0.09 | 0.53 | — | 0.12 | faible |
| [V025](videos/V025.md) | 00:10.93 | 00:11.90 | 0.97 | cadre fixe, sujets/objets en mouvement | -0.9 | -0.01 | 0.06 | -0.88 | — | 0.23 | faible |
| [V026](videos/V026.md) | 00:01.63 | 00:02.03 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -154.31 | 20.89 | -17.38 | -28.92 | accélère | 6.01 | faible |
| [V026](videos/V026.md) | 00:02.37 | 00:02.87 | 0.5 | cadre vers la gauche (pan ou travelling) | -24.78 | 0.31 | -0.24 | 1.54 | ralentit | 1.03 | faible |
| [V026](videos/V026.md) | 00:03.17 | 00:04.53 | 1.37 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.32 | 100.67 | 41.08 | 0.26 | ralentit | 0.55 | moyenne |
| [V026](videos/V026.md) | 00:09.03 | 00:09.50 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -54.85 | 0.05 | 8.78 | 0.1 | ralentit | 0.59 | moyenne |
| [V026](videos/V026.md) | 00:10.93 | 00:11.43 | 0.5 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.75 | -65.53 | 13.47 | 0.89 | ralentit | 0.53 | moyenne |
| [V026](videos/V026.md) | 00:12.20 | 00:12.60 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.27 | -0.81 | 79.8 | 0.35 | — | 0.38 | moyenne |
| [V026](videos/V026.md) | 00:13.07 | 00:13.60 | 0.53 | rapprochement (zoom avant ou dolly-in) | 0.08 | -1.3 | 25.82 | -0.07 | — | 0.21 | moyenne |
| [V026](videos/V026.md) | 00:15.07 | 00:15.57 | 0.5 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 1.67 | -0.73 | -101.25 | -16.74 | ralentit | 1.5 | faible |
| [V026](videos/V026.md) | 00:17.03 | 00:17.77 | 0.73 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 99.34 | 0.06 | 24.62 | 0.1 | ralentit | 0.45 | moyenne |
| [V026](videos/V026.md) | 00:19.80 | 00:20.50 | 0.7 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.25 | 11.5 | -13.85 | -1.24 | ralentit | 0.81 | faible |
| [V027](videos/V027.md) | 00:03.40 | 00:03.83 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -19.03 | -6.31 | -20.7 | 7.68 | accélère | 3.01 | faible |
| [V028](videos/V028.md) | 00:00.53 | 00:01.07 | 0.53 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 2.07 | 16.08 | 10.88 | -0.22 | accélère | 2.42 | faible |
| [V028](videos/V028.md) | 00:01.57 | 00:02.07 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 35.7 | 1.72 | 4.39 | -1.72 | accélère | 1.02 | faible |
| [V028](videos/V028.md) | 00:03.40 | 00:03.83 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 20.59 | 8.19 | 17.8 | 10.4 | constante | 1.62 | faible |
| [V028](videos/V028.md) | 00:06.80 | 00:07.53 | 0.73 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 54.84 | 11.8 | 12.27 | -13.37 | constante | 2.9 | faible |
| [V028](videos/V028.md) | 00:07.67 | 00:08.23 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 38.13 | 9.2 | 19.47 | 11.9 | constante | 2.03 | faible |
| [V028](videos/V028.md) | 00:08.80 | 00:09.23 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 83.77 | 7.4 | 16.59 | -11.24 | constante | 1.74 | faible |
| [V028](videos/V028.md) | 00:09.43 | 00:10.43 | 1 | cadre vers la droite (pan ou travelling) + rotation antihoraire du cadre (roll) | 23 | -0.03 | 0.14 | -8.92 | ralentit | 0.84 | faible |
| [V028](videos/V028.md) | 00:10.60 | 00:11.13 | 0.53 | cadre vers la droite (pan ou travelling) | 5.46 | 0.05 | 0.28 | -2.63 | constante | 0.35 | faible |
| [V030](videos/V030.md) | 00:03.64 | 00:04.36 | 0.72 | rapprochement (zoom avant ou dolly-in) | 1.11 | -0.31 | 4.46 | 0.11 | constante | 0.27 | faible |
| [V030](videos/V030.md) | 00:14.68 | 00:15.16 | 0.48 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.34 | -0.04 | 8.91 | 1.65 | constante | 0.61 | vérifiée (partiel) |
| [V030](videos/V030.md) | 00:15.16 | 00:16.08 | 0.92 | rapprochement (zoom avant ou dolly-in) | 1.47 | 0.07 | 8.65 | 1.34 | constante | 0.55 | vérifiée (partiel) |
| [V032](videos/V032.md) | 00:06.67 | 00:07.73 | 1.07 | cadre vers la droite (pan ou travelling) | 42.91 | -0.05 | -0.33 | -0.01 | accélère | 0.13 | moyenne |
| [V032](videos/V032.md) | 00:07.97 | 00:08.37 | 0.4 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 7.43 | -0.6 | -8.52 | 1.22 | ralentit | 0.21 | moyenne |
| [V032](videos/V032.md) | 00:11.63 | 00:12.03 | 0.4 | éloignement (zoom arrière ou dolly-out) | 0.26 | 0.28 | -47.03 | 1.05 | — | 0.4 | moyenne |
| [V032](videos/V032.md) | 00:13.33 | 00:14.70 | 1.37 | rapprochement (zoom avant ou dolly-in) | 0.17 | 0.18 | 23.41 | 0.46 | — | 0.43 | faible |
| [V032](videos/V032.md) | 00:14.80 | 00:15.20 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.02 | 0.55 | 54.36 | -1.26 | constante | 0.3 | faible |
| [V033](videos/V033.md) | 00:00.97 | 00:01.60 | 0.63 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.65 | -17.52 | -19.57 | -0.3 | constante | 1.53 | faible |
| [V033](videos/V033.md) | 00:09.63 | 00:10.03 | 0.4 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.56 | -12.08 | -8.73 | 0.48 | constante | 1 | faible |
| [V034](videos/V034.md) | 00:00.13 | 00:00.67 | 0.53 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -7.56 | -1.61 | -136.91 | -0.12 | constante | 1.48 | faible |
| [V034](videos/V034.md) | 00:03.47 | 00:03.87 | 0.4 | éloignement (zoom arrière ou dolly-out) | -0.11 | 0.63 | -30.77 | -0.71 | constante | 0.64 | moyenne |
| [V034](videos/V034.md) | 00:16.80 | 00:17.40 | 0.6 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 10.52 | 1.4 | -18.04 | -5.89 | ralentit | 1.52 | faible |
| [V034](videos/V034.md) | 00:18.83 | 00:19.27 | 0.43 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.41 | -0.97 | -17.82 | -6.99 | ralentit | 0.9 | faible |
| [V035](videos/V035.md) | 00:01.17 | 00:02.17 | 1 | éloignement (zoom arrière ou dolly-out) | -0.51 | 0.69 | -9.08 | -1.19 | constante | 0.59 | moyenne |
| [V035](videos/V035.md) | 00:09.18 | 00:09.59 | 0.42 | rapprochement (zoom avant ou dolly-in) | -0.58 | 0.01 | 3.94 | 0.12 | — | 0.29 | faible |
| [V035](videos/V035.md) | 00:09.80 | 00:11.18 | 1.38 | rapprochement (zoom avant ou dolly-in) | 0.07 | -0.07 | 11.83 | 0.29 | — | 0.3 | moyenne |
| [V036](videos/V036.md) | 00:00.04 | 00:00.56 | 0.52 | rapprochement (zoom avant ou dolly-in) | 0.09 | 1.56 | 22.84 | -0.39 | constante | 1.05 | faible |
| [V036](videos/V036.md) | 00:00.56 | 00:01.04 | 0.48 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.47 | 0.03 | 25.73 | 0.43 | constante | 1.39 | faible |
| [V036](videos/V036.md) | 00:04.00 | 00:04.56 | 0.56 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 1.24 | 16.07 | 18.76 | 0.65 | ralentit | 1.14 | faible |
| [V036](videos/V036.md) | 00:07.84 | 00:08.52 | 0.68 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -17.48 | 0.01 | 17.91 | 0 | ralentit | 0.69 | moyenne |
| [V036](videos/V036.md) | 00:11.84 | 00:12.24 | 0.4 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.46 | -7.52 | -62.55 | 0.21 | accélère | 1.38 | faible |
| [V036](videos/V036.md) | 00:17.68 | 00:18.20 | 0.52 | cadre vers le bas (tilt ou pedestal) | -0.05 | 29.04 | -0.49 | -0.96 | ralentit | 0.32 | moyenne |
| [V036](videos/V036.md) | 00:25.24 | 00:25.84 | 0.6 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.15 | -1.75 | 36.83 | 1.22 | constante | 0.82 | faible |
| [V037](videos/V037.md) | 00:00.50 | 00:01.10 | 0.6 | rapprochement (zoom avant ou dolly-in) | -0.18 | 0.47 | 21.64 | -0.49 | — | 0.45 | moyenne |
| [V037](videos/V037.md) | 00:08.40 | 00:08.87 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -10.74 | 0.63 | 31.73 | -0.28 | constante | 0.35 | moyenne |
| [V037](videos/V037.md) | 00:09.17 | 00:09.60 | 0.43 | cadre vers la droite (pan ou travelling) | 37.39 | -0.1 | 0.9 | 1.59 | ralentit | 0.45 | moyenne |
| [V037](videos/V037.md) | 00:10.67 | 00:11.17 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 5.11 | -0.56 | 9.83 | -5.34 | constante | 0.46 | moyenne |
| [V037](videos/V037.md) | 00:11.57 | 00:12.03 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -6.24 | 9.61 | 29.96 | 0.5 | constante | 0.43 | moyenne |
| [V037](videos/V037.md) | 00:14.00 | 00:14.90 | 0.9 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -20.92 | -0.38 | -13.32 | -0.23 | ralentit | 0.44 | moyenne |
| [V037](videos/V037.md) | 00:17.07 | 00:17.47 | 0.4 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -36.4 | -0.45 | -7.52 | 1.64 | constante | 0.9 | faible |
| [V037](videos/V037.md) | 00:18.80 | 00:19.40 | 0.6 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -24.92 | -0.32 | -27.97 | 0.09 | accélère | 0.39 | moyenne |
| [V037](videos/V037.md) | 00:24.07 | 00:24.70 | 0.63 | rapprochement (zoom avant ou dolly-in) | 0.2 | 0.33 | 11.38 | 0.49 | — | 0.22 | moyenne |
| [V037](videos/V037.md) | 00:26.13 | 00:26.77 | 0.63 | éloignement (zoom arrière ou dolly-out) | -0.18 | -0.03 | -15.14 | -0.24 | — | 0.31 | moyenne |
| [V037](videos/V037.md) | 00:27.67 | 00:28.10 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 11.16 | -0.08 | 8.97 | -0.15 | ralentit | 0.71 | faible |
| [V037](videos/V037.md) | 00:28.77 | 00:29.17 | 0.4 | éloignement (zoom arrière ou dolly-out) | -0.28 | -0.55 | -15.79 | 0.34 | — | 0.4 | moyenne |
| [V039](videos/V039.md) | 00:02.63 | 00:03.17 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 8.04 | -3.94 | 7.72 | -9.12 | constante | 1.27 | faible |
| [V039](videos/V039.md) | 00:05.20 | 00:05.70 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 5.39 | 6.4 | -10.64 | -2.54 | constante | 1.06 | faible |
| [V039](videos/V039.md) | 00:06.60 | 00:07.30 | 0.7 | éloignement (zoom arrière ou dolly-out) | 0.63 | 0.42 | -4.43 | -0.62 | constante | 0.56 | faible |
| [V039](videos/V039.md) | 00:08.47 | 00:09.10 | 0.63 | rapprochement (zoom avant ou dolly-in) | -0.54 | -0.05 | 5.83 | 2.99 | — | 0.75 | faible |
| [V039](videos/V039.md) | 00:10.37 | 00:11.23 | 0.87 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 5.57 | -1.43 | 4.01 | -5.69 | constante | 0.79 | faible |
| [V039](videos/V039.md) | 00:11.80 | 00:12.63 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 14 | -11.89 | 40.1 | -14.28 | constante | 2.59 | faible |
| [V039](videos/V039.md) | 00:14.80 | 00:15.33 | 0.53 | éloignement (zoom arrière ou dolly-out) | 0.55 | -1.37 | -3.62 | 0.39 | accélère | 0.77 | faible |
| [V040](videos/V040.md) | 00:02.27 | 00:02.67 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 13.5 | 22.47 | -5.85 | -11.08 | constante | 3.88 | faible |
| [V041](videos/V041.md) | 00:04.03 | 00:04.70 | 0.67 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 58.62 | 6.11 | 140.64 | 15.45 | constante | 2.42 | faible |
| [V041](videos/V041.md) | 00:09.97 | 00:10.43 | 0.47 | rapprochement (zoom avant ou dolly-in) | 1.33 | -1.07 | 6.69 | 0.59 | accélère | 0.33 | faible |
| [V041](videos/V041.md) | 00:12.20 | 00:12.70 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 4.98 | -3.76 | 56.5 | 2.08 | constante | 1.2 | faible |
| [V041](videos/V041.md) | 00:16.43 | 00:17.13 | 0.7 | rapprochement (zoom avant ou dolly-in) | -1.01 | -0.07 | 6.41 | -0.08 | constante | 0.73 | faible |
| [V041](videos/V041.md) | 00:23.97 | 00:24.63 | 0.67 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -25.33 | -1.07 | -18.79 | 14.09 | constante | 1.96 | faible |
| [V041](videos/V041.md) | 00:31.70 | 00:32.17 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.77 | -0.22 | -6.34 | 0.29 | — | 0.46 | faible |
| [V042](videos/V042.md) | 00:08.33 | 00:09.10 | 0.77 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.53 | 6.29 | 12.71 | 1.62 | constante | 0.6 | vérifiée (contredit) |
| [V042](videos/V042.md) | 00:09.30 | 00:09.93 | 0.63 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.45 | 18.09 | -8.05 | -1.41 | constante | 0.66 | moyenne |
| [V044](videos/V044.md) | 00:02.47 | 00:02.93 | 0.47 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.62 | 4.78 | 10.96 | -1.12 | constante | 0.92 | faible |
| [V044](videos/V044.md) | 00:04.63 | 00:05.30 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -5.52 | -7.06 | -15.92 | -2 | constante | 1.45 | faible |
| [V044](videos/V044.md) | 00:05.47 | 00:06.27 | 0.8 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.26 | 9.19 | 20.79 | -0.95 | constante | 1.51 | faible |
| [V044](videos/V044.md) | 00:06.60 | 00:07.10 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -8.62 | -9.34 | -23.11 | -7.94 | constante | 1.97 | faible |
| [V044](videos/V044.md) | 00:07.27 | 00:07.93 | 0.67 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 14.74 | -11.47 | -21.4 | 16.98 | constante | 1.98 | faible |
| [V045](videos/V045.md) | 00:00.04 | 00:00.54 | 0.5 | cadre fixe, sujets/objets en mouvement | -0.4 | -0.48 | -1.14 | -0.23 | — | 0.38 | faible |
| [V045](videos/V045.md) | 00:02.09 | 00:03.17 | 1.08 | éloignement (zoom arrière ou dolly-out) | -1.69 | -0.28 | -5.04 | 2.32 | ralentit | 0.57 | faible |
| [V045](videos/V045.md) | 00:03.55 | 00:03.96 | 0.42 | rapprochement (zoom avant ou dolly-in) | 2.02 | 0.68 | 5.62 | -1.13 | constante | 0.53 | faible |
| [V046](videos/V046.md) | 00:08.40 | 00:09.20 | 0.8 | cadre fixe, sujets/objets en mouvement | 0 | -0.04 | 0.03 | 0.06 | — | 0.1 | faible |
| [V047](videos/V047.md) | 00:03.13 | 00:03.96 | 0.83 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -46.01 | -16.77 | 10.63 | -8.75 | constante | 1.56 | faible |
| [V047](videos/V047.md) | 00:09.66 | 00:10.23 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -55.38 | 93.85 | 58.38 | -45.62 | constante | 3.08 | faible |
| [V047](videos/V047.md) | 00:10.76 | 00:11.26 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -41 | -101.73 | 13.42 | -25.86 | constante | 1.64 | faible |
| [V047](videos/V047.md) | 00:11.29 | 00:12.32 | 1.03 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -22.59 | -26.61 | 17.38 | -7.66 | ralentit | 1.77 | faible |
| [V047](videos/V047.md) | 00:12.56 | 00:13.52 | 0.97 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 17.19 | -12.11 | 16.11 | -12.93 | constante | 1.4 | faible |
| [V047](videos/V047.md) | 00:15.12 | 00:15.56 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.45 | 67.44 | -19.14 | -0.18 | ralentit | 0.86 | faible |
| [V047](videos/V047.md) | 00:16.89 | 00:17.99 | 1.1 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.13 | -6.77 | -24.12 | 2.02 | ralentit | 0.61 | faible |
| [V047](videos/V047.md) | 00:25.41 | 00:25.85 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -10.04 | -16.8 | -63.59 | -20.94 | constante | 2.23 | faible |
| [V047](videos/V047.md) | 00:26.18 | 00:26.65 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -8.13 | -1.35 | 7.43 | 0.03 | ralentit | 0.49 | faible |
| [V047](videos/V047.md) | 00:27.11 | 00:27.61 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 10.48 | -13.75 | 39.95 | 15.06 | constante | 2.1 | faible |
| [V047](videos/V047.md) | 00:28.61 | 00:29.18 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 8.44 | -0.67 | -15.5 | -0.88 | accélère | 1.11 | faible |
| [V047](videos/V047.md) | 00:29.25 | 00:30.08 | 0.83 | rapprochement (zoom avant ou dolly-in) | -0.63 | -0.51 | 4.87 | 1.09 | constante | 0.43 | faible |
| [V047](videos/V047.md) | 00:30.68 | 00:31.14 | 0.47 | éloignement (zoom arrière ou dolly-out) | -1.38 | -0.82 | -7.28 | 2.39 | constante | 0.26 | faible |
| [V047](videos/V047.md) | 00:51.00 | 00:51.50 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 8.52 | -0.58 | 44.15 | -1.35 | constante | 1.17 | faible |
| [V047](videos/V047.md) | 00:52.66 | 00:53.29 | 0.63 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 22.56 | 21.01 | -44.37 | 26.87 | constante | 2.58 | faible |
| [V047](videos/V047.md) | 00:54.69 | 00:55.36 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -38.75 | 32.65 | 28.88 | -25.23 | ralentit | 1.04 | faible |
| [V047](videos/V047.md) | 00:55.76 | 00:56.49 | 0.73 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -3.85 | 9.3 | 3.78 | -8.66 | constante | 0.54 | faible |
| [V047](videos/V047.md) | 00:56.69 | 00:57.29 | 0.6 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 24.16 | -9.17 | 143.9 | 1.12 | constante | 0.83 | faible |
| [V047](videos/V047.md) | 00:57.96 | 00:58.59 | 0.63 | cadre vers la droite (pan ou travelling) | 7.81 | 0.16 | -1 | -0.52 | constante | 0.29 | faible |
| [V047](videos/V047.md) | 00:58.69 | 00:59.62 | 0.93 | cadre vers la droite (pan ou travelling) | 7.25 | -0.08 | -1.15 | -0.44 | constante | 0.18 | faible |
| [V047](videos/V047.md) | 01:00.59 | 01:01.16 | 0.57 | cadre vers la droite (pan ou travelling) | 7.88 | -0.1 | 1.05 | -0.45 | constante | 0.19 | faible |
| [V047](videos/V047.md) | 01:04.99 | 01:05.59 | 0.6 | rapprochement (zoom avant ou dolly-in) | -0.72 | -0.83 | 67.2 | 2.21 | constante | 0.47 | faible |
| [V047](videos/V047.md) | 01:06.12 | 01:07.05 | 0.93 | rapprochement (zoom avant ou dolly-in) | 1.07 | 0.53 | 8.52 | 0.27 | accélère | 0.38 | faible |
| [V047](videos/V047.md) | 01:08.62 | 01:09.18 | 0.57 | rapprochement (zoom avant ou dolly-in) | 0.35 | 1.14 | 42.21 | -0.07 | ralentit | 0.48 | faible |
| [V047](videos/V047.md) | 01:09.85 | 01:10.28 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -4.41 | -1.12 | -11.34 | 5.24 | constante | 0.62 | faible |
| [V047](videos/V047.md) | 01:10.95 | 01:11.41 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 8.81 | 4.23 | -4.15 | 7.67 | constante | 0.59 | faible |
| [V047](videos/V047.md) | 01:11.41 | 01:11.98 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rotation horaire du cadre (roll) | 7.07 | 3.47 | -0.51 | 7.28 | constante | 0.55 | faible |
| [V047](videos/V047.md) | 01:22.04 | 01:23.14 | 1.1 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.23 | 12.13 | 98.5 | -1.4 | accélère | 0.6 | faible |
| [V047](videos/V047.md) | 01:25.74 | 01:26.20 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 11.98 | -15.85 | -34.27 | -9.59 | accélère | 3.1 | faible |
| [V047](videos/V047.md) | 01:29.30 | 01:29.90 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -11.97 | -7.45 | 10.93 | 6.83 | constante | 0.85 | faible |
| [V047](videos/V047.md) | 01:30.37 | 01:30.83 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -16.22 | 0.99 | -27.32 | 1.67 | constante | 1.11 | faible |
| [V047](videos/V047.md) | 01:30.90 | 01:31.53 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -24.2 | 4.65 | -14.34 | 6.61 | constante | 1.08 | faible |
| [V047](videos/V047.md) | 01:31.80 | 01:32.53 | 0.73 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -10.42 | -1.01 | -14.6 | 1.1 | constante | 0.81 | faible |
| [V047](videos/V047.md) | 01:32.67 | 01:33.47 | 0.8 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 5.22 | -0.28 | -16.84 | -2.17 | constante | 0.55 | faible |
| [V047](videos/V047.md) | 01:33.87 | 01:34.30 | 0.43 | éloignement (zoom arrière ou dolly-out) | 2.81 | 1.68 | -18.6 | -0.41 | constante | 0.42 | faible |
| [V048](videos/V048.md) | 00:00.52 | 00:01.02 | 0.5 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.5 | 10.11 | 13.18 | 1.42 | accélère | 0.44 | moyenne |
| [V048](videos/V048.md) | 00:08.25 | 00:09.05 | 0.8 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.85 | -0.01 | 10.22 | 0.21 | constante | 0.49 | moyenne |
| [V048](videos/V048.md) | 00:09.30 | 00:09.95 | 0.65 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.08 | -0.22 | 13.05 | -1.61 | constante | 0.44 | moyenne |
| [V048](videos/V048.md) | 00:09.95 | 00:10.43 | 0.48 | rapprochement (zoom avant ou dolly-in) | -1.51 | -0.08 | 9.88 | -0.45 | ralentit | 0.23 | moyenne |
| [V048](videos/V048.md) | 00:14.47 | 00:16.23 | 1.77 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 8.69 | -0.2 | -13.69 | 1.31 | ralentit | 0.51 | moyenne |
| [V048](videos/V048.md) | 00:20.52 | 00:21.47 | 0.95 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.89 | -0.8 | 20.37 | 2.57 | constante | 0.46 | moyenne |
| [V048](videos/V048.md) | 00:24.58 | 00:25.68 | 1.1 | éloignement (zoom arrière ou dolly-out) | 1.31 | 0.84 | -21.35 | -1.57 | constante | 0.35 | moyenne |
| [V048](videos/V048.md) | 00:25.72 | 00:26.22 | 0.5 | éloignement (zoom arrière ou dolly-out) | 1.91 | -0.41 | -12.35 | -2.99 | constante | 0.33 | moyenne |
| [V048](videos/V048.md) | 00:28.43 | 00:30.08 | 1.65 | rapprochement (zoom avant ou dolly-in) | -1.21 | -0.22 | 12.56 | -0.26 | ralentit | 0.29 | moyenne |
| [V048](videos/V048.md) | 00:31.72 | 00:32.62 | 0.9 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -7.35 | -0.21 | 11.85 | -0.42 | constante | 0.51 | moyenne |
| [V048](videos/V048.md) | 00:33.28 | 00:33.77 | 0.48 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 11.09 | 10.36 | -19.15 | -19.04 | ralentit | 0.79 | faible |
| [V048](videos/V048.md) | 00:36.73 | 00:37.37 | 0.63 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.46 | 11.52 | -36.13 | 0.16 | accélère | 0.56 | moyenne |
| [V049](videos/V049.md) | 00:05.69 | 00:06.18 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -7.6 | 12.9 | -36.33 | -15.32 | constante | 2.76 | faible |
| [V049](videos/V049.md) | 00:08.38 | 00:09.11 | 0.73 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 36.51 | -37.15 | 46.5 | -32.1 | accélère | 6.25 | faible |
| [V049](videos/V049.md) | 00:14.26 | 00:14.99 | 0.73 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 5.76 | -0.25 | -17.91 | 2.11 | ralentit | 0.46 | faible |
| [V049](videos/V049.md) | 00:17.99 | 00:18.62 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -27.67 | 19.07 | -31.49 | 14.09 | constante | 2.01 | faible |
| [V049](videos/V049.md) | 00:20.21 | 00:21.48 | 1.26 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 18.06 | -9 | 74.55 | -19.33 | constante | 4.98 | vérifiée (partiel) |
| [V049](videos/V049.md) | 00:26.17 | 00:26.80 | 0.63 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.87 | 1.79 | -37.55 | -10.38 | constante | 0.59 | faible |
| [V049](videos/V049.md) | 00:26.80 | 00:27.26 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -11.02 | -0.74 | -97.76 | -11.77 | accélère | 2.14 | faible |
| [V049](videos/V049.md) | 00:28.29 | 00:28.93 | 0.63 | éloignement (zoom arrière ou dolly-out) | -1.48 | -1.39 | -18.5 | 0.38 | constante | 0.58 | faible |
| [V050](videos/V050.md) | 00:03.69 | 00:04.09 | 0.4 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 2.55 | -1.64 | 5.43 | 8.29 | constante | 0.66 | faible |
| [V050](videos/V050.md) | 00:09.32 | 00:09.73 | 0.4 | rapprochement (zoom avant ou dolly-in) | -1.17 | -0.28 | 9.07 | -0.45 | constante | 0.44 | faible |
| [V050](videos/V050.md) | 00:24.58 | 00:25.09 | 0.5 | éloignement (zoom arrière ou dolly-out) | 1.64 | -0.69 | -13.65 | -2.21 | constante | 0.33 | faible |
| [V050](videos/V050.md) | 00:25.59 | 00:26.03 | 0.44 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -4.2 | 5.36 | -26.54 | -9.15 | constante | 0.72 | faible |
| [V050](videos/V050.md) | 00:39.28 | 00:39.74 | 0.47 | éloignement (zoom arrière ou dolly-out) | 0.39 | 0.7 | -4.17 | 2.94 | constante | 0.35 | faible |
| [V050](videos/V050.md) | 00:44.17 | 00:44.71 | 0.54 | éloignement (zoom arrière ou dolly-out) | 0.14 | 1.03 | -17.41 | 2.72 | constante | 0.35 | faible |
| [V051](videos/V051.md) | 00:28.02 | 00:28.48 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.96 | 0.55 | -8.19 | 0.83 | constante | 0.6 | faible |
| [V051](videos/V051.md) | 00:34.60 | 00:35.03 | 0.43 | rapprochement (zoom avant ou dolly-in) | -0.02 | -1.08 | 8.57 | -1.45 | constante | 0.62 | faible |
| [V051](videos/V051.md) | 00:35.70 | 00:36.13 | 0.43 | éloignement (zoom arrière ou dolly-out) | -1.86 | 1.23 | -12.74 | -0.35 | accélère | 1.01 | faible |
| [V052](videos/V052.md) | 00:24.02 | 00:24.62 | 0.6 | éloignement (zoom arrière ou dolly-out) | 0.49 | -0.52 | -55.49 | -1.37 | ralentit | 1.8 | faible |
| [V052](videos/V052.md) | 00:36.57 | 00:37.00 | 0.43 | éloignement (zoom arrière ou dolly-out) | 0.02 | -0.17 | -16.73 | -0.2 | — | 0.28 | faible |
| [V052](videos/V052.md) | 00:37.60 | 00:38.06 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 8.4 | 0.18 | 225.89 | -73.35 | ralentit | 2.95 | faible |
| [V052](videos/V052.md) | 00:38.76 | 00:39.30 | 0.53 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.06 | -0.89 | 184.08 | -52.57 | constante | 1.67 | faible |
| [V052](videos/V052.md) | 00:47.15 | 00:47.68 | 0.53 | cadre vers le haut (tilt ou pedestal) | 0.36 | -17.06 | 0.38 | 0.65 | accélère | 0.16 | faible |
| [V052](videos/V052.md) | 00:54.20 | 00:54.73 | 0.53 | rotation antihoraire du cadre (roll) | -0.85 | 0.2 | 2.04 | -4.9 | constante | 0.33 | faible |
| [V052](videos/V052.md) | 00:59.29 | 00:59.72 | 0.43 | éloignement (zoom arrière ou dolly-out) | 0.06 | -0.03 | -28.54 | -0.08 | — | 0.17 | faible |
| [V053](videos/V053.md) | 00:10.62 | 00:11.37 | 0.74 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -8.26 | 1.1 | 25.29 | 0.3 | accélère | 1.69 | faible |
| [V053](videos/V053.md) | 00:11.40 | 00:11.81 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -20.25 | 5.12 | -100.91 | 1.06 | accélère | 3.67 | faible |
| [V053](videos/V053.md) | 00:13.32 | 00:13.80 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 11.01 | -0.1 | 37.3 | 10.13 | accélère | 2.17 | faible |
| [V053](videos/V053.md) | 00:24.39 | 00:25.06 | 0.67 | cadre vers la gauche (pan ou travelling) | -14.85 | -0.02 | -0.28 | 0.03 | ralentit | 0.1 | faible |
| [V053](videos/V053.md) | 00:28.50 | 00:28.94 | 0.44 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -11.38 | 4.89 | -13.03 | -0.97 | constante | 0.87 | faible |
| [V053](videos/V053.md) | 00:30.66 | 00:31.06 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -15.95 | 10.02 | 36.79 | 52.11 | constante | 5.07 | faible |
| [V053](videos/V053.md) | 00:31.44 | 00:32.14 | 0.71 | éloignement (zoom arrière ou dolly-out) | -1.96 | -0.38 | -12.08 | 2.66 | constante | 0.49 | faible |
| [V053](videos/V053.md) | 00:33.32 | 00:33.86 | 0.54 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 12.29 | 8.44 | 15.9 | -9.53 | constante | 1.04 | faible |
| [V053](videos/V053.md) | 00:35.15 | 00:35.92 | 0.78 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -1.16 | -1.05 | -9.66 | 10.27 | constante | 0.39 | faible |
| [V053](videos/V053.md) | 00:39.43 | 00:40.17 | 0.74 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 12.2 | -0.55 | -4.93 | 0.04 | accélère | 0.39 | faible |
| [V053](videos/V053.md) | 00:40.71 | 00:41.62 | 0.91 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 71.18 | -11.71 | 18.87 | -7.86 | accélère | 1.44 | faible |
| [V053](videos/V053.md) | 00:45.70 | 00:46.34 | 0.64 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -12.23 | -1.09 | 41.36 | 7.3 | accélère | 1.72 | faible |
| [V053](videos/V053.md) | 00:47.79 | 00:48.30 | 0.51 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -6 | 0.8 | -11.55 | 1.35 | constante | 0.62 | faible |
| [V053](videos/V053.md) | 00:48.94 | 00:49.48 | 0.54 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -8.46 | -22.21 | 24.95 | -25.31 | accélère | 2.04 | faible |
| [V053](videos/V053.md) | 00:50.49 | 00:50.93 | 0.44 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -3.76 | -0.34 | -12.17 | -2.28 | constante | 0.51 | faible |
| [V053](videos/V053.md) | 00:51.67 | 00:52.11 | 0.44 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 23.79 | -4.91 | -125.23 | -39.5 | constante | 4.04 | faible |
| [V053](videos/V053.md) | 00:54.34 | 00:54.81 | 0.47 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 10.69 | 0.94 | -8.2 | -0.42 | constante | 0.92 | faible |
| [V053](videos/V053.md) | 00:54.98 | 00:55.49 | 0.51 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 9.67 | 1.02 | -10.09 | 0.56 | constante | 0.95 | faible |
| [V053](videos/V053.md) | 00:59.77 | 01:00.34 | 0.57 | cadre vers la droite (pan ou travelling) | 4.85 | -0.85 | -0.38 | 3.35 | constante | 0.5 | faible |
| [V053](videos/V053.md) | 01:00.34 | 01:01.05 | 0.71 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.27 | -0.09 | 5.13 | 1.94 | constante | 0.47 | faible |
| [V053](videos/V053.md) | 01:01.69 | 01:02.13 | 0.44 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -4.87 | -0.34 | 31.25 | 8.65 | constante | 0.7 | faible |
| [V053](videos/V053.md) | 01:02.91 | 01:03.34 | 0.44 | rapprochement (zoom avant ou dolly-in) | -0.03 | 0.24 | 6.36 | 2.27 | constante | 0.41 | faible |
| [V053](videos/V053.md) | 01:08.71 | 01:09.18 | 0.47 | éloignement (zoom arrière ou dolly-out) | -1.65 | 0.99 | -27.79 | -1.54 | constante | 0.79 | faible |
| [V053](videos/V053.md) | 01:09.18 | 01:09.75 | 0.57 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -8.07 | 0.92 | -77.95 | -2 | accélère | 1.92 | faible |
| [V054](videos/V054.md) | 00:00.83 | 00:01.23 | 0.4 | cadre vers la droite (pan ou travelling) + rotation antihoraire du cadre (roll) | 20.05 | 0.15 | 0.67 | -8.92 | constante | 3.08 | faible |
| [V054](videos/V054.md) | 00:06.83 | 00:07.27 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 41.42 | -1.08 | 4.49 | -10.58 | constante | 4.38 | faible |
| [V054](videos/V054.md) | 00:09.23 | 00:09.67 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 44.54 | -0.11 | 5.96 | -11.02 | constante | 5.27 | faible |
| [V055](videos/V055.md) | 00:00.07 | 00:00.93 | 0.87 | rapprochement (zoom avant ou dolly-in) | 0.06 | -1.24 | 9.11 | 0.2 | constante | 0.79 | faible |
| [V055](videos/V055.md) | 00:00.93 | 00:01.33 | 0.4 | cadre fixe, sujets/objets en mouvement | -0.12 | 0.06 | 0.94 | -0.09 | — | 0.43 | faible |
| [V055](videos/V055.md) | 00:03.10 | 00:03.67 | 0.57 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.05 | -4.29 | 6.22 | 2.51 | constante | 0.84 | faible |
| [V055](videos/V055.md) | 00:03.97 | 00:04.47 | 0.5 | rapprochement (zoom avant ou dolly-in) | 0.38 | -1.4 | 9.64 | 0.25 | constante | 1.22 | faible |
| [V055](videos/V055.md) | 00:08.60 | 00:09.40 | 0.8 | rapprochement (zoom avant ou dolly-in) | -0.48 | -1.42 | 10.38 | 0.48 | accélère | 0.85 | faible |
| [V055](videos/V055.md) | 00:11.87 | 00:12.47 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -12.36 | -8.32 | 20.68 | 10.06 | constante | 3.1 | faible |
| [V055](videos/V055.md) | 00:12.57 | 00:12.97 | 0.4 | cadre vers la gauche (pan ou travelling) | -3.85 | 0.08 | -1.3 | 2.33 | constante | 0.57 | faible |
| [V055](videos/V055.md) | 00:13.03 | 00:13.63 | 0.6 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -8.22 | 0.15 | -4.87 | 5.83 | constante | 0.93 | faible |
| [V055](videos/V055.md) | 00:13.63 | 00:14.20 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -18.54 | 11.09 | -35.24 | 12.64 | constante | 2.25 | faible |
| [V055](videos/V055.md) | 00:17.57 | 00:17.97 | 0.4 | cadre fixe, sujets/objets en mouvement | 0.15 | 0.81 | 1.01 | -0.52 | ralentit | 0.58 | faible |
| [V055](videos/V055.md) | 00:20.17 | 00:20.73 | 0.57 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.1 | -11.44 | 26.87 | 0.77 | ralentit | 2.11 | faible |
| [V055](videos/V055.md) | 00:20.93 | 00:21.57 | 0.63 | rotation antihoraire du cadre (roll) | 2.21 | -0.24 | 0.76 | -4.72 | constante | 0.68 | faible |
| [V055](videos/V055.md) | 00:22.87 | 00:23.27 | 0.4 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 17.26 | -0.03 | 5.09 | -22.11 | constante | 2.39 | faible |
| [V055](videos/V055.md) | 00:23.40 | 00:23.83 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 6.42 | 6.43 | -9.98 | -8.34 | constante | 1.07 | faible |
| [V056](videos/V056.md) | 00:04.00 | 00:04.70 | 0.7 | éloignement (zoom arrière ou dolly-out) | -0.2 | 0.21 | -12.74 | 0.55 | — | 0.55 | moyenne |
| [V056](videos/V056.md) | 00:14.47 | 00:14.97 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -12.8 | 21.13 | -33.11 | 6.98 | ralentit | 2.13 | faible |
| [V056](videos/V056.md) | 00:23.60 | 00:24.07 | 0.47 | cadre vers la droite (pan ou travelling) | 15.88 | 0 | 0.12 | -0.01 | ralentit | 0.11 | moyenne |
| [V056](videos/V056.md) | 00:29.83 | 00:30.30 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.06 | 0 | -20.65 | 0 | — | 0.18 | moyenne |
| [V057](videos/V057.md) | 00:00.20 | 00:00.87 | 0.67 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 55.67 | -66.79 | -98.75 | 57.47 | constante | 2 | faible |
| [V057](videos/V057.md) | 00:00.90 | 00:01.53 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -20.85 | -112.04 | -21.19 | 26.59 | constante | 1.55 | faible |
| [V057](videos/V057.md) | 00:01.93 | 00:03.03 | 1.1 | cadre vers la droite (pan ou travelling) | 16.38 | -0.34 | 0.17 | -0.28 | accélère | 0.49 | moyenne |
| [V057](videos/V057.md) | 00:03.10 | 00:04.03 | 0.93 | cadre vers la droite (pan ou travelling) | 23.97 | -0.65 | 1.4 | -1.13 | constante | 0.63 | moyenne |
| [V057](videos/V057.md) | 00:04.20 | 00:09.17 | 4.97 | cadre vers la droite (pan ou travelling) | 26.07 | -0.22 | -0.21 | -0.45 | constante | 0.51 | moyenne |
| [V057](videos/V057.md) | 00:09.27 | 00:13.60 | 4.33 | cadre vers la gauche (pan ou travelling) | -14.68 | 0.09 | 0.35 | -0.17 | constante | 0.26 | moyenne |
| [V057](videos/V057.md) | 00:16.10 | 00:18.33 | 2.23 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.41 | 4.11 | 8.79 | 0.49 | constante | 0.43 | moyenne |
| [V057](videos/V057.md) | 00:18.33 | 00:18.73 | 0.4 | rapprochement (zoom avant ou dolly-in) | 0.65 | 2.02 | 3.98 | 0.04 | ralentit | 0.38 | faible |
| [V057](videos/V057.md) | 00:18.97 | 00:19.87 | 0.9 | cadre vers la droite (pan ou travelling) | 7.96 | -0.28 | 1.13 | 0.2 | constante | 0.39 | moyenne |
| [V057](videos/V057.md) | 00:20.17 | 00:21.20 | 1.03 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -19.28 | 0.74 | 6.75 | 1.4 | accélère | 0.72 | faible |
| [V057](videos/V057.md) | 00:21.20 | 00:24.80 | 3.6 | cadre vers la gauche (pan ou travelling) | -30.36 | 0.73 | 0.56 | 0.41 | ralentit | 0.48 | moyenne |
| [V057](videos/V057.md) | 00:25.03 | 00:27.20 | 2.17 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -135.43 | 48.31 | 12.24 | -11.09 | constante | 0.71 | faible |
| [V057](videos/V057.md) | 00:28.60 | 00:29.00 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -14.72 | 0.69 | 18.35 | -0.12 | constante | 1.19 | faible |
| [V057](videos/V057.md) | 00:29.70 | 00:31.73 | 2.03 | cadre vers la gauche (pan ou travelling) | -18.71 | 0.07 | 0.24 | 0.2 | constante | 0.59 | moyenne |
| [V057](videos/V057.md) | 00:32.90 | 00:33.37 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 10.03 | 7.45 | -6.71 | -8.45 | constante | 2.09 | faible |
| [V057](videos/V057.md) | 00:34.53 | 00:35.30 | 0.77 | cadre vers la droite (pan ou travelling) | 16.63 | 1 | -0.28 | -1.99 | constante | 1.38 | faible |
| [V057](videos/V057.md) | 00:36.07 | 00:36.90 | 0.83 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 21.26 | -1.8 | -31.32 | 0.03 | constante | 0.61 | moyenne |
| [V057](videos/V057.md) | 00:36.90 | 00:38.00 | 1.1 | cadre vers la droite (pan ou travelling) | 34.14 | -0.78 | -1.41 | -0.26 | constante | 0.55 | moyenne |
| [V057](videos/V057.md) | 00:38.00 | 00:39.03 | 1.03 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 39 | 0.98 | -3.6 | -0.02 | constante | 0.6 | moyenne |
| [V057](videos/V057.md) | 00:39.13 | 00:39.90 | 0.77 | cadre vers la droite (pan ou travelling) | 37.5 | 2.1 | -1.89 | 0.17 | constante | 0.54 | moyenne |
| [V057](videos/V057.md) | 00:41.03 | 00:41.47 | 0.43 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 16.72 | 1.52 | -17.67 | 0.33 | constante | 0.7 | faible |
| [V057](videos/V057.md) | 00:41.47 | 00:44.27 | 2.8 | cadre vers la droite (pan ou travelling) | 10.86 | 0.05 | -0.24 | -0.5 | ralentit | 0.31 | moyenne |
| [V057](videos/V057.md) | 00:46.03 | 00:48.47 | 2.43 | cadre vers la droite (pan ou travelling) | 33.24 | 0.85 | -0.33 | -0.03 | constante | 0.65 | moyenne |
| [V057](videos/V057.md) | 00:48.80 | 00:52.13 | 3.33 | cadre vers la droite (pan ou travelling) | 16.54 | 0.01 | -0.1 | 0.05 | constante | 0.32 | moyenne |
| [V057](videos/V057.md) | 00:52.13 | 00:52.53 | 0.4 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 16.81 | 0.72 | 18.03 | -0.46 | constante | 0.69 | moyenne |
| [V057](videos/V057.md) | 00:53.73 | 00:54.33 | 0.6 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 19.48 | 77.15 | 14.36 | -18.76 | constante | 1.2 | faible |
| [V057](videos/V057.md) | 00:54.50 | 00:55.57 | 1.07 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -33.22 | 36.33 | 57.72 | -31.69 | constante | 1.19 | faible |
| [V058](videos/V058.md) | 00:02.21 | 00:02.67 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 77.69 | -17.88 | -19.03 | -56.26 | constante | 4.05 | faible |
| [V058](videos/V058.md) | 00:02.77 | 00:03.54 | 0.77 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 59.32 | 12.56 | -60.06 | -85.6 | ralentit | 4.56 | faible |
| [V058](videos/V058.md) | 00:15.74 | 00:16.51 | 0.77 | rapprochement (zoom avant ou dolly-in) | -0.66 | 1.51 | 28.48 | -2.08 | constante | 0.82 | faible |
| [V058](videos/V058.md) | 00:16.57 | 00:17.14 | 0.57 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.64 | 4.35 | -7.44 | -1.54 | constante | 1.89 | faible |
| [V058](videos/V058.md) | 00:17.81 | 00:18.71 | 0.9 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -3.8 | -6.55 | 14.41 | 9.92 | constante | 0.82 | faible |
| [V058](videos/V058.md) | 00:19.11 | 00:19.55 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.52 | 6.54 | -11.27 | -28.41 | constante | 1.97 | faible |
| [V058](videos/V058.md) | 00:20.31 | 00:21.45 | 1.14 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.29 | -0.26 | -57.65 | -18.91 | constante | 1.14 | faible |
| [V058](videos/V058.md) | 00:21.58 | 00:22.19 | 0.6 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.03 | 0.08 | 6.46 | -13.15 | constante | 0.63 | faible |
| [V058](videos/V058.md) | 00:24.69 | 00:25.19 | 0.5 | éloignement (zoom arrière ou dolly-out) | -1.23 | -1.69 | -20.16 | 0.57 | ralentit | 0.42 | faible |
| [V058](videos/V058.md) | 00:25.33 | 00:25.93 | 0.6 | rapprochement (zoom avant ou dolly-in) | 0.49 | 0.78 | 3.78 | -1.21 | constante | 0.29 | faible |
| [V058](videos/V058.md) | 00:30.10 | 00:30.60 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 78.17 | -17.45 | -23.85 | -59.98 | accélère | 4.36 | faible |
| [V058](videos/V058.md) | 00:30.67 | 00:31.17 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 79.76 | 14.89 | -44.94 | -92.69 | constante | 4.29 | faible |
| [V058](videos/V058.md) | 00:32.71 | 00:33.21 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -10.92 | 26.99 | 32.34 | 57.63 | constante | 8.53 | faible |
| [V059](videos/V059.md) | 00:00.90 | 00:01.33 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 7 | 36.08 | 21.59 | 14.2 | ralentit | 3.8 | faible |
| [V059](videos/V059.md) | 00:05.17 | 00:05.63 | 0.47 | éloignement (zoom arrière ou dolly-out) | 0.74 | 0.87 | -22.09 | 1.37 | accélère | 1.35 | faible |
| [V059](videos/V059.md) | 00:06.33 | 00:06.87 | 0.53 | rapprochement (zoom avant ou dolly-in) | -0.19 | 0.64 | 17.08 | 2.05 | — | 1.16 | faible |
| [V059](videos/V059.md) | 00:08.27 | 00:09.17 | 0.9 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.1 | -10.45 | -13.73 | 2.17 | constante | 0.83 | faible |
| [V060](videos/V060.md) | 00:04.60 | 00:05.24 | 0.64 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -0.38 | 29.86 | 9.28 | 14.71 | constante | 1.61 | faible |
| [V060](videos/V060.md) | 00:10.00 | 00:10.40 | 0.4 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -15.73 | 1.2 | -3.37 | 2.52 | constante | 0.64 | moyenne |
| [V060](videos/V060.md) | 00:12.04 | 00:12.48 | 0.44 | rapprochement (zoom avant ou dolly-in) | 1.86 | 0.53 | 6.47 | -0.77 | constante | 0.44 | faible |
| [V060](videos/V060.md) | 00:12.60 | 00:13.08 | 0.48 | éloignement (zoom arrière ou dolly-out) | -1.73 | -0.53 | -5.48 | 0.48 | constante | 0.38 | faible |
| [V060](videos/V060.md) | 00:36.04 | 00:36.48 | 0.44 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 5.45 | -6.22 | 28.22 | 18.23 | constante | 3.05 | faible |
| [V060](videos/V060.md) | 00:36.64 | 00:37.76 | 1.12 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 1.5 | 0.91 | 20.79 | 14.87 | accélère | 1.4 | faible |
| [V060](videos/V060.md) | 00:58.00 | 00:58.40 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.93 | -1.29 | 6.34 | -1.51 | constante | 0.53 | faible |
| [V060](videos/V060.md) | 00:59.52 | 00:59.96 | 0.44 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 0.25 | 0.22 | 9.09 | -9.42 | constante | 1.1 | faible |
| [V060](videos/V060.md) | 01:04.84 | 01:05.92 | 1.08 | cadre vers le bas (tilt ou pedestal) | -0.07 | 52.44 | 0.76 | 0.08 | constante | 0.28 | moyenne |
| [V060](videos/V060.md) | 01:30.28 | 01:30.80 | 0.52 | cadre fixe, sujets/objets en mouvement | -0.3 | -0.03 | 1.26 | 0.01 | — | 0.31 | faible |
| [V060](videos/V060.md) | 01:31.48 | 01:31.96 | 0.48 | cadre fixe, sujets/objets en mouvement | 0.57 | -1.79 | -1.09 | -0.95 | constante | 0.34 | faible |
| [V060](videos/V060.md) | 01:37.84 | 01:38.24 | 0.4 | cadre vers la gauche (pan ou travelling) | -13.35 | 0.35 | 0.08 | 0.06 | constante | 0.57 | moyenne |
| [V060](videos/V060.md) | 01:38.32 | 01:38.80 | 0.48 | cadre vers la gauche (pan ou travelling) | -13.21 | 0.62 | 0.03 | -0.6 | constante | 0.55 | faible |
| [V061](videos/V061.md) | 00:11.94 | 00:12.57 | 0.63 | cadre vers le haut (tilt ou pedestal) | 0.67 | -6.84 | -0.54 | 1.21 | constante | 0.5 | vérifiée (partiel) |
| [V061](videos/V061.md) | 00:17.89 | 00:18.36 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -37.09 | -6.18 | -20.55 | 5.67 | constante | 0.79 | faible |
| [V061](videos/V061.md) | 00:34.82 | 00:35.32 | 0.5 | rapprochement (zoom avant ou dolly-in) | -2.39 | -1.84 | 17.02 | -1.93 | constante | 0.42 | faible |
| [V061](videos/V061.md) | 00:36.12 | 00:36.62 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 7 | 0.6 | 5.06 | 1.6 | constante | 0.82 | faible |
| [V061](videos/V061.md) | 00:38.31 | 00:38.85 | 0.53 | cadre vers la droite (pan ou travelling) | 12.19 | 0.98 | -0.78 | -2.44 | ralentit | 0.49 | faible |
| [V061](videos/V061.md) | 00:42.67 | 00:43.17 | 0.5 | éloignement (zoom arrière ou dolly-out) | 0.17 | 0.93 | -6.64 | 0.74 | accélère | 0.57 | faible |
| [V063](videos/V063.md) | 00:15.70 | 00:16.13 | 0.43 | cadre vers le haut (tilt ou pedestal) | -0.13 | -11.75 | -1.26 | -1.86 | constante | 0.32 | faible |
| [V064](videos/V064.md) | 00:07.40 | 00:07.83 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -9.89 | 21.37 | -19.85 | -38.14 | constante | 2.88 | faible |
| [V064](videos/V064.md) | 00:08.20 | 00:08.63 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -49.37 | 53.24 | -37.18 | -2.36 | constante | 2.93 | faible |
| [V064](videos/V064.md) | 00:08.70 | 00:09.43 | 0.73 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -39.36 | 27.89 | -14.36 | -1.08 | ralentit | 0.66 | faible |
| [V064](videos/V064.md) | 00:09.43 | 00:10.00 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -20.87 | 11.46 | -22.16 | -6.96 | constante | 0.89 | faible |
| [V064](videos/V064.md) | 00:21.32 | 00:21.76 | 0.43 | rapprochement (zoom avant ou dolly-in) | -1.12 | 2.2 | 4.58 | 1.53 | constante | 0.44 | faible |
| [V064](videos/V064.md) | 00:22.36 | 00:23.22 | 0.87 | éloignement (zoom arrière ou dolly-out) | 2.16 | -1.15 | -7.67 | -0.84 | constante | 0.49 | faible |
| [V064](videos/V064.md) | 00:23.29 | 00:23.82 | 0.53 | rapprochement (zoom avant ou dolly-in) | -1.9 | -0.38 | 7.67 | -0.98 | constante | 0.49 | faible |
| [V064](videos/V064.md) | 00:37.18 | 00:37.68 | 0.5 | rapprochement (zoom avant ou dolly-in) | -2.08 | -0.43 | 6.69 | -0.08 | constante | 0.47 | faible |
| [V064](videos/V064.md) | 00:42.41 | 00:43.28 | 0.87 | éloignement (zoom arrière ou dolly-out) | -1.56 | -0.04 | -4.32 | -0.36 | constante | 0.35 | faible |
| [V064](videos/V064.md) | 00:44.71 | 00:45.25 | 0.53 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.46 | -0.46 | 5.51 | -0.25 | constante | 0.61 | faible |
| [V064](videos/V064.md) | 00:46.48 | 00:46.91 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 4 | 6.63 | 10.4 | -2.87 | constante | 0.69 | faible |
| [V064](videos/V064.md) | 00:47.51 | 00:47.95 | 0.43 | éloignement (zoom arrière ou dolly-out) | -2.32 | 0.32 | -7.3 | 1.16 | constante | 0.33 | faible |
| [V064](videos/V064.md) | 00:52.54 | 00:53.11 | 0.57 | rapprochement (zoom avant ou dolly-in) | 1.69 | -0.72 | 8.61 | -0.77 | constante | 0.7 | faible |
| [V064](videos/V064.md) | 01:00.11 | 01:00.57 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 4.86 | 1.52 | 7.74 | -4.62 | constante | 0.5 | faible |
| [V064](videos/V064.md) | 01:00.91 | 01:01.37 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -5.46 | -0.97 | -22.86 | 1.88 | constante | 0.84 | faible |
| [V064](videos/V064.md) | 01:02.04 | 01:02.57 | 0.53 | rapprochement (zoom avant ou dolly-in) | -1.08 | 0.25 | 5.18 | 0.15 | constante | 0.39 | faible |
| [V064](videos/V064.md) | 01:18.66 | 01:19.10 | 0.43 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.17 | 4.49 | 15.53 | -0.71 | constante | 1.21 | faible |
| [V064](videos/V064.md) | 01:19.53 | 01:20.00 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 4 | -11.87 | 31.82 | 19.87 | constante | 1.32 | faible |
| [V064](videos/V064.md) | 01:20.86 | 01:21.30 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -6.61 | 10.6 | -14.55 | 7.72 | constante | 0.79 | faible |
| [V064](videos/V064.md) | 01:22.26 | 01:23.26 | 1 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 5.47 | -8.91 | -9.98 | -1.45 | constante | 0.75 | faible |
| [V064](videos/V064.md) | 01:29.76 | 01:30.73 | 0.97 | rapprochement (zoom avant ou dolly-in) | 2.57 | -1.85 | 6.24 | -0.45 | constante | 0.45 | faible |
| [V064](videos/V064.md) | 01:30.99 | 01:31.99 | 1 | rapprochement (zoom avant ou dolly-in) | 1.41 | -1.35 | 4.1 | 0.41 | ralentit | 0.39 | faible |
| [V064](videos/V064.md) | 01:33.76 | 01:34.29 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 6.63 | 9.25 | -15.37 | 8.2 | constante | 0.79 | faible |
| [V064](videos/V064.md) | 01:38.52 | 01:38.99 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -15.52 | -5.21 | 24.15 | 2.01 | constante | 1.65 | faible |
| [V064](videos/V064.md) | 01:41.62 | 01:42.29 | 0.67 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 6.06 | 0.35 | -23.67 | 5.76 | constante | 0.94 | faible |
| [V064](videos/V064.md) | 01:42.85 | 01:44.05 | 1.2 | rapprochement (zoom avant ou dolly-in) | -1.93 | -0.11 | 5.67 | -1.65 | constante | 0.4 | faible |
| [V064](videos/V064.md) | 01:47.82 | 01:48.28 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.59 | 0.03 | -3.96 | 1.01 | constante | 0.46 | faible |
| [V064](videos/V064.md) | 01:52.68 | 01:53.65 | 0.97 | rapprochement (zoom avant ou dolly-in) | -1.42 | -0.26 | 6.18 | -0.76 | ralentit | 0.42 | faible |
| [V064](videos/V064.md) | 01:55.95 | 01:56.51 | 0.57 | éloignement (zoom arrière ou dolly-out) | 1.92 | 0.35 | -8.16 | 1.94 | accélère | 0.37 | faible |
| [V064](videos/V064.md) | 01:56.51 | 01:57.35 | 0.83 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 5.09 | -0.17 | -17.76 | -0.77 | constante | 0.55 | faible |
| [V064](videos/V064.md) | 01:57.45 | 01:57.88 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 14.51 | -7.64 | -48.92 | -13.72 | constante | 1.53 | faible |
| [V064](videos/V064.md) | 01:57.95 | 01:59.25 | 1.3 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.62 | 0.19 | 16.06 | 0.16 | ralentit | 0.65 | faible |
| [V064](videos/V064.md) | 01:59.75 | 02:00.55 | 0.8 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.55 | 0.17 | -11.82 | 0.24 | constante | 0.53 | faible |
| [V064](videos/V064.md) | 02:05.74 | 02:07.18 | 1.43 | éloignement (zoom arrière ou dolly-out) | 2.22 | 0.41 | -5.53 | -1.02 | constante | 0.35 | faible |
| [V064](videos/V064.md) | 02:07.61 | 02:08.18 | 0.57 | éloignement (zoom arrière ou dolly-out) | 2.64 | 0.18 | -3.11 | -1.25 | constante | 0.38 | faible |
| [V064](videos/V064.md) | 02:25.53 | 02:26.27 | 0.73 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -17.17 | -0.7 | -11.3 | -0.92 | ralentit | 0.68 | faible |
| [V064](videos/V064.md) | 02:26.27 | 02:27.03 | 0.77 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -12.31 | 5.81 | -19.23 | 2.16 | ralentit | 0.76 | faible |
| [V064](videos/V064.md) | 02:27.03 | 02:27.60 | 0.57 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.55 | 2.15 | -14.13 | 0.47 | constante | 0.63 | faible |
| [V064](videos/V064.md) | 02:27.63 | 02:28.10 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -5.58 | 1.55 | -6.33 | -1.72 | constante | 0.45 | faible |
| [V064](videos/V064.md) | 02:28.83 | 02:29.70 | 0.87 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 11.23 | -0.19 | 6.69 | 0.46 | accélère | 0.76 | faible |
| [V064](videos/V064.md) | 02:46.73 | 02:47.33 | 0.6 | cadre vers la droite (pan ou travelling) | 5.8 | -0.25 | -1.08 | 0.26 | constante | 0.5 | faible |
| [V064](videos/V064.md) | 02:49.06 | 02:49.49 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 5.39 | 29.81 | -18.93 | -8.35 | constante | 2.08 | faible |
| [V064](videos/V064.md) | 02:51.96 | 02:52.59 | 0.63 | éloignement (zoom arrière ou dolly-out) | -0.86 | -0.06 | -4.51 | -0.11 | — | 0.27 | faible |
| [V064](videos/V064.md) | 02:55.52 | 02:56.09 | 0.57 | éloignement (zoom arrière ou dolly-out) | 2.1 | -0.8 | -7.26 | -2.67 | accélère | 0.38 | faible |
| [V064](videos/V064.md) | 02:56.65 | 02:57.09 | 0.43 | rapprochement (zoom avant ou dolly-in) | -1.16 | 0.31 | 4.03 | 0.17 | constante | 0.29 | faible |
| [V064](videos/V064.md) | 02:58.02 | 02:58.72 | 0.7 | rapprochement (zoom avant ou dolly-in) | -1.36 | 0.2 | 4.99 | 0.81 | constante | 0.34 | faible |
| [V064](videos/V064.md) | 02:59.72 | 03:00.32 | 0.6 | rapprochement (zoom avant ou dolly-in) | 1.6 | -2.07 | 4.26 | 0.95 | constante | 0.47 | faible |
| [V064](videos/V064.md) | 03:04.22 | 03:04.65 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.53 | -0.46 | -4.92 | 2.04 | constante | 0.47 | faible |
| [V064](videos/V064.md) | 03:11.88 | 03:12.61 | 0.73 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 5.33 | -4.47 | 13.65 | 1.39 | constante | 0.73 | faible |
| [V064](videos/V064.md) | 03:14.15 | 03:14.71 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -4.41 | 3.94 | -14.96 | 2.32 | constante | 0.64 | faible |
| [V064](videos/V064.md) | 03:15.25 | 03:16.05 | 0.8 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -8.03 | 0.8 | -10.3 | 1.94 | constante | 0.69 | faible |
| [V064](videos/V064.md) | 03:16.61 | 03:17.45 | 0.83 | rapprochement (zoom avant ou dolly-in) | -1.25 | -2.27 | 5.3 | -1.73 | constante | 0.46 | faible |
| [V064](videos/V064.md) | 03:18.51 | 03:20.71 | 2.2 | éloignement (zoom arrière ou dolly-out) | 2.28 | 0.32 | -5.68 | -0.74 | constante | 0.34 | faible |
| [V065](videos/V065.md) | 00:03.20 | 00:03.84 | 0.64 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.06 | -0.42 | 19.19 | 0.77 | constante | 1.43 | faible |
| [V065](videos/V065.md) | 00:04.80 | 00:05.48 | 0.68 | rapprochement (zoom avant ou dolly-in) | -1.48 | -0.05 | 5.93 | 1.15 | constante | 0.65 | vérifiée (non confirmé) |
| [V065](videos/V065.md) | 00:08.00 | 00:08.44 | 0.44 | rapprochement (zoom avant ou dolly-in) | -0.63 | 1.14 | 15.52 | 0.06 | accélère | 0.87 | faible |
| [V065](videos/V065.md) | 00:09.84 | 00:10.32 | 0.48 | cadre vers la droite (pan ou travelling) | 5.82 | 0.24 | -0.32 | -0.88 | constante | 0.4 | faible |
| [V065](videos/V065.md) | 00:12.60 | 00:13.00 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) | 14.47 | -6.88 | 0.42 | 1.72 | ralentit | 0.95 | faible |
| [V065](videos/V065.md) | 00:21.76 | 00:22.24 | 0.48 | rapprochement (zoom avant ou dolly-in) | 1.57 | -0.35 | 9.32 | 1.37 | constante | 0.51 | moyenne |
| [V065](videos/V065.md) | 00:22.92 | 00:23.44 | 0.52 | rapprochement (zoom avant ou dolly-in) | -1.32 | -0.85 | 9 | -0.59 | ralentit | 0.49 | faible |
| [V066](videos/V066.md) | 00:00.04 | 00:00.50 | 0.46 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) | -9.59 | -5.76 | 1.42 | -2.25 | accélère | 0.54 | moyenne |
| [V066](videos/V066.md) | 00:00.67 | 00:01.21 | 0.54 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.5 | 0.09 | -8.23 | -11.27 | ralentit | 0.78 | faible |
| [V066](videos/V066.md) | 00:01.71 | 00:02.13 | 0.42 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 13.82 | 13.27 | 19.64 | -22.98 | constante | 4.26 | faible |
| [V066](videos/V066.md) | 00:04.09 | 00:04.63 | 0.54 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 7.32 | 0.93 | -33.18 | -8.22 | constante | 1.29 | faible |
| [V066](videos/V066.md) | 00:09.18 | 00:09.63 | 0.46 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 13.45 | 3.71 | -21.64 | 7.72 | accélère | 1.18 | faible |
| [V066](videos/V066.md) | 00:11.14 | 00:11.59 | 0.46 | rapprochement (zoom avant ou dolly-in) | -0.29 | -0.18 | 3.96 | 2.07 | constante | 0.38 | faible |
| [V067](videos/V067.md) | 00:01.73 | 00:02.17 | 0.43 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.63 | -4.48 | 5.03 | -3.05 | constante | 0.67 | faible |
| [V067](videos/V067.md) | 00:04.33 | 00:04.77 | 0.43 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.42 | 6.09 | 9.08 | 2.41 | constante | 0.91 | faible |
| [V067](videos/V067.md) | 00:05.40 | 00:06.57 | 1.17 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.33 | 7.3 | 9.45 | 0.47 | constante | 1.98 | faible |
| [V068](videos/V068.md) | 00:03.10 | 00:03.53 | 0.43 | rapprochement (zoom avant ou dolly-in) | -0.83 | 1.88 | 6.49 | 2.35 | constante | 0.78 | faible |
| [V068](videos/V068.md) | 00:04.67 | 00:05.17 | 0.5 | rapprochement (zoom avant ou dolly-in) | -0.45 | 1.58 | 3.58 | 2.59 | constante | 0.56 | faible |
| [V068](videos/V068.md) | 00:05.80 | 00:06.43 | 0.63 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.64 | -6.51 | -13.15 | 2.91 | constante | 1.03 | faible |
| [V068](videos/V068.md) | 00:06.83 | 00:07.63 | 0.8 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.46 | 4.78 | 11.46 | 0.28 | constante | 0.9 | faible |
| [V068](videos/V068.md) | 00:08.40 | 00:08.80 | 0.4 | cadre vers le bas (tilt ou pedestal) | -0.67 | 8.83 | 1.04 | -0.67 | accélère | 0.45 | moyenne |
| [V068](videos/V068.md) | 00:09.27 | 00:09.67 | 0.4 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.1 | 8.72 | -11.82 | -1.43 | ralentit | 0.78 | faible |
| [V070](videos/V070.md) | 00:03.03 | 00:03.50 | 0.47 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.66 | -0.66 | -10.65 | 6.75 | ralentit | 1.9 | faible |
| [V070](videos/V070.md) | 00:05.20 | 00:05.60 | 0.4 | éloignement (zoom arrière ou dolly-out) | 0.3 | -0.13 | -4.69 | -0.08 | — | 0.69 | faible |
| [V070](videos/V070.md) | 00:06.13 | 00:06.73 | 0.6 | éloignement (zoom arrière ou dolly-out) | -0.3 | -0.04 | -3.64 | -0.24 | — | 0.48 | faible |
| [V070](videos/V070.md) | 00:17.00 | 00:17.57 | 0.57 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.22 | 9.24 | 19.49 | -1.78 | accélère | 1.14 | faible |
| [V070](videos/V070.md) | 00:18.00 | 00:19.30 | 1.3 | rapprochement (zoom avant ou dolly-in) | -0.17 | 1.76 | 23.62 | -0.03 | ralentit | 0.55 | moyenne |
| [V070](videos/V070.md) | 00:21.17 | 00:21.63 | 0.47 | éloignement (zoom arrière ou dolly-out) | -1.04 | 0.81 | -4.42 | 0.38 | constante | 0.34 | faible |
| [V070](videos/V070.md) | 00:22.70 | 00:23.33 | 0.63 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -14.68 | 0.62 | -48.01 | 5.71 | constante | 1.3 | faible |
| [V070](videos/V070.md) | 00:23.33 | 00:24.00 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -9.28 | -7.31 | -77.33 | 7.13 | constante | 2 | faible |
| [V070](videos/V070.md) | 00:24.60 | 00:25.00 | 0.4 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -0.75 | -1.91 | -10.44 | 8.45 | accélère | 0.41 | moyenne |
| [V070](videos/V070.md) | 00:25.50 | 00:26.27 | 0.77 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.14 | -6.25 | -46.79 | 17.13 | constante | 0.66 | moyenne |
| [V070](videos/V070.md) | 00:27.90 | 00:28.30 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.42 | 0.23 | 5.55 | -2.33 | — | 0.38 | faible |
| [V070](videos/V070.md) | 00:28.30 | 00:29.00 | 0.7 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.32 | -0.44 | 9.76 | -4.71 | constante | 0.48 | moyenne |
| [V070](videos/V070.md) | 00:29.10 | 00:30.10 | 1 | rapprochement (zoom avant ou dolly-in) | -1.15 | -1.04 | 16.39 | -1.95 | accélère | 0.8 | faible |
| [V070](videos/V070.md) | 00:32.47 | 00:33.30 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 14.08 | -15.79 | -57.27 | -16.01 | accélère | 3.48 | faible |
| [V070](videos/V070.md) | 00:34.00 | 00:34.60 | 0.6 | éloignement (zoom arrière ou dolly-out) | -0.18 | -0.02 | -18.8 | -2.04 | constante | 0.75 | faible |
| [V070](videos/V070.md) | 00:34.97 | 00:35.40 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -3.81 | 0.97 | -28.81 | -2.3 | constante | 1.48 | faible |
| [V070](videos/V070.md) | 00:35.40 | 00:36.30 | 0.9 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -5.8 | 2.08 | -35.22 | -9.87 | constante | 1.95 | faible |
| [V070](videos/V070.md) | 00:39.00 | 00:39.90 | 0.9 | éloignement (zoom arrière ou dolly-out) | 1.29 | 1.21 | -5.34 | -0.95 | ralentit | 0.4 | faible |
| [V070](videos/V070.md) | 00:41.23 | 00:42.97 | 1.73 | éloignement (zoom arrière ou dolly-out) | 1.44 | 1.22 | -8.92 | 0.17 | constante | 0.53 | moyenne |
| [V071](videos/V071.md) | 00:02.29 | 00:02.79 | 0.5 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.19 | 13.56 | 16.33 | 1.42 | accélère | 1.36 | faible |
| [V071](videos/V071.md) | 00:03.92 | 00:04.42 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 10.26 | 38.95 | -34.22 | -6.41 | ralentit | 3.27 | faible |
| [V071](videos/V071.md) | 00:06.51 | 00:07.26 | 0.75 | cadre fixe, sujets/objets en mouvement | 0 | 0.02 | 0.04 | -0.04 | — | 0.13 | faible |
| [V071](videos/V071.md) | 00:09.38 | 00:10.34 | 0.96 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.46 | 72.74 | -16.08 | 1.52 | accélère | 1.24 | faible |
| [V071](videos/V071.md) | 00:11.43 | 00:12.14 | 0.71 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -7.72 | 15.24 | -32.34 | -55.03 | ralentit | 2.8 | faible |
| [V071](videos/V071.md) | 00:12.26 | 00:12.72 | 0.46 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.41 | 2.12 | -19.12 | -7.46 | ralentit | 0.61 | moyenne |
| [V071](videos/V071.md) | 00:15.10 | 00:15.85 | 0.75 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.53 | 40.03 | -41.37 | -0.55 | ralentit | 1.42 | faible |
| [V071](videos/V071.md) | 00:17.81 | 00:18.44 | 0.63 | cadre vers la droite (pan ou travelling) | 38.82 | -0.15 | -1.15 | -1.98 | accélère | 0.82 | faible |
| [V071](videos/V071.md) | 00:19.85 | 00:20.90 | 1.04 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.24 | 27.64 | -21.69 | -0.12 | ralentit | 1.27 | faible |
| [V071](videos/V071.md) | 00:21.98 | 00:22.44 | 0.46 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -10.51 | -8.28 | -4.45 | 7.97 | constante | 1.54 | faible |
| [V071](videos/V071.md) | 00:22.65 | 00:23.77 | 1.13 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -11.33 | -10.06 | -11.96 | 9.99 | accélère | 4.44 | faible |
| [V071](videos/V071.md) | 00:24.02 | 00:24.61 | 0.58 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 25 | 11.17 | -20.85 | -5.88 | constante | 3.71 | faible |
| [V071](videos/V071.md) | 00:29.11 | 00:29.57 | 0.46 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -6.02 | 25.63 | -43.11 | 8.25 | ralentit | 2.07 | faible |
| [V071](videos/V071.md) | 00:29.78 | 00:30.53 | 0.75 | éloignement (zoom arrière ou dolly-out) | -1.11 | 0.45 | -23.38 | 0.82 | constante | 0.43 | moyenne |
| [V072](videos/V072.md) | 00:01.16 | 00:01.70 | 0.53 | cadre vers le haut (tilt ou pedestal) | 0.42 | -15.44 | -0.19 | 0.65 | constante | 0.29 | faible |
| [V072](videos/V072.md) | 00:02.83 | 00:03.29 | 0.47 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.98 | -13.59 | -13.76 | 2.83 | constante | 1.02 | faible |
| [V072](videos/V072.md) | 00:03.36 | 00:03.79 | 0.43 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -2.04 | -5.9 | 21.87 | 0.23 | constante | 0.4 | faible |
| [V072](videos/V072.md) | 00:11.28 | 00:11.91 | 0.63 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -32.48 | 1.43 | -48.14 | 11.53 | constante | 2.61 | faible |
| [V072](videos/V072.md) | 00:11.95 | 00:12.41 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -13.7 | 1.73 | -20.92 | 6.07 | ralentit | 1.39 | faible |
| [V072](videos/V072.md) | 00:13.24 | 00:13.71 | 0.47 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -0.53 | 11.27 | 43.17 | 12.91 | constante | 1.57 | faible |
| [V072](videos/V072.md) | 00:15.34 | 00:15.97 | 0.63 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.37 | 0.85 | -5.28 | 5.5 | constante | 0.38 | faible |
| [V072](videos/V072.md) | 00:16.21 | 00:16.74 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -6.22 | -4.81 | -9.06 | -12.84 | constante | 1.36 | faible |
| [V072](videos/V072.md) | 00:20.13 | 00:20.73 | 0.6 | éloignement (zoom arrière ou dolly-out) | 1.05 | 0.27 | -12.28 | 0.55 | ralentit | 0.46 | faible |
| [V072](videos/V072.md) | 00:22.50 | 00:23.13 | 0.63 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 27.53 | 13.22 | 47.86 | -19.56 | constante | 3.55 | faible |
| [V072](videos/V072.md) | 00:25.76 | 00:26.36 | 0.6 | rapprochement (zoom avant ou dolly-in) | -0.35 | -0.2 | 16.54 | -0.5 | — | 0.32 | faible |
| [V072](videos/V072.md) | 00:32.11 | 00:32.84 | 0.73 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 9.95 | 16.46 | 70.29 | 11.77 | constante | 2.4 | faible |
| [V072](videos/V072.md) | 00:34.97 | 00:36.24 | 1.26 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -13.62 | 12.21 | -26.07 | -18.96 | accélère | 1.72 | faible |
| [V072](videos/V072.md) | 00:38.44 | 00:39.13 | 0.7 | éloignement (zoom arrière ou dolly-out) | 1.01 | -0.92 | -30.6 | -0.81 | accélère | 0.67 | faible |
| [V072](videos/V072.md) | 00:39.33 | 00:39.87 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 22.75 | -14.23 | -28.38 | 17.21 | accélère | 3.53 | faible |
| [V072](videos/V072.md) | 00:41.23 | 00:41.70 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -9.35 | -10.7 | 12.47 | 9.46 | constante | 2.01 | faible |
| [V072](videos/V072.md) | 00:47.42 | 00:47.85 | 0.43 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 7.29 | 0.45 | -5.73 | 0.99 | constante | 0.22 | faible |
| [V072](videos/V072.md) | 00:48.25 | 00:48.75 | 0.5 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.22 | -0.85 | 20.37 | -18.33 | accélère | 1.59 | faible |
| [V072](videos/V072.md) | 00:50.32 | 00:50.75 | 0.43 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -2.12 | -0.58 | -8.33 | -9.13 | constante | 0.48 | faible |
| [V073](videos/V073.md) | 00:02.21 | 00:02.81 | 0.6 | rapprochement (zoom avant ou dolly-in) | 1.41 | -0.04 | 7.04 | -1.64 | constante | 0.55 | faible |
| [V073](videos/V073.md) | 00:02.91 | 00:03.58 | 0.67 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -6.3 | -1.49 | -9.26 | 1.86 | constante | 0.86 | faible |
| [V073](videos/V073.md) | 00:09.33 | 00:09.80 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -129.92 | 7.83 | 17.93 | -12.36 | constante | 2.46 | faible |
| [V073](videos/V073.md) | 00:17.19 | 00:17.59 | 0.4 | éloignement (zoom arrière ou dolly-out) | -0.32 | 0.03 | -5.46 | -1.41 | constante | 0.53 | faible |
| [V073](videos/V073.md) | 00:20.67 | 00:21.07 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -11.75 | -11.93 | 30.05 | 25.04 | constante | 4.48 | faible |
| [V073](videos/V073.md) | 00:23.08 | 00:23.61 | 0.54 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -16.58 | -0.35 | 16.1 | 16.15 | constante | 2.29 | faible |
| [V073](videos/V073.md) | 00:33.48 | 00:33.91 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -32.57 | 34.44 | -42.26 | -23.39 | constante | 7.51 | faible |
| [V073](videos/V073.md) | 00:36.86 | 00:37.62 | 0.77 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -19.73 | 1.75 | -29.97 | -9.41 | constante | 1.72 | vérifiée (contredit) |
| [V073](videos/V073.md) | 00:39.06 | 00:39.50 | 0.43 | rapprochement (zoom avant ou dolly-in) | -2.15 | -0.47 | 19.97 | 2.37 | constante | 0.81 | faible |
| [V073](videos/V073.md) | 00:40.23 | 00:40.67 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.59 | 0.79 | -15.21 | -0.05 | constante | 0.39 | faible |
| [V073](videos/V073.md) | 00:41.57 | 00:42.04 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.71 | -0.64 | 5.49 | 1.47 | constante | 0.35 | faible |
| [V073](videos/V073.md) | 00:44.15 | 00:44.55 | 0.4 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.51 | 4.34 | -4.32 | 0.3 | constante | 0.73 | faible |
| [V073](videos/V073.md) | 00:51.57 | 00:52.01 | 0.43 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 9.32 | -0.18 | -4.79 | -0.15 | accélère | 0.33 | faible |
| [V073](videos/V073.md) | 00:53.68 | 00:54.25 | 0.57 | rapprochement (zoom avant ou dolly-in) | -1.28 | 1 | 4.68 | -0.28 | constante | 0.47 | faible |
| [V074](videos/V074.md) | 00:08.60 | 00:09.03 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 7.21 | -6.45 | 25.82 | 1.72 | constante | 0.91 | faible |
| [V074](videos/V074.md) | 00:10.40 | 00:10.83 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 5.83 | -5.47 | 6.05 | 10.64 | constante | 1.03 | faible |
| [V074](videos/V074.md) | 00:11.86 | 00:12.66 | 0.8 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.21 | 4.6 | 8.81 | 0.77 | constante | 0.38 | faible |
| [V074](videos/V074.md) | 00:13.16 | 00:13.70 | 0.53 | cadre vers la gauche (pan ou travelling) | -6.96 | -1.34 | 0.7 | -0.08 | constante | 0.36 | faible |
| [V074](videos/V074.md) | 00:15.69 | 00:16.29 | 0.6 | rapprochement (zoom avant ou dolly-in) | -0.92 | 0.03 | 2.93 | 0.92 | constante | 0.23 | faible |
| [V074](videos/V074.md) | 00:22.93 | 00:24.09 | 1.17 | éloignement (zoom arrière ou dolly-out) | -0.46 | -0.18 | -4.07 | 0.04 | constante | 0.27 | faible |
| [V074](videos/V074.md) | 00:28.22 | 00:28.66 | 0.43 | éloignement (zoom arrière ou dolly-out) | 0.74 | 0.25 | -4.38 | -1.33 | constante | 0.33 | faible |
| [V074](videos/V074.md) | 00:33.36 | 00:33.82 | 0.47 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.2 | -11.2 | 35.96 | -2.16 | constante | 0.47 | faible |
| [V074](videos/V074.md) | 00:38.82 | 00:40.09 | 1.27 | éloignement (zoom arrière ou dolly-out) | -2.39 | -0.11 | -6.12 | -1.86 | constante | 0.4 | faible |
| [V074](videos/V074.md) | 00:46.12 | 00:46.82 | 0.7 | rapprochement (zoom avant ou dolly-in) | -0.08 | 0.06 | 4.53 | -0.68 | — | 0.31 | faible |
| [V075](videos/V075.md) | 00:02.08 | 00:02.50 | 0.42 | éloignement (zoom arrière ou dolly-out) | -0.13 | -2.07 | -10.7 | -1 | constante | 0.43 | moyenne |
| [V075](videos/V075.md) | 00:02.63 | 00:03.67 | 1.04 | rapprochement (zoom avant ou dolly-in) | -0.58 | -0.69 | 10.15 | 0.66 | constante | 0.72 | faible |
| [V075](videos/V075.md) | 00:08.29 | 00:09.21 | 0.92 | cadre vers le bas (tilt ou pedestal) | 0.42 | 4.66 | 1.46 | -1.16 | constante | 0.53 | faible |
| [V075](videos/V075.md) | 00:09.83 | 00:11.33 | 1.5 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.72 | -1.34 | 62.21 | 0.15 | ralentit | 0.8 | faible |
| [V075](videos/V075.md) | 00:16.46 | 00:16.88 | 0.42 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 5.43 | -0.22 | -5.81 | 0.9 | constante | 0.74 | faible |
| [V075](videos/V075.md) | 00:18.50 | 00:19.21 | 0.71 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -24.98 | 0.5 | 15.46 | -1.58 | constante | 2.63 | faible |
| [V075](videos/V075.md) | 00:21.54 | 00:23.50 | 1.96 | rapprochement (zoom avant ou dolly-in) | -0.26 | 0.04 | 15.75 | 1.2 | — | 0.4 | moyenne |
| [V076](videos/V076.md) | 00:00.68 | 00:03.52 | 2.84 | rapprochement (zoom avant ou dolly-in) | -1.78 | 0.16 | 3.88 | 0.81 | constante | 0.38 | faible |
| [V076](videos/V076.md) | 00:03.84 | 00:07.40 | 3.56 | rapprochement (zoom avant ou dolly-in) | -0.43 | -1.43 | 8.83 | 0.48 | accélère | 0.55 | faible |
| [V076](videos/V076.md) | 00:18.16 | 00:18.56 | 0.4 | éloignement (zoom arrière ou dolly-out) | 0.55 | 0.17 | -3.76 | -0.2 | — | 0.44 | faible |
| [V077](videos/V077.md) | 00:03.88 | 00:04.55 | 0.67 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 7.46 | 10.46 | 11.47 | -18.35 | constante | 3.53 | faible |
| [V077](videos/V077.md) | 00:05.05 | 00:05.46 | 0.4 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.84 | 4.13 | -7.54 | -0.93 | constante | 1.16 | faible |
| [V077](videos/V077.md) | 00:10.18 | 00:11.18 | 1 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -5.77 | 7.42 | 28.71 | 41.45 | constante | 1.84 | faible |
| [V077](videos/V077.md) | 00:13.06 | 00:13.49 | 0.44 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0.29 | 3.99 | 27.91 | 21.83 | constante | 1.1 | faible |
| [V077](videos/V077.md) | 00:13.49 | 00:14.33 | 0.84 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 1.05 | 0.65 | 15.58 | 21.33 | ralentit | 0.78 | faible |
| [V077](videos/V077.md) | 00:15.23 | 00:15.67 | 0.44 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 3.73 | -0.34 | 11.42 | -8.78 | constante | 0.74 | faible |
| [V077](videos/V077.md) | 00:15.67 | 00:16.30 | 0.64 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 2.53 | -0.21 | 16.39 | -7.17 | constante | 0.55 | faible |
| [V077](videos/V077.md) | 00:17.07 | 00:17.64 | 0.57 | cadre vers le haut (tilt ou pedestal) | 2.16 | -6.22 | 1.23 | -0.35 | constante | 0.54 | faible |
| [V077](videos/V077.md) | 00:18.41 | 00:19.05 | 0.64 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 4.46 | -1.62 | -11.68 | -9.17 | constante | 1.24 | faible |
| [V077](videos/V077.md) | 00:20.05 | 00:20.49 | 0.44 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.69 | -0.91 | 11.68 | -5.06 | constante | 0.46 | faible |
| [V077](videos/V077.md) | 00:20.49 | 00:21.79 | 1.31 | rapprochement (zoom avant ou dolly-in) | 0.02 | -0.57 | 9.62 | 1.51 | — | 0.35 | faible |
| [V077](videos/V077.md) | 00:22.46 | 00:22.93 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 4.4 | -10.52 | -32.69 | -9.85 | constante | 1.63 | faible |
| [V077](videos/V077.md) | 00:24.64 | 00:25.37 | 0.74 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -7.17 | 18.19 | -86.95 | 18.66 | ralentit | 3.59 | faible |
| [V077](videos/V077.md) | 00:27.72 | 00:28.15 | 0.44 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.34 | -5.57 | 10.89 | 0.73 | constante | 1.17 | faible |
| [V077](videos/V077.md) | 00:28.15 | 00:29.19 | 1.04 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0.23 | -9.99 | 14.99 | 9.84 | constante | 1.5 | faible |
| [V077](videos/V077.md) | 00:30.33 | 00:30.86 | 0.54 | éloignement (zoom arrière ou dolly-out) | 0.47 | 0.19 | -4.55 | -1.03 | — | 0.38 | faible |
| [V077](videos/V077.md) | 00:31.13 | 00:31.70 | 0.57 | éloignement (zoom arrière ou dolly-out) | 0.49 | 0.34 | -5.36 | 0.1 | — | 0.35 | faible |
| [V077](videos/V077.md) | 00:33.11 | 00:33.61 | 0.5 | éloignement (zoom arrière ou dolly-out) | 0 | -2.15 | -23.23 | 0.17 | constante | 0.49 | faible |
| [V077](videos/V077.md) | 00:35.18 | 00:35.68 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 4.39 | 6.64 | -9.39 | 0.45 | constante | 1.04 | faible |
| [V077](videos/V077.md) | 00:35.88 | 00:36.32 | 0.44 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -1.61 | 1.18 | -33.85 | 20.68 | constante | 1.77 | faible |
| [V077](videos/V077.md) | 00:39.87 | 00:40.27 | 0.4 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.4 | -7.32 | 10.19 | -2.67 | constante | 0.51 | faible |
| [V077](videos/V077.md) | 00:40.64 | 00:41.07 | 0.44 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.63 | -5.18 | 3.95 | -4.86 | constante | 0.42 | faible |
| [V077](videos/V077.md) | 00:42.04 | 00:42.45 | 0.4 | rapprochement (zoom avant ou dolly-in) | 0.45 | 2.3 | 4.63 | 2.11 | constante | 0.47 | faible |
| [V077](videos/V077.md) | 00:44.66 | 00:45.09 | 0.44 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.29 | 0.52 | -13.4 | -4.97 | — | 0.45 | faible |
| [V077](videos/V077.md) | 00:46.30 | 00:46.70 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 21.26 | 22.48 | -25.98 | 23.37 | ralentit | 3.93 | faible |
| [V077](videos/V077.md) | 00:46.76 | 00:47.23 | 0.47 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.75 | 9.62 | -77.11 | 20.24 | constante | 2.28 | faible |
| [V077](videos/V077.md) | 00:48.40 | 00:48.81 | 0.4 | cadre vers la gauche (pan ou travelling) + rotation horaire du cadre (roll) | -6.22 | 0.44 | -0.64 | 8.29 | constante | 1.16 | faible |
| [V077](videos/V077.md) | 00:49.88 | 00:50.28 | 0.4 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -2.21 | 1.36 | 32.73 | 14.57 | constante | 1.8 | faible |
| [V077](videos/V077.md) | 00:53.22 | 00:54.26 | 1.04 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.19 | -4.24 | 46.7 | -1.23 | constante | 0.53 | faible |
| [V077](videos/V077.md) | 00:55.17 | 00:58.48 | 3.31 | éloignement (zoom arrière ou dolly-out) | 0.47 | -0.29 | -8.65 | -0.15 | — | 0.39 | faible |
| [V078](videos/V078.md) | 00:03.27 | 00:03.74 | 0.47 | éloignement (zoom arrière ou dolly-out) | -1.49 | -0.64 | -18.34 | -1.07 | ralentit | 0.71 | faible |
| [V078](videos/V078.md) | 00:05.50 | 00:06.87 | 1.37 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 11.1 | 13.51 | -37.45 | 27.95 | constante | 1.24 | vérifiée (partiel) |
| [V078](videos/V078.md) | 00:08.94 | 00:09.34 | 0.4 | éloignement (zoom arrière ou dolly-out) | 0.13 | -1.26 | -9.1 | 2.37 | accélère | 0.59 | faible |
| [V078](videos/V078.md) | 00:15.45 | 00:15.85 | 0.4 | éloignement (zoom arrière ou dolly-out) | -1.42 | -0.4 | -18.18 | -2.06 | ralentit | 0.68 | faible |
| [V079](videos/V079.md) | 00:05.80 | 00:07.27 | 1.47 | rapprochement (zoom avant ou dolly-in) | -0.44 | 0.39 | 8.89 | -0.47 | constante | 0.3 | faible |
| [V079](videos/V079.md) | 00:07.57 | 00:08.31 | 0.74 | rapprochement (zoom avant ou dolly-in) | -0.41 | 0.18 | 7.52 | -1.46 | — | 0.32 | faible |
| [V079](videos/V079.md) | 00:08.98 | 00:10.15 | 1.17 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -5.72 | 1.58 | 23.05 | -8.04 | constante | 0.98 | faible |
| [V079](videos/V079.md) | 00:10.69 | 00:11.29 | 0.6 | rapprochement (zoom avant ou dolly-in) | -1.41 | -0.39 | 4.89 | -1.37 | ralentit | 0.43 | faible |
| [V079](videos/V079.md) | 00:12.23 | 00:12.70 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.85 | 0.12 | 7.73 | -1.25 | constante | 0.55 | faible |
| [V079](videos/V079.md) | 00:13.80 | 00:14.21 | 0.4 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.87 | -0.07 | 5.23 | -0.62 | constante | 0.51 | faible |
| [V079](videos/V079.md) | 00:14.67 | 00:15.14 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.47 | -0.66 | 5.07 | 2.57 | constante | 0.49 | faible |
| [V079](videos/V079.md) | 00:18.09 | 00:18.49 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 8.25 | -5.38 | 24.35 | 4.93 | constante | 1.2 | faible |
| [V079](videos/V079.md) | 00:19.03 | 00:19.43 | 0.4 | rapprochement (zoom avant ou dolly-in) | 2.14 | -0.71 | 7.03 | -0.15 | constante | 0.58 | faible |
| [V079](videos/V079.md) | 00:19.47 | 00:20.04 | 0.57 | éloignement (zoom arrière ou dolly-out) | -1.33 | 0.44 | -8.36 | -2 | accélère | 0.72 | faible |
| [V079](videos/V079.md) | 00:21.48 | 00:22.01 | 0.54 | rapprochement (zoom avant ou dolly-in) | 2.23 | -0.21 | 8.68 | -1.23 | constante | 0.51 | faible |
| [V079](videos/V079.md) | 00:23.52 | 00:24.26 | 0.74 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.63 | -0.14 | 14.57 | -2.49 | accélère | 0.63 | faible |
| [V080](videos/V080.md) | 00:06.83 | 00:07.33 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -10.99 | 9.92 | -19.55 | -1.12 | constante | 1.26 | faible |
| [V080](videos/V080.md) | 00:21.58 | 00:22.12 | 0.53 | éloignement (zoom arrière ou dolly-out) | 1.31 | -0.36 | -12.44 | -1.6 | ralentit | 0.53 | faible |
| [V080](videos/V080.md) | 00:26.11 | 00:26.58 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -12.47 | -5.74 | 22.49 | 1.44 | ralentit | 1.11 | faible |
| [V080](videos/V080.md) | 00:40.17 | 00:40.84 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -10.92 | -17.64 | 17.69 | -15.42 | accélère | 0.93 | faible |
| [V080](videos/V080.md) | 00:41.27 | 00:41.77 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 23.65 | -21.59 | 20.17 | -1.14 | constante | 0.65 | faible |
| [V080](videos/V080.md) | 00:48.20 | 00:48.76 | 0.57 | rapprochement (zoom avant ou dolly-in) | 0.19 | 1.06 | 5.75 | 0.92 | constante | 0.38 | faible |
| [V080](videos/V080.md) | 00:48.76 | 00:49.53 | 0.77 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.32 | -0.51 | 6.56 | -0.35 | constante | 0.47 | faible |
| [V080](videos/V080.md) | 00:56.69 | 00:57.36 | 0.67 | éloignement (zoom arrière ou dolly-out) | 1.42 | 0.22 | -4.83 | 1.34 | constante | 0.32 | faible |
| [V080](videos/V080.md) | 00:58.06 | 00:58.89 | 0.83 | cadre vers le bas (tilt ou pedestal) | 0.13 | 8.39 | 1.81 | -1.03 | constante | 0.15 | faible |
| [V080](videos/V080.md) | 00:58.89 | 00:59.42 | 0.53 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.27 | 5.78 | 5.03 | -1.18 | ralentit | 0.33 | faible |
| [V080](videos/V080.md) | 01:08.52 | 01:09.02 | 0.5 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -7.39 | 1.52 | -14.83 | -10.35 | constante | 1.43 | faible |
| [V080](videos/V080.md) | 01:12.41 | 01:13.75 | 1.33 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -17.31 | -23.73 | 45.35 | -14.34 | constante | 1.21 | faible |
| [V080](videos/V080.md) | 01:13.91 | 01:14.88 | 0.97 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -12.58 | -20.56 | 13.25 | 0.95 | constante | 0.98 | faible |
| [V080](videos/V080.md) | 01:17.84 | 01:18.44 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -7.45 | 17.25 | 19.92 | -19.44 | constante | 1.14 | faible |
| [V080](videos/V080.md) | 01:20.84 | 01:21.31 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -25.35 | -15.19 | -12.66 | -12.25 | constante | 2.1 | faible |
| [V080](videos/V080.md) | 01:45.02 | 01:45.89 | 0.87 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 15.76 | -9.05 | 21.82 | 9.54 | constante | 1.75 | faible |
| [V081](videos/V081.md) | 00:01.60 | 00:04.43 | 2.83 | rapprochement (zoom avant ou dolly-in) | -0.19 | 0.33 | 14.47 | 1.03 | — | 0.35 | faible |
| [V081](videos/V081.md) | 00:09.95 | 00:10.49 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) | -5.33 | 6.13 | 0.97 | 0.98 | constante | 0.41 | faible |
| [V081](videos/V081.md) | 00:10.49 | 00:10.92 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -4.34 | 5.38 | 3.33 | 2.11 | constante | 0.47 | faible |
| [V081](videos/V081.md) | 00:16.44 | 00:16.88 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -42.24 | 16.67 | 30.36 | 36.49 | constante | 1.29 | faible |
| [V081](videos/V081.md) | 00:22.20 | 00:23.24 | 1.03 | rapprochement (zoom avant ou dolly-in) | -0.32 | 0.49 | 6.01 | 0.8 | constante | 0.41 | faible |
| [V081](videos/V081.md) | 00:25.80 | 00:26.46 | 0.67 | éloignement (zoom arrière ou dolly-out) | -0.79 | -2.12 | -47.51 | -1.43 | constante | 1.12 | faible |
| [V081](videos/V081.md) | 00:26.50 | 00:28.13 | 1.63 | éloignement (zoom arrière ou dolly-out) | 1.75 | -0.19 | -27.5 | 0.22 | ralentit | 0.86 | faible |
| [V081](videos/V081.md) | 00:28.69 | 00:29.19 | 0.5 | éloignement (zoom arrière ou dolly-out) | 1.54 | -0.19 | -4.99 | -0.33 | ralentit | 0.37 | faible |
| [V081](videos/V081.md) | 00:37.85 | 00:38.98 | 1.13 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -7.27 | -1.86 | 20.98 | 0.92 | constante | 0.64 | faible |
| [V081](videos/V081.md) | 00:39.35 | 00:40.58 | 1.23 | cadre vers la droite (pan ou travelling) | 5.61 | -0.05 | 1.09 | 1.54 | constante | 0.37 | faible |
| [V081](videos/V081.md) | 00:40.95 | 00:41.48 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 8.34 | -9.46 | 13.5 | 18.28 | constante | 1.47 | faible |
| [V081](videos/V081.md) | 00:44.67 | 00:45.14 | 0.47 | rapprochement (zoom avant ou dolly-in) | 1.45 | 0.01 | 10.32 | -0.87 | constante | 0.4 | faible |
| [V081](videos/V081.md) | 00:54.53 | 00:55.29 | 0.77 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.74 | -5.45 | 56.17 | 2.12 | constante | 0.65 | faible |
| [V081](videos/V081.md) | 00:58.69 | 00:59.25 | 0.57 | rapprochement (zoom avant ou dolly-in) | -1.98 | 0.01 | 3.35 | -0.05 | constante | 0.34 | faible |
| [V082](videos/V082.md) | 00:06.34 | 00:06.75 | 0.41 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 16.27 | 22.55 | -76.08 | 58.32 | constante | 4.73 | faible |
| [V082](videos/V082.md) | 00:11.09 | 00:11.56 | 0.48 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 6.53 | -7.34 | 92.37 | 38.28 | accélère | 2.04 | faible |
| [V082](videos/V082.md) | 00:20.54 | 00:21.15 | 0.61 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 19.73 | 29.97 | -69.22 | 14.73 | constante | 5.73 | faible |
| [V082](videos/V082.md) | 00:21.76 | 00:22.21 | 0.44 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.07 | -0.45 | -19.84 | 6.89 | constante | 0.89 | faible |
| [V083](videos/V083.md) | 00:14.19 | 00:14.85 | 0.66 | rapprochement (zoom avant ou dolly-in) | 0.14 | 1.42 | 13.7 | -0.18 | constante | 0.8 | faible |
| [V083](videos/V083.md) | 00:15.58 | 00:17.01 | 1.43 | éloignement (zoom arrière ou dolly-out) | -0.53 | 0.7 | -5.01 | -0.38 | ralentit | 0.45 | faible |
| [V083](videos/V083.md) | 00:20.17 | 00:21.76 | 1.59 | éloignement (zoom arrière ou dolly-out) | 1.39 | 0.41 | -4.28 | 0.81 | constante | 0.37 | faible |
| [V083](videos/V083.md) | 00:24.12 | 00:24.82 | 0.7 | rapprochement (zoom avant ou dolly-in) | 0.29 | -0.57 | 13.26 | -0.77 | — | 0.52 | faible |
| [V083](videos/V083.md) | 00:25.55 | 00:27.01 | 1.46 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.21 | -1.71 | 16.13 | 0.15 | constante | 0.45 | faible |
| [V083](videos/V083.md) | 00:29.21 | 00:30.47 | 1.26 | éloignement (zoom arrière ou dolly-out) | -0.99 | -1.34 | -8.02 | 0.46 | constante | 0.46 | faible |
| [V083](videos/V083.md) | 00:30.54 | 00:31.73 | 1.2 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.78 | -0.94 | -17.49 | 0.92 | constante | 0.6 | faible |
| [V084](videos/V084.md) | 00:05.87 | 00:06.27 | 0.4 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.2 | 4.24 | 13.8 | -0.53 | constante | 1.03 | faible |
| [V084](videos/V084.md) | 00:08.61 | 00:10.61 | 2 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 13.02 | 9.17 | -22.54 | -0.02 | constante | 1 | faible |
| [V084](videos/V084.md) | 00:12.01 | 00:12.81 | 0.8 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 6.46 | 12.54 | -10.79 | -9.34 | constante | 0.71 | faible |
| [V085](videos/V085.md) | 00:07.32 | 00:07.82 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -4.37 | -6.32 | 18.44 | -0.53 | constante | 0.66 | faible |
| [V085](videos/V085.md) | 00:15.37 | 00:16.07 | 0.7 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.96 | -24.1 | 6.49 | 1.03 | ralentit | 0.59 | faible |
| [V085](videos/V085.md) | 00:16.34 | 00:16.88 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 28.86 | 32.16 | -41.3 | -75.26 | constante | 1.84 | faible |
| [V085](videos/V085.md) | 00:19.12 | 00:19.52 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -12.42 | 15.95 | 20.07 | 8.7 | constante | 0.94 | faible |
| [V085](videos/V085.md) | 00:19.52 | 00:20.18 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -42.53 | 7.91 | 17.64 | 1.48 | accélère | 0.68 | faible |
| [V085](videos/V085.md) | 00:20.99 | 00:21.65 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -10.06 | -14.86 | 21.83 | -32.32 | constante | 1.97 | faible |
| [V085](videos/V085.md) | 00:25.30 | 00:25.70 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 21.74 | 9.83 | 32.76 | 16.32 | constante | 3.62 | faible |
| [V085](videos/V085.md) | 00:29.17 | 00:31.48 | 2.31 | rapprochement (zoom avant ou dolly-in) | 0 | -0.01 | 7.35 | 0.07 | — | 0.27 | vérifiée (confirmé) |
| [V085](videos/V085.md) | 00:37.33 | 00:37.76 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 56.38 | -21.79 | 78.9 | -26.34 | ralentit | 3.82 | faible |
| [V085](videos/V085.md) | 00:39.20 | 00:39.63 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 37.5 | -16.69 | 113.86 | 24.67 | constante | 2.78 | faible |
| [V085](videos/V085.md) | 00:41.61 | 00:42.04 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 7.31 | 0.21 | 6.81 | 8.16 | constante | 0.62 | faible |
| [V085](videos/V085.md) | 00:44.05 | 00:44.48 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.05 | 9.73 | -6.72 | -1.02 | accélère | 0.53 | faible |
| [V085](videos/V085.md) | 00:46.25 | 00:46.72 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -10.52 | -18.93 | 9.03 | 11.16 | constante | 0.66 | faible |
| [V085](videos/V085.md) | 00:48.62 | 00:49.22 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -25.8 | -31.58 | -41.68 | 50.42 | constante | 2.56 | faible |
| [V085](videos/V085.md) | 00:53.07 | 00:53.47 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -11.65 | 17.84 | 56.7 | -24 | constante | 1.48 | faible |
| [V085](videos/V085.md) | 00:53.87 | 00:54.30 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -8.54 | -27.41 | 7.28 | -29.7 | constante | 1.01 | faible |
| [V085](videos/V085.md) | 00:54.37 | 00:54.97 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -15.04 | -31.53 | 35.15 | 28.04 | constante | 4.25 | faible |
| [V085](videos/V085.md) | 00:57.98 | 00:58.55 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 68.22 | -68.11 | 56.53 | -38.49 | ralentit | 4.63 | faible |
| [V085](videos/V085.md) | 01:01.52 | 01:01.96 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 57.04 | -34.66 | -115.72 | 26.22 | constante | 3.09 | faible |
| [V085](videos/V085.md) | 01:05.10 | 01:05.70 | 0.6 | rapprochement (zoom avant ou dolly-in) | 1.02 | -0.19 | 7.36 | 1.07 | constante | 0.6 | faible |
| [V085](videos/V085.md) | 01:07.97 | 01:08.41 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -7.9 | 9.75 | -54.66 | 0.18 | constante | 0.64 | faible |
| [V085](videos/V085.md) | 01:20.34 | 01:20.77 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -17.89 | 10.95 | -6.52 | -0.56 | ralentit | 0.66 | faible |
| [V085](videos/V085.md) | 01:36.04 | 01:36.44 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.5 | -0.12 | 20.64 | -1.22 | — | 0.34 | faible |
| [V086](videos/V086.md) | 00:01.10 | 00:01.90 | 0.8 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 39 | 33.33 | -45.35 | 40.72 | ralentit | 3.26 | faible |
| [V086](videos/V086.md) | 00:02.44 | 00:02.94 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -45.06 | 24.21 | 37.73 | -34.17 | constante | 4.05 | faible |
| [V086](videos/V086.md) | 00:04.01 | 00:04.41 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 37.21 | -69.03 | -71.21 | -17.83 | constante | 5.66 | faible |
| [V086](videos/V086.md) | 00:05.77 | 00:06.34 | 0.57 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.58 | -11.44 | 4.32 | 1.42 | ralentit | 0.51 | faible |
| [V086](videos/V086.md) | 00:08.25 | 00:09.08 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 44.54 | 35.1 | -62.57 | 40.19 | ralentit | 3.57 | faible |
| [V086](videos/V086.md) | 00:09.68 | 00:10.15 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -43.94 | 21.85 | 39.18 | -32.67 | constante | 4.05 | faible |
| [V086](videos/V086.md) | 00:11.05 | 00:11.58 | 0.53 | rapprochement (zoom avant ou dolly-in) | 0.89 | 0.33 | 10.04 | -1.65 | ralentit | 0.62 | faible |
| [V086](videos/V086.md) | 00:14.85 | 00:15.25 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 9.99 | -13.54 | -30.16 | -47.62 | constante | 4.58 | faible |
| [V086](videos/V086.md) | 00:19.83 | 00:20.23 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -16.28 | 0.87 | 27.89 | -10.78 | constante | 0.76 | faible |
| [V086](videos/V086.md) | 00:20.40 | 00:21.13 | 0.73 | rapprochement (zoom avant ou dolly-in) | 0.02 | 1.21 | 55.82 | -0.4 | constante | 0.63 | faible |
| [V086](videos/V086.md) | 00:21.33 | 00:21.76 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -11.14 | 6.62 | 34.24 | 66.23 | accélère | 3.94 | faible |
| [V086](videos/V086.md) | 00:23.63 | 00:24.23 | 0.6 | rapprochement (zoom avant ou dolly-in) | 1.78 | 0.1 | 6.86 | 0.94 | accélère | 0.36 | faible |
| [V086](videos/V086.md) | 00:31.54 | 00:32.15 | 0.6 | cadre vers la droite (pan ou travelling) | 15.27 | -0.14 | 0.33 | -0.51 | ralentit | 0.29 | faible |
| [V086](videos/V086.md) | 00:32.58 | 00:33.88 | 1.3 | rapprochement (zoom avant ou dolly-in) | -0.88 | -0.69 | 43.59 | 0.99 | constante | 0.46 | faible |
| [V086](videos/V086.md) | 00:34.52 | 00:35.02 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -5.49 | 7.59 | -27.24 | 0.64 | ralentit | 1.2 | faible |
| [V086](videos/V086.md) | 00:37.89 | 00:38.89 | 1 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.79 | 7.63 | -66.6 | 0.17 | constante | 0.7 | faible |
| [V086](videos/V086.md) | 00:40.52 | 00:41.16 | 0.63 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 10.38 | 1.99 | 11.57 | 0.82 | constante | 0.58 | faible |
| [V086](videos/V086.md) | 00:42.13 | 00:42.93 | 0.8 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 17.79 | -1.45 | 30.2 | -0.9 | constante | 1.12 | faible |
| [V086](videos/V086.md) | 00:54.51 | 00:54.91 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.64 | 0 | 8.82 | 0 | — | 0.12 | faible |
| [V087](videos/V087.md) | 00:00.20 | 00:01.11 | 0.91 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -3.68 | -0.9 | 9.98 | 1.45 | constante | 0.4 | faible |
| [V087](videos/V087.md) | 00:05.27 | 00:05.77 | 0.5 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.12 | 0 | 15.55 | 0 | constante | 1.01 | faible |
| [V087](videos/V087.md) | 00:06.95 | 00:07.45 | 0.5 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -5.67 | -0.3 | 5.26 | 0.08 | constante | 0.38 | faible |
| [V087](videos/V087.md) | 00:07.49 | 00:08.43 | 0.94 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.92 | -0.67 | 6.94 | 1 | constante | 0.44 | faible |
| [V087](videos/V087.md) | 00:21.79 | 00:22.26 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -5.03 | 7.12 | 7.72 | -2.25 | constante | 0.91 | faible |
| [V087](videos/V087.md) | 00:24.54 | 00:25.25 | 0.7 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.4 | 1.36 | -21.96 | 5.46 | constante | 0.47 | faible |
| [V087](videos/V087.md) | 00:28.80 | 00:29.48 | 0.67 | éloignement (zoom arrière ou dolly-out) | -0.11 | -0.09 | -17.04 | 3.23 | constante | 0.31 | faible |
| [V087](videos/V087.md) | 00:30.15 | 00:30.58 | 0.44 | rapprochement (zoom avant ou dolly-in) | 1.56 | -0.45 | 9.64 | -1.63 | ralentit | 0.47 | faible |
| [V087](videos/V087.md) | 00:36.02 | 00:36.59 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 5.43 | 0.95 | -5.9 | -1.37 | constante | 0.46 | faible |
| [V087](videos/V087.md) | 00:46.26 | 00:46.87 | 0.6 | éloignement (zoom arrière ou dolly-out) | 0.29 | -1.72 | -25.55 | 0.36 | ralentit | 0.47 | faible |
| [V088](videos/V088.md) | 00:00.24 | 00:00.65 | 0.41 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 15.9 | -7.06 | 15.71 | 14.99 | constante | 1.6 | faible |
| [V088](videos/V088.md) | 00:02.36 | 00:03.18 | 0.82 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 9.69 | -5.24 | 48.42 | 13.88 | constante | 2.67 | faible |
| [V088](videos/V088.md) | 00:03.25 | 00:03.69 | 0.44 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 6.03 | -1.15 | 33.89 | 8.87 | constante | 1.96 | faible |
| [V088](videos/V088.md) | 00:04.17 | 00:04.58 | 0.41 | cadre vers la droite (pan ou travelling) + rotation antihoraire du cadre (roll) | 7.24 | -0.78 | -0.81 | -5.74 | constante | 1.24 | faible |
| [V088](videos/V088.md) | 00:06.12 | 00:06.71 | 0.58 | rapprochement (zoom avant ou dolly-in) | -0.89 | 0.89 | 15.44 | -0.39 | ralentit | 0.65 | faible |
| [V088](videos/V088.md) | 00:08.86 | 00:09.54 | 0.68 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 22.78 | -6.56 | 10.6 | -1.29 | constante | 1.25 | faible |
| [V088](videos/V088.md) | 00:22.34 | 00:23.06 | 0.72 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 1.38 | 0.06 | -21.88 | -5.75 | constante | 0.5 | faible |
| [V088](videos/V088.md) | 00:32.40 | 00:33.08 | 0.68 | rapprochement (zoom avant ou dolly-in) | -0.27 | 0.33 | 25.04 | 0.32 | — | 0.44 | faible |
| [V088](videos/V088.md) | 00:33.36 | 00:34.62 | 1.27 | rapprochement (zoom avant ou dolly-in) | -0.35 | 0.17 | 32.46 | -0.55 | — | 0.41 | faible |
| [V088](videos/V088.md) | 00:36.20 | 00:36.74 | 0.55 | éloignement (zoom arrière ou dolly-out) | 0.76 | 0.36 | -3.34 | 1.34 | ralentit | 0.36 | faible |
| [V088](videos/V088.md) | 00:41.43 | 00:42.11 | 0.68 | rapprochement (zoom avant ou dolly-in) | -0.5 | 0.82 | 8.76 | -1.68 | ralentit | 0.34 | faible |
| [V088](videos/V088.md) | 00:45.06 | 00:45.50 | 0.44 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 11.22 | 1.33 | 14.88 | -9.59 | constante | 1.32 | faible |
| [V088](videos/V088.md) | 00:51.32 | 00:51.83 | 0.51 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 50.58 | -1.38 | -10.37 | 0.37 | constante | 0.42 | faible |
| [V088](videos/V088.md) | 00:54.19 | 00:54.70 | 0.51 | cadre vers la droite (pan ou travelling) | 3.74 | -0.11 | 1.18 | 1.3 | constante | 0.45 | faible |
| [V088](videos/V088.md) | 00:56.21 | 00:56.79 | 0.58 | éloignement (zoom arrière ou dolly-out) | -0.72 | 0.07 | -7.03 | 0.14 | constante | 0.38 | faible |
| [V088](videos/V088.md) | 01:06.40 | 01:07.60 | 1.2 | rapprochement (zoom avant ou dolly-in) | -0.11 | 0.25 | 7.17 | 1.2 | — | 0.36 | faible |
| [V088](videos/V088.md) | 01:07.94 | 01:08.66 | 0.72 | rapprochement (zoom avant ou dolly-in) | 1.21 | -0.73 | 12.16 | -1.25 | ralentit | 0.43 | faible |
| [V089](videos/V089.md) | 00:02.99 | 00:03.92 | 0.93 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.68 | 4.05 | -5.93 | 5.56 | constante | 0.77 | faible |
| [V089](videos/V089.md) | 00:04.95 | 00:05.61 | 0.66 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 7.06 | -1.03 | 10.45 | 1.09 | constante | 0.66 | faible |
| [V089](videos/V089.md) | 00:07.81 | 00:08.70 | 0.9 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.52 | 2.23 | -5.29 | -5.73 | constante | 0.53 | faible |
| [V089](videos/V089.md) | 00:08.70 | 00:09.14 | 0.43 | éloignement (zoom arrière ou dolly-out) | -0.14 | 1.77 | -10.96 | 1.22 | accélère | 0.48 | faible |
| [V089](videos/V089.md) | 00:12.33 | 00:12.76 | 0.43 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.12 | -0.67 | 7.33 | -6.21 | accélère | 0.62 | faible |
| [V089](videos/V089.md) | 00:14.39 | 00:15.32 | 0.93 | rapprochement (zoom avant ou dolly-in) | 0.13 | 0.5 | 7.12 | -0.38 | constante | 0.48 | faible |
| [V089](videos/V089.md) | 00:20.30 | 00:21.10 | 0.8 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 23.85 | 34.66 | -58.16 | 22.49 | constante | 2.25 | faible |
| [V089](videos/V089.md) | 00:21.86 | 00:23.72 | 1.86 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 15 | -16.18 | 8 | 10.11 | constante | 0.58 | faible |
| [V091](videos/V091.md) | 00:00.03 | 00:00.77 | 0.73 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1 | -0.19 | -23.95 | 17.74 | accélère | 0.95 | faible |
| [V091](videos/V091.md) | 00:00.77 | 00:01.33 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.85 | 1.42 | -22.52 | 18.02 | constante | 0.71 | faible |
| [V091](videos/V091.md) | 00:03.34 | 00:03.74 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 5.22 | 8.21 | -77.2 | -2.43 | accélère | 2.55 | faible |
| [V091](videos/V091.md) | 00:05.04 | 00:05.54 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 3.65 | -1.01 | 44.42 | 7.92 | constante | 0.91 | faible |
| [V091](videos/V091.md) | 00:05.97 | 00:06.91 | 0.93 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.62 | -0.72 | -23.82 | 16.68 | constante | 0.96 | faible |
| [V091](videos/V091.md) | 00:06.91 | 00:07.47 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.86 | 1.44 | -22.48 | 18.03 | constante | 0.72 | faible |
| [V091](videos/V091.md) | 00:08.78 | 00:09.28 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 9.87 | 10.25 | -83.03 | -1.38 | accélère | 2.56 | faible |
| [V091](videos/V091.md) | 00:11.38 | 00:12.35 | 0.97 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.58 | -0.87 | -24.14 | 16.64 | constante | 0.98 | faible |
| [V091](videos/V091.md) | 00:12.35 | 00:12.91 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.7 | 1.69 | -23.7 | 17.36 | constante | 0.75 | faible |
| [V093](videos/V093.md) | 00:02.57 | 00:03.07 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 9.04 | -0.03 | 35.53 | 14.17 | constante | 0.7 | faible |
| [V093](videos/V093.md) | 00:04.44 | 00:04.87 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 7.07 | -16.81 | -12 | -2.41 | accélère | 0.95 | faible |
| [V093](videos/V093.md) | 00:10.91 | 00:11.68 | 0.77 | rapprochement (zoom avant ou dolly-in) | -1.03 | -1.2 | 9.55 | -3.15 | constante | 0.52 | faible |
| [V093](videos/V093.md) | 00:14.68 | 00:15.85 | 1.17 | rapprochement (zoom avant ou dolly-in) | 1.29 | -0.01 | 12.13 | 0.32 | constante | 0.55 | vérifiée (confirmé) |
| [V093](videos/V093.md) | 00:15.85 | 00:16.65 | 0.8 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.77 | -0.13 | 20.38 | -1.01 | constante | 0.54 | faible |
| [V093](videos/V093.md) | 00:16.65 | 00:17.22 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 9.7 | -6.72 | 42.6 | -0.82 | constante | 0.83 | faible |
| [V093](videos/V093.md) | 00:17.99 | 00:18.42 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -28.15 | 23.55 | 100.37 | 55.21 | accélère | 6.59 | faible |
| [V093](videos/V093.md) | 00:19.69 | 00:20.22 | 0.53 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 0 | -1.16 | 17.51 | 12.71 | ralentit | 0.48 | faible |
| [V093](videos/V093.md) | 00:20.96 | 00:22.03 | 1.07 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.27 | 0.39 | 15.07 | -15.07 | constante | 0.82 | faible |
| [V093](videos/V093.md) | 00:23.46 | 00:24.23 | 0.77 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.74 | 0.19 | -22.98 | 6.08 | ralentit | 0.43 | faible |
| [V093](videos/V093.md) | 00:24.23 | 00:24.80 | 0.57 | éloignement (zoom arrière ou dolly-out) | 0.62 | -0.89 | -9.78 | 0.59 | constante | 0.48 | faible |
| [V093](videos/V093.md) | 00:25.76 | 00:26.20 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -6.03 | -5.93 | -7.85 | -1.21 | constante | 0.84 | faible |
| [V093](videos/V093.md) | 00:26.46 | 00:26.90 | 0.43 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -1.06 | -7.65 | -18.39 | 11.16 | ralentit | 0.93 | faible |
| [V093](videos/V093.md) | 00:32.74 | 00:33.24 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 9.09 | 0.26 | 34.97 | 13.68 | constante | 0.72 | faible |
| [V093](videos/V093.md) | 00:34.57 | 00:35.04 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 6.83 | -16.03 | -12.23 | -0.04 | accélère | 0.99 | faible |
| [V093](videos/V093.md) | 00:35.84 | 00:36.24 | 0.4 | rotation antihoraire du cadre (roll) | 0.72 | -1.01 | 0.99 | -6.14 | constante | 0.37 | faible |
| [V093](videos/V093.md) | 00:41.08 | 00:41.81 | 0.73 | rapprochement (zoom avant ou dolly-in) | -0.93 | -1.32 | 7.33 | -2.92 | constante | 0.44 | faible |
| [V094](videos/V094.md) | 00:02.90 | 00:03.47 | 0.57 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.53 | 4.87 | -6.01 | -0.56 | constante | 0.54 | faible |
| [V094](videos/V094.md) | 00:04.07 | 00:04.83 | 0.77 | éloignement (zoom arrière ou dolly-out) | 0.9 | 1.89 | -4.5 | -1.74 | constante | 0.45 | faible |
| [V094](videos/V094.md) | 00:05.73 | 00:06.33 | 0.6 | rapprochement (zoom avant ou dolly-in) | -0.63 | 0.57 | 8.19 | -0.22 | constante | 0.59 | faible |
| [V094](videos/V094.md) | 00:09.26 | 00:10.23 | 0.97 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -42.97 | 34.03 | -112.71 | -62.35 | accélère | 4.94 | faible |
| [V094](videos/V094.md) | 00:10.76 | 00:11.20 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 16.93 | 12.56 | -34.73 | 52.5 | constante | 3.53 | faible |
| [V094](videos/V094.md) | 00:14.53 | 00:15.49 | 0.97 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -16.41 | 0.88 | 29.15 | 0.9 | constante | 1.05 | faible |
| [V094](videos/V094.md) | 00:15.93 | 00:16.86 | 0.93 | rapprochement (zoom avant ou dolly-in) | 0.7 | -1.56 | 7.42 | -1.32 | ralentit | 0.59 | faible |
| [V094](videos/V094.md) | 00:25.92 | 00:26.59 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -25.28 | 13.32 | 41.69 | 17.38 | accélère | 3.67 | faible |
| [V094](videos/V094.md) | 00:34.12 | 00:34.55 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 7.38 | -5.86 | 26.79 | -7.81 | constante | 1.36 | faible |
| [V094](videos/V094.md) | 00:37.15 | 00:38.09 | 0.93 | rapprochement (zoom avant ou dolly-in) | -0.78 | -1.48 | 77.33 | 0.28 | constante | 0.69 | faible |
| [V094](videos/V094.md) | 00:48.91 | 00:49.38 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 37.03 | -5.65 | 48.51 | 38.93 | accélère | 5.87 | faible |
| [V094](videos/V094.md) | 00:54.48 | 00:54.98 | 0.5 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -16.84 | 0.44 | 16.99 | 0.69 | accélère | 1.12 | faible |
| [V094](videos/V094.md) | 00:56.08 | 00:56.51 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -87.48 | 4.94 | -79.47 | 23.84 | constante | 5.11 | faible |
| [V094](videos/V094.md) | 00:56.51 | 00:57.58 | 1.07 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -39.41 | 0.05 | -129.98 | 18.51 | constante | 2.33 | faible |
| [V094](videos/V094.md) | 00:57.68 | 00:58.21 | 0.53 | éloignement (zoom arrière ou dolly-out) | -0.5 | -0.33 | -119.86 | 1.03 | constante | 1.03 | faible |
| [V094](videos/V094.md) | 00:59.98 | 01:00.51 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 52.5 | 93.15 | -60.14 | 36.19 | constante | 1.79 | faible |
| [V094](videos/V094.md) | 01:00.68 | 01:01.11 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -19.37 | -76.12 | -145.21 | -46.36 | ralentit | 7.28 | faible |
| [V094](videos/V094.md) | 01:20.70 | 01:21.57 | 0.87 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 54.17 | 24.38 | -92.22 | 31.33 | ralentit | 4.22 | faible |
| [V094](videos/V094.md) | 01:27.47 | 01:28.00 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 4.83 | 8.9 | -55.59 | 0.56 | constante | 1.48 | faible |
| [V094](videos/V094.md) | 01:28.43 | 01:29.17 | 0.73 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.77 | 0.6 | -24.63 | -0.12 | constante | 0.75 | faible |
| [V094](videos/V094.md) | 01:31.83 | 01:32.66 | 0.83 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -3.76 | 2.05 | -19.11 | 2.84 | constante | 0.62 | faible |
| [V094](videos/V094.md) | 01:32.76 | 01:33.30 | 0.53 | éloignement (zoom arrière ou dolly-out) | -2.03 | 1.35 | -15.02 | 2.85 | constante | 0.59 | faible |
| [V094](videos/V094.md) | 01:33.70 | 01:34.13 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -3.39 | 1.37 | -9.5 | 0.35 | constante | 0.49 | faible |
| [V094](videos/V094.md) | 01:34.23 | 01:34.73 | 0.5 | éloignement (zoom arrière ou dolly-out) | -1.01 | 1.09 | -6.16 | 0.62 | ralentit | 0.39 | faible |
| [V096](videos/V096.md) | 00:14.42 | 00:14.85 | 0.43 | rapprochement (zoom avant ou dolly-in) | 2.19 | -0.12 | 4.45 | 1.29 | constante | 0.46 | faible |
| [V096](videos/V096.md) | 00:36.59 | 00:37.19 | 0.6 | rapprochement (zoom avant ou dolly-in) | 1.27 | -1 | 10.45 | -0.97 | accélère | 0.64 | faible |
| [V097](videos/V097.md) | 00:06.16 | 00:06.57 | 0.41 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.34 | 22.39 | -6.93 | -12.4 | constante | 1.48 | faible |
| [V097](videos/V097.md) | 00:06.70 | 00:07.15 | 0.44 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.24 | 19.62 | -6.39 | -13.22 | constante | 1.27 | faible |
| [V097](videos/V097.md) | 00:09.00 | 00:09.68 | 0.68 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.11 | 24.91 | -10.42 | -24.96 | ralentit | 1.21 | faible |
| [V097](videos/V097.md) | 00:24.08 | 00:24.49 | 0.41 | éloignement (zoom arrière ou dolly-out) | 0.66 | 0.88 | -5.49 | 1.16 | constante | 0.65 | faible |
| [V097](videos/V097.md) | 00:29.83 | 00:30.28 | 0.44 | éloignement (zoom arrière ou dolly-out) | -0.2 | 0.08 | -5.84 | 1.06 | — | 0.5 | faible |
| [V097](videos/V097.md) | 00:45.02 | 00:45.43 | 0.41 | cadre vers le bas (tilt ou pedestal) + rotation antihoraire du cadre (roll) | -0.09 | 14.76 | -2 | -8 | constante | 0.4 | faible |
| [V097](videos/V097.md) | 00:47.65 | 00:48.10 | 0.44 | cadre vers le bas (tilt ou pedestal) | -0.05 | 20.73 | -0.44 | 0.03 | accélère | 0.03 | faible |
| [V097](videos/V097.md) | 00:48.44 | 00:49.09 | 0.65 | cadre vers le bas (tilt ou pedestal) | -0.03 | 23.94 | -0.11 | -0.01 | constante | 0.02 | faible |
| [V097](videos/V097.md) | 00:49.50 | 00:50.12 | 0.62 | cadre vers le bas (tilt ou pedestal) | -0.08 | 28.33 | -0.39 | -0.04 | constante | 0.07 | faible |
| [V097](videos/V097.md) | 01:02.77 | 01:03.18 | 0.41 | éloignement (zoom arrière ou dolly-out) | -1.06 | 1.1 | -7.1 | -1.24 | constante | 0.62 | faible |
| [V097](videos/V097.md) | 01:11.29 | 01:12.01 | 0.72 | cadre vers le bas (tilt ou pedestal) | 0.03 | 58.83 | 0.32 | 0.13 | constante | 0.09 | faible |
| [V097](videos/V097.md) | 01:12.11 | 01:13.24 | 1.13 | cadre vers le bas (tilt ou pedestal) | -0.09 | 41.77 | -0.21 | 0.15 | ralentit | 0.14 | faible |
| [V097](videos/V097.md) | 01:14.10 | 01:14.54 | 0.44 | cadre vers le bas (tilt ou pedestal) | 0.13 | 15.83 | -1.2 | 0.77 | constante | 0.16 | faible |
| [V097](videos/V097.md) | 01:15.91 | 01:17.00 | 1.09 | cadre vers le bas (tilt ou pedestal) | -0.02 | 33.17 | -0.41 | 0.5 | constante | 0.14 | faible |
| [V097](videos/V097.md) | 01:17.11 | 01:17.72 | 0.62 | cadre vers le bas (tilt ou pedestal) | 0.14 | 46.44 | 0.42 | 0.04 | constante | 0.09 | faible |
| [V097](videos/V097.md) | 01:40.85 | 01:41.53 | 0.68 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.44 | 28.8 | -22.89 | -23.93 | constante | 2.02 | faible |
| [V097](videos/V097.md) | 01:45.36 | 01:45.98 | 0.62 | cadre vers le bas (tilt ou pedestal) | -0.06 | 61.26 | -0.25 | 0.12 | constante | 0.11 | faible |
| [V097](videos/V097.md) | 01:46.19 | 01:46.77 | 0.58 | cadre vers le bas (tilt ou pedestal) | -0.11 | 50.49 | -0.38 | 0.26 | constante | 0.1 | faible |
| [V097](videos/V097.md) | 01:47.18 | 01:47.90 | 0.72 | cadre vers le bas (tilt ou pedestal) | 0.1 | 40.72 | -0.08 | -0.02 | constante | 0.06 | faible |
| [V097](videos/V097.md) | 01:49.02 | 01:49.61 | 0.58 | cadre vers le bas (tilt ou pedestal) | -0.02 | 37.81 | -0.05 | 0.04 | constante | 0.07 | faible |
| [V097](videos/V097.md) | 01:56.28 | 01:56.72 | 0.44 | éloignement (zoom arrière ou dolly-out) | -0.06 | 1.34 | -7.61 | 1.17 | constante | 0.66 | faible |
| [V097](videos/V097.md) | 01:58.33 | 01:58.81 | 0.48 | rapprochement (zoom avant ou dolly-in) | 0.55 | -0.24 | 5.54 | 0.84 | — | 0.52 | faible |
| [V097](videos/V097.md) | 02:01.82 | 02:02.26 | 0.44 | rapprochement (zoom avant ou dolly-in) | 0.5 | -1.28 | 8.55 | 0.91 | — | 0.97 | faible |
| [V097](videos/V097.md) | 02:06.81 | 02:07.22 | 0.41 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -5.17 | -0.32 | -35.14 | -16.4 | constante | 1.77 | faible |
| [V098](videos/V098.md) | 00:01.37 | 00:01.87 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 12.3 | -1.71 | 19.39 | 0.71 | ralentit | 0.71 | faible |
| [V098](videos/V098.md) | 00:03.90 | 00:04.66 | 0.77 | éloignement (zoom arrière ou dolly-out) | -0.67 | 1.11 | -16.7 | 0.44 | ralentit | 0.61 | faible |
| [V098](videos/V098.md) | 00:07.53 | 00:08.80 | 1.27 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 4.65 | -8.65 | 35.51 | -0.92 | constante | 0.47 | faible |
| [V098](videos/V098.md) | 00:08.80 | 00:09.26 | 0.47 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 1.63 | -9.53 | 25.05 | -1.87 | constante | 0.55 | faible |
| [V098](videos/V098.md) | 00:09.33 | 00:10.23 | 0.9 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.13 | -8.03 | 15.04 | -6.47 | constante | 0.55 | faible |
| [V098](videos/V098.md) | 00:10.23 | 00:11.16 | 0.93 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 1.59 | -5.03 | 11.7 | -0.42 | constante | 0.61 | faible |
| [V098](videos/V098.md) | 00:21.12 | 00:21.82 | 0.7 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -16.91 | 1.45 | 7.92 | 1.16 | constante | 0.84 | faible |
| [V098](videos/V098.md) | 00:22.72 | 00:23.49 | 0.77 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -30.47 | -6.38 | -42.17 | 24.12 | constante | 2.15 | faible |
| [V098](videos/V098.md) | 00:24.55 | 00:25.25 | 0.7 | rapprochement (zoom avant ou dolly-in) | 0.78 | -1.53 | 5.94 | -0.96 | ralentit | 0.44 | faible |
| [V098](videos/V098.md) | 00:25.62 | 00:26.15 | 0.53 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -27.25 | 0.53 | 19.67 | 1.04 | constante | 1.21 | faible |
| [V098](videos/V098.md) | 00:26.88 | 00:27.52 | 0.63 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.52 | -11.08 | -10.84 | -7.02 | constante | 1.3 | faible |
| [V098](videos/V098.md) | 00:27.52 | 00:28.02 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -5.95 | -8.36 | -10.67 | -6.23 | constante | 1.32 | faible |
| [V098](videos/V098.md) | 00:31.02 | 00:31.48 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.41 | 2.04 | 15.17 | 0.95 | constante | 0.55 | faible |
| [V098](videos/V098.md) | 00:32.75 | 00:33.35 | 0.6 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 6.43 | -0.3 | 5.86 | 1.05 | ralentit | 0.46 | faible |
| [V098](videos/V098.md) | 00:39.08 | 00:39.64 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.28 | 2.14 | -42.74 | 2.59 | constante | 0.59 | faible |
| [V098](videos/V098.md) | 00:39.78 | 00:40.51 | 0.73 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.34 | 3.63 | -21.9 | -0.88 | constante | 0.63 | faible |
| [V098](videos/V098.md) | 00:40.58 | 00:41.24 | 0.67 | éloignement (zoom arrière ou dolly-out) | 0.2 | 0.67 | -18.18 | 2.51 | constante | 0.62 | faible |
| [V098](videos/V098.md) | 00:54.30 | 00:54.87 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 36.69 | 10.4 | -60.91 | -11.38 | ralentit | 2.04 | faible |
| [V098](videos/V098.md) | 00:57.17 | 01:01.70 | 4.53 | rapprochement (zoom avant ou dolly-in) | -1.01 | -0.7 | 8.94 | 0.13 | constante | 0.35 | vérifiée (partiel) |
| [V099](videos/V099.md) | 00:03.13 | 00:03.60 | 0.47 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -0.39 | 1.36 | -16.9 | 5.13 | accélère | 0.69 | faible |
| [V099](videos/V099.md) | 00:06.60 | 00:07.30 | 0.71 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 7.09 | 3.69 | 13.08 | -4.35 | constante | 0.5 | faible |
| [V099](videos/V099.md) | 00:09.12 | 00:09.66 | 0.54 | éloignement (zoom arrière ou dolly-out) | 1.22 | 0.27 | -3.68 | 0.84 | constante | 0.49 | faible |
| [V099](videos/V099.md) | 00:17.54 | 00:18.04 | 0.5 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 0.39 | 0.66 | 5.15 | -6.1 | constante | 0.51 | faible |
| [V099](videos/V099.md) | 00:18.68 | 00:19.29 | 0.61 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.45 | 3.87 | -4.31 | 0.59 | constante | 0.78 | faible |
| [V099](videos/V099.md) | 00:20.36 | 00:21.74 | 1.38 | rapprochement (zoom avant ou dolly-in) | -1.78 | 0.07 | 3.73 | -0.14 | constante | 0.39 | faible |
| [V100](videos/V100.md) | 00:05.73 | 00:06.23 | 0.5 | cadre vers le haut (tilt ou pedestal) | -0.37 | -19.05 | 0.04 | -2.72 | constante | 0.36 | faible |
| [V100](videos/V100.md) | 00:07.70 | 00:08.24 | 0.53 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.5 | -8.15 | -6.55 | 2.19 | ralentit | 0.35 | faible |
| [V100](videos/V100.md) | 00:08.24 | 00:09.57 | 1.33 | éloignement (zoom arrière ou dolly-out) | 0.31 | -0.63 | -13.52 | -0.06 | constante | 0.46 | faible |
| [V100](videos/V100.md) | 00:09.64 | 00:10.94 | 1.3 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.05 | -0.1 | -10.04 | 0.34 | constante | 0.44 | faible |
| [V100](videos/V100.md) | 00:11.07 | 00:11.50 | 0.43 | éloignement (zoom arrière ou dolly-out) | 2.38 | 0.07 | -4.21 | 0.29 | constante | 0.26 | faible |
| [V100](videos/V100.md) | 00:15.70 | 00:16.44 | 0.73 | éloignement (zoom arrière ou dolly-out) | 0.32 | 1.04 | -3.86 | 1.83 | constante | 0.24 | faible |
| [V100](videos/V100.md) | 00:17.47 | 00:17.90 | 0.43 | éloignement (zoom arrière ou dolly-out) | -0.3 | -0.89 | -3.28 | -2.95 | constante | 0.28 | faible |
| [V100](videos/V100.md) | 00:21.20 | 00:21.87 | 0.67 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 12.85 | -0.34 | -13.54 | 0.17 | accélère | 1.05 | faible |
| [V100](videos/V100.md) | 00:26.91 | 00:27.71 | 0.8 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.22 | 3.72 | 4.64 | 1.08 | constante | 0.45 | faible |
| [V100](videos/V100.md) | 00:28.11 | 00:29.31 | 1.2 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -0.29 | 4 | 5.2 | 5.37 | constante | 0.35 | faible |
| [V100](videos/V100.md) | 00:33.47 | 00:33.97 | 0.5 | cadre vers le haut (tilt ou pedestal) + rotation horaire du cadre (roll) | -0.18 | -4.61 | 0.56 | 6.38 | constante | 0.46 | faible |
| [V100](videos/V100.md) | 00:34.21 | 00:34.64 | 0.43 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 1.12 | 0.86 | 5.55 | 5.26 | accélère | 0.4 | faible |
| [V100](videos/V100.md) | 00:35.37 | 00:36.01 | 0.63 | rotation horaire du cadre (roll) | -1.77 | -0.81 | 0.7 | 4.89 | accélère | 0.46 | faible |
| [V100](videos/V100.md) | 00:36.67 | 00:37.48 | 0.8 | cadre vers la droite (pan ou travelling) | 5.53 | 0 | 1.25 | 0.56 | constante | 0.37 | faible |
| [V100](videos/V100.md) | 00:41.88 | 00:42.98 | 1.1 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -0.21 | 18.75 | -11.92 | 6.41 | accélère | 0.61 | faible |
| [V100](videos/V100.md) | 00:44.54 | 00:44.98 | 0.43 | éloignement (zoom arrière ou dolly-out) | -0.46 | 0.16 | -3.64 | 0.02 | — | 0.19 | faible |
| [V100](videos/V100.md) | 00:48.28 | 00:53.35 | 5.07 | rapprochement (zoom avant ou dolly-in) | -1.91 | -0.11 | 7.61 | 1.59 | constante | 0.3 | faible |
| [V100](videos/V100.md) | 00:57.38 | 00:58.01 | 0.63 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.68 | 0.1 | -5.15 | 0.9 | constante | 0.36 | faible |
| [V101](videos/V101.md) | 00:03.15 | 00:03.58 | 0.43 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 3.68 | 0.03 | -9.94 | -1.14 | constante | 0.3 | faible |
| [V101](videos/V101.md) | 00:08.13 | 00:09.99 | 1.86 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -7.19 | 0.4 | 22.58 | 0.98 | ralentit | 0.52 | faible |
| [V101](videos/V101.md) | 00:16.43 | 00:17.49 | 1.06 | éloignement (zoom arrière ou dolly-out) | -1.62 | -0.62 | -4.57 | 1 | constante | 0.42 | faible |
| [V101](videos/V101.md) | 00:19.12 | 00:19.55 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 19.62 | -0.42 | 5.57 | 0.08 | constante | 0.84 | faible |
| [V101](videos/V101.md) | 00:19.92 | 00:20.41 | 0.5 | cadre vers la droite (pan ou travelling) | 32.33 | -0.66 | -0.8 | -0.41 | constante | 0.62 | faible |
| [V102](videos/V102.md) | 00:03.58 | 00:04.05 | 0.46 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 9.64 | -17.21 | -28.05 | -23.3 | constante | 3.32 | faible |
| [V102](videos/V102.md) | 00:18.21 | 00:18.64 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1 | 4.22 | -16.89 | 1.24 | constante | 0.49 | faible |
| [V103](videos/V103.md) | 00:01.76 | 00:02.23 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -81.88 | -11.7 | -6 | -0.97 | ralentit | 0.75 | faible |
| [V103](videos/V103.md) | 00:25.24 | 00:25.87 | 0.63 | rapprochement (zoom avant ou dolly-in) | -1.33 | 0.15 | 14.45 | -0.52 | constante | 0.32 | faible |
| [V103](videos/V103.md) | 00:28.30 | 00:28.93 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -51.33 | -70.41 | 97.57 | -25.05 | accélère | 3.25 | faible |
| [V103](videos/V103.md) | 00:33.39 | 00:33.89 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -25.81 | -39.88 | 12.77 | -0.67 | ralentit | 1.7 | faible |
| [V103](videos/V103.md) | 00:44.43 | 00:44.90 | 0.47 | éloignement (zoom arrière ou dolly-out) | 0.68 | -0.15 | -6.29 | -0.61 | constante | 0.38 | faible |
| [V103](videos/V103.md) | 00:46.49 | 00:46.96 | 0.47 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.51 | 0.42 | -3.71 | -4.97 | constante | 0.42 | faible |
| [V104](videos/V104.md) | 00:09.21 | 00:09.78 | 0.57 | cadre vers la droite (pan ou travelling) | 6.62 | -0.65 | -1.48 | -0.97 | ralentit | 0.68 | faible |
| [V104](videos/V104.md) | 00:10.44 | 00:10.98 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) | -4.24 | 12.81 | 1.74 | -1.57 | constante | 0.53 | faible |
| [V104](videos/V104.md) | 00:14.05 | 00:14.45 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 21.62 | 14.58 | -21.8 | -15.95 | accélère | 8.29 | faible |
| [V104](videos/V104.md) | 00:41.64 | 00:42.28 | 0.63 | rapprochement (zoom avant ou dolly-in) | -0.03 | -0.1 | 13.25 | -2.02 | constante | 0.8 | faible |
| [V104](videos/V104.md) | 00:43.31 | 00:44.14 | 0.83 | rapprochement (zoom avant ou dolly-in) | 0.61 | 0.67 | 4.43 | 0.73 | accélère | 0.5 | faible |
| [V104](videos/V104.md) | 00:46.25 | 00:47.45 | 1.2 | éloignement (zoom arrière ou dolly-out) | -1.64 | 0.15 | -7.42 | 0.96 | constante | 0.51 | faible |
| [V104](videos/V104.md) | 00:47.45 | 00:47.88 | 0.43 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.88 | -4.52 | -6.78 | -0.51 | constante | 0.53 | faible |
| [V104](videos/V104.md) | 00:47.88 | 00:48.61 | 0.73 | éloignement (zoom arrière ou dolly-out) | -2 | -0.99 | -5.04 | -1.25 | constante | 0.5 | faible |
| [V104](videos/V104.md) | 00:49.08 | 00:49.95 | 0.87 | rapprochement (zoom avant ou dolly-in) | 1.16 | -1.86 | 12.25 | -0.27 | constante | 0.55 | faible |
| [V104](videos/V104.md) | 00:50.22 | 00:51.02 | 0.8 | rapprochement (zoom avant ou dolly-in) | 1.43 | -1.81 | 10.42 | 0.27 | ralentit | 0.48 | faible |
| [V104](videos/V104.md) | 00:56.36 | 00:56.82 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -50.05 | 28.98 | -16.82 | -10.14 | accélère | 5.68 | faible |
| [V104](videos/V104.md) | 01:48.14 | 01:48.61 | 0.47 | cadre vers le bas (tilt ou pedestal) | 0 | 6.78 | 0.34 | -0.91 | constante | 0.54 | faible |
| [V104](videos/V104.md) | 01:49.68 | 01:50.14 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -11.12 | -10.85 | 20.3 | -18.09 | constante | 2.76 | faible |
| [V104](videos/V104.md) | 02:06.36 | 02:06.79 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 23.05 | -11.54 | -16.34 | -22.81 | ralentit | 2.88 | faible |
| [V104](videos/V104.md) | 02:10.20 | 02:10.76 | 0.57 | éloignement (zoom arrière ou dolly-out) | 0.12 | -1.13 | -4.3 | 1.8 | constante | 0.43 | faible |
| [V104](videos/V104.md) | 02:18.87 | 02:19.30 | 0.43 | rapprochement (zoom avant ou dolly-in) | -0.18 | 0.11 | 3.32 | -0.39 | — | 0.14 | faible |
| [V105](videos/V105.md) | 00:02.36 | 00:02.79 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -22.85 | 4.62 | 25.32 | 0.07 | constante | 0.71 | faible |
| [V105](videos/V105.md) | 00:05.55 | 00:06.09 | 0.53 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 11.74 | -1.75 | -20.14 | -5.3 | accélère | 1.42 | faible |
| [V105](videos/V105.md) | 00:22.09 | 00:22.52 | 0.43 | rapprochement (zoom avant ou dolly-in) | -2.28 | -0.11 | 3.33 | -1.37 | constante | 0.35 | faible |
| [V105](videos/V105.md) | 00:23.52 | 00:24.08 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 64.31 | -17.82 | 48.38 | -23.1 | accélère | 3.81 | faible |
| [V105](videos/V105.md) | 00:26.94 | 00:27.47 | 0.53 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 12.55 | 1.73 | 9.34 | -0.21 | accélère | 0.46 | faible |
| [V105](videos/V105.md) | 00:28.84 | 00:30.34 | 1.5 | cadre vers la droite (pan ou travelling) | 13.61 | 0.06 | 0.73 | -1.24 | constante | 0.4 | faible |
| [V105](videos/V105.md) | 00:30.70 | 00:31.33 | 0.63 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 13.96 | -0.01 | -3.48 | -2.62 | constante | 0.43 | faible |
| [V105](videos/V105.md) | 00:31.87 | 00:32.66 | 0.8 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 7.31 | 0.11 | 5.65 | -1.99 | constante | 0.48 | faible |
| [V105](videos/V105.md) | 00:33.00 | 00:33.53 | 0.53 | éloignement (zoom arrière ou dolly-out) | -0.64 | -0.57 | -14.77 | -2.96 | constante | 0.7 | faible |
| [V105](videos/V105.md) | 00:40.05 | 00:40.51 | 0.47 | cadre vers la gauche (pan ou travelling) | -39.31 | -0.04 | -1.58 | 1.81 | constante | 0.3 | faible |
| [V105](videos/V105.md) | 00:40.58 | 00:41.48 | 0.9 | cadre vers la gauche (pan ou travelling) | -31.84 | -0.12 | -0.45 | 1.9 | constante | 0.33 | faible |
| [V105](videos/V105.md) | 00:41.48 | 00:42.34 | 0.86 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -18.77 | 0.2 | -3.71 | 2.34 | constante | 0.36 | faible |
| [V105](videos/V105.md) | 00:42.48 | 00:42.94 | 0.47 | cadre vers la gauche (pan ou travelling) + rotation horaire du cadre (roll) | -11.23 | -1.06 | -0.17 | 4.49 | constante | 0.46 | faible |
| [V105](videos/V105.md) | 00:43.17 | 00:44.87 | 1.7 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -3.69 | -0.23 | -3.99 | 2.95 | constante | 0.41 | faible |
| [V106](videos/V106.md) | 00:06.39 | 00:06.83 | 0.43 | éloignement (zoom arrière ou dolly-out) | -0.65 | 2.14 | -3.32 | -2.79 | constante | 0.54 | faible |
| [V106](videos/V106.md) | 00:18.75 | 00:19.58 | 0.83 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -9.8 | 0.9 | -34.3 | -11.47 | constante | 1.49 | faible |
| [V106](videos/V106.md) | 00:19.58 | 00:20.18 | 0.6 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.99 | -0.85 | -6.27 | -6.45 | accélère | 0.72 | faible |
| [V106](videos/V106.md) | 00:31.87 | 00:32.34 | 0.47 | rapprochement (zoom avant ou dolly-in) | -0.98 | -0.7 | 6.3 | 0.22 | — | 0.46 | faible |
| [V106](videos/V106.md) | 00:41.33 | 00:41.93 | 0.6 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.53 | -1.07 | 32.6 | 2.48 | constante | 1.19 | faible |
| [V106](videos/V106.md) | 00:42.26 | 00:43.10 | 0.83 | cadre vers la droite (pan ou travelling) | 7.31 | -0.41 | 0.66 | -0.67 | constante | 0.49 | faible |
| [V106](videos/V106.md) | 00:46.66 | 00:47.36 | 0.7 | rapprochement (zoom avant ou dolly-in) | 0.33 | -1.29 | 13.38 | -0.91 | constante | 0.4 | faible |
| [V106](videos/V106.md) | 00:51.65 | 00:52.15 | 0.5 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.3 | -7.61 | -5.74 | 1.19 | constante | 0.36 | faible |
| [V106](videos/V106.md) | 00:55.02 | 00:55.48 | 0.47 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.51 | -6.19 | -16.11 | -2.72 | ralentit | 0.56 | faible |
| [V106](videos/V106.md) | 00:59.05 | 00:59.65 | 0.6 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.06 | 14.92 | -28.09 | 10.53 | constante | 0.98 | faible |
| [V106](videos/V106.md) | 01:01.88 | 01:02.31 | 0.43 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -7.07 | 0.69 | -8.55 | 1.41 | constante | 0.57 | faible |
| [V106](videos/V106.md) | 01:08.27 | 01:08.94 | 0.67 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -77.75 | 6.52 | -53.38 | 6.17 | constante | 1.98 | faible |
| [V106](videos/V106.md) | 01:10.80 | 01:11.74 | 0.93 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 10.14 | -0.73 | -29.57 | -2.9 | ralentit | 0.65 | faible |
| [V106](videos/V106.md) | 01:11.80 | 01:12.24 | 0.43 | éloignement (zoom arrière ou dolly-out) | 0.96 | -0.15 | -9.29 | 0.42 | — | 0.45 | faible |
| [V106](videos/V106.md) | 01:16.83 | 01:17.30 | 0.47 | rapprochement (zoom avant ou dolly-in) | -0.89 | -0.09 | 4.54 | -0.24 | constante | 0.27 | faible |
| [V106](videos/V106.md) | 01:18.36 | 01:19.26 | 0.9 | rapprochement (zoom avant ou dolly-in) | -0.56 | 0.4 | 5.32 | -1.21 | constante | 0.4 | faible |
| [V106](videos/V106.md) | 01:19.26 | 01:19.73 | 0.47 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.18 | 4.91 | 8.17 | -2.68 | constante | 0.65 | faible |
| [V106](videos/V106.md) | 01:19.76 | 01:20.20 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 5.6 | 1.21 | 6.78 | -0.77 | constante | 0.52 | faible |
| [V106](videos/V106.md) | 01:21.69 | 01:22.39 | 0.7 | éloignement (zoom arrière ou dolly-out) | -2.04 | 0.24 | -3.82 | -2.1 | ralentit | 0.44 | faible |
| [V106](videos/V106.md) | 01:22.56 | 01:22.99 | 0.43 | éloignement (zoom arrière ou dolly-out) | -0.62 | -0.02 | -4.83 | -1.66 | — | 0.35 | faible |
| [V106](videos/V106.md) | 01:26.66 | 01:27.19 | 0.53 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -6.85 | -0.27 | -7.71 | -1.48 | constante | 0.6 | faible |
| [V106](videos/V106.md) | 01:32.42 | 01:32.85 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.91 | 9.48 | -17.91 | 1.66 | accélère | 0.78 | faible |
| [V106](videos/V106.md) | 01:37.25 | 01:38.18 | 0.93 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -15.78 | 13.18 | -11.61 | -8.38 | constante | 1.16 | faible |
| [V106](videos/V106.md) | 01:39.35 | 01:39.88 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 15.47 | -15.58 | -19.05 | 6.56 | constante | 1.27 | faible |
| [V106](videos/V106.md) | 01:44.04 | 01:44.51 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 6.71 | -0.85 | 10.91 | 2.28 | constante | 0.89 | faible |
| [V106](videos/V106.md) | 01:48.80 | 01:49.30 | 0.5 | cadre vers la droite (pan ou travelling) | 15.7 | 0.15 | 0.15 | -0.92 | constante | 0.31 | faible |
| [V106](videos/V106.md) | 01:49.54 | 01:50.87 | 1.33 | cadre vers la droite (pan ou travelling) | 15.52 | -0.38 | -0.33 | -0.5 | constante | 0.26 | faible |
| [V106](videos/V106.md) | 01:50.87 | 01:51.53 | 0.67 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 16.6 | -1.13 | -4.54 | -1.32 | constante | 0.44 | faible |
| [V106](videos/V106.md) | 01:51.53 | 01:52.23 | 0.7 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 16.23 | 1.12 | -6.53 | 8.32 | constante | 0.6 | faible |
| [V106](videos/V106.md) | 01:53.47 | 01:54.03 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 16.47 | -0.01 | -7.76 | -0.83 | constante | 0.43 | faible |
| [V106](videos/V106.md) | 01:54.13 | 01:54.90 | 0.77 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 18.17 | -0.11 | -7.02 | 0.27 | constante | 0.48 | faible |
| [V106](videos/V106.md) | 01:57.73 | 01:58.26 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -5.52 | -7.57 | -11.69 | -0.6 | constante | 0.52 | faible |
| [V106](videos/V106.md) | 02:01.56 | 02:04.56 | 3 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 6.42 | -0.96 | 16.49 | -1.6 | constante | 0.67 | faible |
| [V106](videos/V106.md) | 02:10.48 | 02:11.25 | 0.77 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.49 | 0.19 | -15.15 | -0.22 | constante | 0.52 | faible |
| [V106](videos/V106.md) | 02:11.25 | 02:11.98 | 0.73 | éloignement (zoom arrière ou dolly-out) | -1.02 | -0.13 | -3.87 | -1.5 | ralentit | 0.26 | faible |
| [V107](videos/V107.md) | 00:05.13 | 00:05.59 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) | -7.59 | 7.66 | 0.3 | 1.49 | constante | 0.05 | faible |
| [V107](videos/V107.md) | 00:14.01 | 00:14.54 | 0.53 | cadre vers la droite (pan ou travelling) | 30.92 | -0.68 | 0.05 | -0.3 | constante | 0.41 | faible |
| [V107](videos/V107.md) | 00:16.84 | 00:17.41 | 0.57 | cadre vers la droite (pan ou travelling) | 27.73 | -0.55 | -1.24 | 0.57 | constante | 0.42 | faible |
| [V107](videos/V107.md) | 00:17.77 | 00:19.17 | 1.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 27.83 | 6.05 | -12.26 | -0.34 | constante | 0.43 | faible |
| [V107](videos/V107.md) | 00:40.47 | 00:41.50 | 1.03 | cadre vers la gauche (pan ou travelling) | -7.01 | -0.13 | 0.31 | 0.27 | constante | 0.23 | faible |
| [V107](videos/V107.md) | 00:42.40 | 00:43.13 | 0.73 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -8.91 | -4.03 | -9.03 | 0.07 | constante | 0.49 | faible |
| [V107](videos/V107.md) | 00:43.13 | 00:43.73 | 0.6 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -7.75 | -1.89 | -6.01 | 1.13 | constante | 0.36 | faible |
| [V107](videos/V107.md) | 00:49.76 | 00:50.36 | 0.6 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 5.76 | -1.97 | 11.6 | 2.05 | constante | 0.97 | faible |
| [V107](videos/V107.md) | 01:02.60 | 01:03.37 | 0.77 | éloignement (zoom arrière ou dolly-out) | 1.72 | -0.25 | -4.72 | 0.12 | accélère | 0.32 | faible |
| [V107](videos/V107.md) | 01:03.50 | 01:03.97 | 0.47 | éloignement (zoom arrière ou dolly-out) | 2.4 | -0.51 | -4.34 | -1.63 | constante | 0.38 | faible |
| [V108](videos/V108.md) | 00:10.37 | 00:10.93 | 0.56 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 26.51 | -14.39 | -9.99 | 7.31 | accélère | 0.75 | faible |
| [V108](videos/V108.md) | 00:11.43 | 00:12.23 | 0.8 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) | -5.28 | 36.42 | -0.04 | 0.36 | constante | 0.31 | faible |
| [V109](videos/V109.md) | 00:03.22 | 00:03.66 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -24.47 | -8.62 | 10.64 | 0.67 | constante | 0.59 | faible |
| [V109](videos/V109.md) | 00:04.39 | 00:04.99 | 0.6 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 70.17 | -19.76 | -184.67 | -23.21 | constante | 5.62 | faible |
| [V109](videos/V109.md) | 00:11.10 | 00:11.53 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -13.32 | -20.06 | 20.43 | -14.77 | ralentit | 0.95 | faible |
| [V109](videos/V109.md) | 00:12.73 | 00:13.36 | 0.63 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -4.25 | -5.93 | -9.69 | 0.81 | constante | 0.51 | vérifiée (non confirmé) |
| [V109](videos/V109.md) | 00:13.36 | 00:13.93 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -11.38 | -5.48 | -43.25 | 12.83 | constante | 1.03 | vérifiée (non confirmé) |
| [V109](videos/V109.md) | 00:15.79 | 00:16.32 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -16.17 | -7.86 | -18.98 | -0.35 | constante | 0.41 | faible |
| [V110](videos/V110.md) | 00:03.32 | 00:03.79 | 0.47 | rapprochement (zoom avant ou dolly-in) | 1.07 | 0.33 | 4.56 | 0.12 | constante | 0.23 | faible |
| [V110](videos/V110.md) | 00:04.12 | 00:05.15 | 1.03 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.53 | -1.17 | -22.08 | -0.57 | constante | 0.47 | faible |
| [V110](videos/V110.md) | 00:05.15 | 00:06.34 | 1.2 | éloignement (zoom arrière ou dolly-out) | -1.63 | -0.57 | -6.56 | 0.41 | constante | 0.3 | faible |
| [V110](videos/V110.md) | 00:06.48 | 00:07.28 | 0.8 | éloignement (zoom arrière ou dolly-out) | -1.46 | -0.48 | -7.45 | 0.25 | constante | 0.24 | faible |
| [V110](videos/V110.md) | 00:10.96 | 00:11.43 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.43 | 0.24 | 11.79 | 1.09 | constante | 0.48 | faible |
| [V110](videos/V110.md) | 00:13.22 | 00:13.69 | 0.47 | éloignement (zoom arrière ou dolly-out) | -0.46 | -0.68 | -4.24 | -2.83 | ralentit | 0.53 | faible |
| [V110](videos/V110.md) | 00:14.28 | 00:14.72 | 0.43 | rapprochement (zoom avant ou dolly-in) | 1.7 | 0.27 | 3.88 | 0.87 | constante | 0.52 | faible |
| [V110](videos/V110.md) | 00:20.46 | 00:20.90 | 0.43 | rapprochement (zoom avant ou dolly-in) | 0.87 | -0.41 | 3.18 | 0.44 | constante | 0.3 | faible |
| [V110](videos/V110.md) | 00:28.40 | 00:28.87 | 0.47 | rapprochement (zoom avant ou dolly-in) | 1.54 | 0.27 | 3.78 | 0.14 | constante | 0.31 | faible |
| [V110](videos/V110.md) | 00:29.37 | 00:29.83 | 0.47 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.68 | 0.79 | 15.03 | 0.9 | constante | 0.54 | faible |
| [V111](videos/V111.md) | 00:06.94 | 00:07.74 | 0.8 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -10.35 | -6.56 | 61.9 | 9.97 | constante | 1.32 | faible |
| [V111](videos/V111.md) | 00:08.24 | 00:08.87 | 0.63 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 11.74 | -0.2 | 58.72 | 35.29 | constante | 1.58 | faible |
| [V111](videos/V111.md) | 00:08.87 | 00:09.31 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 8.97 | -6.9 | 80.4 | 35.22 | constante | 2.1 | faible |
| [V111](videos/V111.md) | 00:09.87 | 00:10.67 | 0.8 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -18.29 | 16.55 | 81.81 | 97.17 | constante | 3.43 | faible |
| [V111](videos/V111.md) | 00:11.98 | 00:12.48 | 0.5 | rapprochement (zoom avant ou dolly-in) | -0.86 | -0.58 | 14.92 | -0.38 | ralentit | 0.4 | faible |
| [V111](videos/V111.md) | 00:15.21 | 00:15.61 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -9.86 | 17.64 | 168.34 | 38.53 | ralentit | 9.05 | faible |
| [V111](videos/V111.md) | 00:16.18 | 00:16.61 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -5.58 | -19.52 | 162.84 | 135.8 | accélère | 5.95 | faible |
| [V111](videos/V111.md) | 00:17.71 | 00:18.55 | 0.83 | rapprochement (zoom avant ou dolly-in) | 1.1 | 0.36 | 6.06 | -0.9 | constante | 0.37 | faible |
| [V111](videos/V111.md) | 00:19.71 | 00:20.85 | 1.13 | rapprochement (zoom avant ou dolly-in) | 1.03 | 1.11 | 10.47 | 2.14 | constante | 0.5 | faible |
| [V111](videos/V111.md) | 00:21.72 | 00:22.48 | 0.77 | rapprochement (zoom avant ou dolly-in) | 0.84 | 0.69 | 40.9 | -0.43 | ralentit | 0.57 | faible |
| [V111](videos/V111.md) | 00:23.22 | 00:23.85 | 0.63 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.72 | -8.45 | -16.05 | -11.14 | ralentit | 1.42 | faible |
| [V111](videos/V111.md) | 00:25.29 | 00:25.69 | 0.4 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -1.2 | 0.08 | 12.18 | -15.47 | accélère | 1.08 | faible |
| [V111](videos/V111.md) | 00:25.69 | 00:26.09 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -4.19 | 0.62 | 11.43 | -21.14 | constante | 1.08 | faible |
| [V111](videos/V111.md) | 00:26.09 | 00:26.82 | 0.73 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -4.93 | 10.88 | 13.17 | -39.73 | accélère | 1.24 | faible |
| [V111](videos/V111.md) | 00:35.89 | 00:36.69 | 0.8 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.59 | 0.34 | -8.77 | -20.14 | constante | 0.94 | faible |
| [V111](videos/V111.md) | 00:36.96 | 00:37.56 | 0.6 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 5.1 | -19.3 | 12.27 | -0.84 | constante | 0.68 | faible |
| [V111](videos/V111.md) | 00:37.56 | 00:37.99 | 0.43 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 1.01 | -20.76 | 11.93 | -1.55 | constante | 1.78 | faible |
| [V111](videos/V111.md) | 00:37.99 | 00:38.53 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 5.46 | -19.73 | 12.47 | 0.79 | constante | 0.67 | faible |
| [V111](videos/V111.md) | 00:41.30 | 00:41.80 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 28.61 | -40.32 | 65.16 | 66.11 | constante | 6.78 | faible |
| [V111](videos/V111.md) | 00:42.00 | 00:42.87 | 0.87 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -9.81 | -12.08 | 25.83 | 44.13 | ralentit | 2.07 | faible |
| [V111](videos/V111.md) | 00:42.87 | 00:43.27 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -9.87 | -1.83 | 55.32 | 18.06 | constante | 1.46 | faible |
| [V111](videos/V111.md) | 00:43.43 | 00:43.83 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -5.16 | 0.04 | 43.27 | 12.81 | constante | 1.63 | faible |
| [V111](videos/V111.md) | 00:46.60 | 00:47.30 | 0.7 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 54.2 | 19.28 | 192.12 | 18.4 | accélère | 6.8 | faible |
| [V111](videos/V111.md) | 00:47.30 | 00:47.70 | 0.4 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 23.55 | 21.31 | 60.7 | -31.96 | ralentit | 5.2 | faible |
| [V111](videos/V111.md) | 00:48.37 | 00:48.80 | 0.43 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -4.05 | -0.02 | 20.77 | -25.62 | constante | 0.61 | faible |
| [V111](videos/V111.md) | 00:48.97 | 00:49.37 | 0.4 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -8.99 | -2.02 | 18.55 | -34.81 | constante | 0.9 | faible |
| [V111](videos/V111.md) | 00:50.64 | 00:51.27 | 0.63 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -1.46 | -4.93 | 19.62 | -24.58 | constante | 1.5 | faible |
| [V111](videos/V111.md) | 00:53.04 | 00:53.47 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.95 | 5.46 | -30.34 | 69.63 | constante | 0.96 | faible |
| [V111](videos/V111.md) | 00:53.81 | 00:54.31 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 3.97 | -4.75 | -10.08 | 28.94 | constante | 0.63 | faible |
| [V111](videos/V111.md) | 00:54.31 | 00:54.87 | 0.57 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 1.82 | -10.81 | -8.55 | 15.69 | constante | 0.77 | faible |
| [V111](videos/V111.md) | 00:55.44 | 00:55.91 | 0.47 | rotation antihoraire du cadre (roll) | -0.96 | 1.46 | 1.36 | -9.58 | constante | 0.35 | faible |
| [V111](videos/V111.md) | 00:56.61 | 00:57.14 | 0.53 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -1.77 | 4.71 | -14.05 | -0.4 | accélère | 0.98 | faible |
| [V112](videos/V112.md) | 00:02.39 | 00:02.96 | 0.57 | éloignement (zoom arrière ou dolly-out) | 1.13 | 0.55 | -8.44 | -0.78 | constante | 0.5 | faible |
| [V112](videos/V112.md) | 00:06.68 | 00:07.81 | 1.13 | rapprochement (zoom avant ou dolly-in) | -0.88 | -0.31 | 4.4 | 0.67 | accélère | 0.32 | faible |
| [V112](videos/V112.md) | 00:08.61 | 00:09.11 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 8.91 | 9.27 | 22.98 | -47.26 | ralentit | 2.52 | faible |
| [V112](videos/V112.md) | 00:14.63 | 00:15.06 | 0.43 | rapprochement (zoom avant ou dolly-in) | 2.08 | -0.13 | 5.67 | 1.18 | ralentit | 0.38 | faible |
| [V112](videos/V112.md) | 00:18.62 | 00:19.15 | 0.53 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -34.56 | 5.83 | 65.93 | -76.98 | constante | 4.8 | faible |
| [V112](videos/V112.md) | 00:19.58 | 00:20.38 | 0.8 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -24.38 | 19 | 28.92 | 17.61 | ralentit | 4.66 | faible |
| [V112](videos/V112.md) | 00:20.48 | 00:21.15 | 0.66 | rapprochement (zoom avant ou dolly-in) | -0.51 | 1.1 | 10.83 | -0.98 | constante | 0.68 | faible |
| [V112](videos/V112.md) | 00:21.21 | 00:22.04 | 0.83 | éloignement (zoom arrière ou dolly-out) | 0.27 | -0.82 | -10.69 | -0.97 | constante | 0.61 | faible |
| [V112](videos/V112.md) | 00:25.67 | 00:26.10 | 0.43 | rapprochement (zoom avant ou dolly-in) | -0.26 | 0.12 | 12.54 | 0.95 | — | 0.12 | faible |
| [V113](videos/V113.md) | 00:04.55 | 00:05.05 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -33.38 | -22.38 | -23.46 | 29.82 | constante | 0.93 | faible |
| [V113](videos/V113.md) | 00:10.16 | 00:10.72 | 0.56 | éloignement (zoom arrière ou dolly-out) | -1.89 | 0.87 | -14.04 | -0.36 | accélère | 0.53 | faible |
| [V113](videos/V113.md) | 00:10.79 | 00:11.29 | 0.5 | éloignement (zoom arrière ou dolly-out) | -1.87 | 0.51 | -11.41 | -1.06 | ralentit | 0.42 | faible |
| [V113](videos/V113.md) | 00:11.65 | 00:12.78 | 1.13 | éloignement (zoom arrière ou dolly-out) | 0.1 | 0.84 | -16.06 | 1.1 | constante | 0.74 | faible |
| [V114](videos/V114.md) | 00:04.21 | 00:05.04 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 21.08 | 16.37 | 54.22 | 85.66 | constante | 1.75 | faible |
| [V114](videos/V114.md) | 00:05.30 | 00:06.20 | 0.89 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 31.98 | -16.54 | 79.98 | 30.56 | constante | 1.86 | faible |
| [V114](videos/V114.md) | 00:08.02 | 00:09.84 | 1.82 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.57 | -0.61 | -31.17 | -16.49 | ralentit | 0.56 | faible |
| [V114](videos/V114.md) | 00:10.67 | 00:11.30 | 0.63 | éloignement (zoom arrière ou dolly-out) | 0.36 | -0.05 | -33.5 | -1.13 | — | 0.34 | faible |
| [V115](videos/V115.md) | 00:04.90 | 00:05.73 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 11.83 | -17.56 | 59.13 | -13.64 | constante | 1.62 | faible |
| [V116](videos/V116.md) | 00:03.67 | 00:04.21 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 8.42 | -7.22 | 48.8 | -1.25 | constante | 1.91 | faible |
| [V116](videos/V116.md) | 00:04.91 | 00:05.57 | 0.67 | rapprochement (zoom avant ou dolly-in) | -1.12 | -0.92 | 16.67 | -0.03 | constante | 0.55 | faible |
| [V116](videos/V116.md) | 00:07.88 | 00:08.61 | 0.73 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 10.05 | -6.84 | 10.02 | 6.77 | constante | 0.63 | faible |
| [V116](videos/V116.md) | 00:12.35 | 00:12.82 | 0.47 | rotation horaire du cadre (roll) | 0.13 | 1.16 | -1.03 | 34.87 | constante | 0.6 | faible |
| [V116](videos/V116.md) | 00:15.22 | 00:15.62 | 0.4 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -13.34 | 0.7 | -7.35 | -4.71 | constante | 0.7 | faible |
| [V116](videos/V116.md) | 00:16.25 | 00:16.65 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -52.36 | 14.84 | 102.88 | -67.94 | constante | 5.35 | faible |
| [V116](videos/V116.md) | 00:19.26 | 00:19.82 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 13.01 | 27.67 | -50.47 | 22.69 | constante | 2.64 | faible |
| [V116](videos/V116.md) | 00:20.26 | 00:20.83 | 0.57 | cadre vers le bas (tilt ou pedestal) | 0.87 | 9.06 | 0.62 | 1.57 | constante | 0.56 | faible |
| [V116](videos/V116.md) | 00:23.33 | 00:23.76 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -4.47 | 3.41 | 13.88 | -22.25 | constante | 1.26 | faible |
| [V116](videos/V116.md) | 00:24.80 | 00:25.30 | 0.5 | cadre vers la gauche (pan ou travelling) | -3.5 | 0.24 | -0.29 | 1.02 | constante | 0.58 | faible |
| [V116](videos/V116.md) | 00:25.30 | 00:25.87 | 0.57 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -13.31 | -1.27 | -10.91 | 0.52 | accélère | 0.84 | faible |
| [V116](videos/V116.md) | 00:27.43 | 00:27.83 | 0.4 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -24.03 | -17.57 | -29.69 | 9.04 | accélère | 1.22 | faible |
| [V116](videos/V116.md) | 00:28.17 | 00:28.60 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -46.89 | -35.54 | -85.22 | 10.78 | ralentit | 4.85 | faible |
| [V116](videos/V116.md) | 00:34.34 | 00:34.94 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -6.05 | 12.43 | -37.73 | -7.11 | constante | 1.36 | faible |
| [V116](videos/V116.md) | 00:36.78 | 00:37.38 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -9.04 | -9.36 | 9.5 | -1.45 | constante | 1.92 | faible |
| [V116](videos/V116.md) | 00:37.68 | 00:38.28 | 0.6 | éloignement (zoom arrière ou dolly-out) | 1.05 | -0.84 | -33.74 | 1.34 | ralentit | 0.71 | faible |
| [V116](videos/V116.md) | 00:38.75 | 00:39.52 | 0.77 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 1.55 | -0.17 | -7.12 | -18.94 | constante | 0.58 | vérifiée (non confirmé) |
| [V116](videos/V116.md) | 00:40.28 | 00:40.68 | 0.4 | rapprochement (zoom avant ou dolly-in) | -0.72 | -0.22 | 3.08 | 1.35 | constante | 0.35 | faible |
| [V117](videos/V117.md) | 00:02.83 | 00:03.33 | 0.5 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -9.49 | -21.52 | 143.25 | 16.39 | accélère | 1.17 | faible |
| [V117](videos/V117.md) | 00:08.98 | 00:09.45 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 25.19 | 26.33 | -44.47 | -24.56 | constante | 3.31 | faible |
| [V117](videos/V117.md) | 00:24.39 | 00:25.09 | 0.7 | rapprochement (zoom avant ou dolly-in) | -0.49 | -1.54 | 91.45 | -0.15 | constante | 0.51 | faible |
| [V117](videos/V117.md) | 00:35.34 | 00:35.84 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 28.81 | -38.54 | 37.46 | 0.23 | accélère | 1.08 | faible |
| [V117](videos/V117.md) | 00:36.20 | 00:36.90 | 0.7 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 54.14 | -12.52 | -5.61 | -12.89 | ralentit | 0.49 | faible |
| [V117](videos/V117.md) | 00:42.59 | 00:43.12 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 38.67 | 9.65 | 119.22 | -11.18 | accélère | 2.08 | faible |
| [V117](videos/V117.md) | 00:48.48 | 00:48.98 | 0.5 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 9.07 | 41.64 | -12.49 | 13.82 | ralentit | 0.87 | faible |
| [V117](videos/V117.md) | 00:49.78 | 00:50.28 | 0.5 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 29.17 | -1.52 | -18.89 | -7.12 | ralentit | 1.14 | faible |
| [V117](videos/V117.md) | 00:52.21 | 00:52.97 | 0.77 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -33.63 | -14.3 | 47.14 | 15.1 | constante | 1.53 | faible |
| [V118](videos/V118.md) | 00:01.96 | 00:02.43 | 0.47 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.89 | 8.06 | 25.73 | -0.19 | accélère | 0.6 | faible |
| [V118](videos/V118.md) | 00:04.29 | 00:04.76 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 70.07 | -53.47 | -62.63 | 41.64 | constante | 8.82 | faible |
| [V118](videos/V118.md) | 00:05.13 | 00:05.56 | 0.43 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 42.88 | -29.13 | 35.76 | 10.79 | constante | 2.77 | faible |
| [V118](videos/V118.md) | 00:05.92 | 00:06.49 | 0.57 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 9.49 | -4.48 | 27.63 | 1.11 | constante | 1.37 | faible |
| [V118](videos/V118.md) | 00:06.49 | 00:06.92 | 0.43 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 6.53 | -0.61 | 11.6 | -1.52 | constante | 0.69 | faible |
| [V118](videos/V118.md) | 00:08.35 | 00:08.92 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.64 | 0.1 | -12.29 | -1.08 | constante | 0.44 | faible |
| [V118](videos/V118.md) | 00:10.38 | 00:11.42 | 1.03 | éloignement (zoom arrière ou dolly-out) | 2.41 | -0.16 | -9.53 | -1.51 | constante | 0.37 | faible |
| [V118](videos/V118.md) | 00:11.78 | 00:13.75 | 1.96 | cadre vers le haut (tilt ou pedestal) | 0.61 | -6.63 | 1.05 | -0.72 | constante | 0.28 | vérifiée (confirmé) |
| [V118](videos/V118.md) | 00:13.85 | 00:14.51 | 0.67 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.76 | -5.63 | 3.51 | -0.45 | constante | 0.46 | faible |
| [V118](videos/V118.md) | 00:15.88 | 00:16.57 | 0.7 | rapprochement (zoom avant ou dolly-in) | -0.68 | 0.36 | 18.97 | -0.99 | constante | 0.83 | faible |
| [V121](videos/V121.md) | 00:01.50 | 00:02.07 | 0.57 | rapprochement (zoom avant ou dolly-in) | 0.25 | 1.3 | 34.64 | -1.49 | constante | 0.38 | moyenne |
| [V121](videos/V121.md) | 00:06.13 | 00:07.10 | 0.97 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.37 | 25.69 | -20.33 | 1.3 | ralentit | 1.03 | faible |
| [V121](videos/V121.md) | 00:10.20 | 00:10.87 | 0.67 | éloignement (zoom arrière ou dolly-out) | -0.36 | 0.04 | -85.96 | 0.71 | — | 0.55 | faible |
| [V122](videos/V122.md) | 00:03.55 | 00:04.45 | 0.9 | rapprochement (zoom avant ou dolly-in) | 0.56 | -0.72 | 7.26 | 0.55 | constante | 0.23 | faible |
| [V122](videos/V122.md) | 00:05.34 | 00:06.44 | 1.1 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -1.3 | 1.35 | -9.18 | -5.09 | constante | 0.36 | faible |
| [V122](videos/V122.md) | 00:07.50 | 00:08.86 | 1.36 | rapprochement (zoom avant ou dolly-in) | -0.84 | -0.2 | 5.73 | -1.15 | constante | 0.26 | faible |
| [V122](videos/V122.md) | 00:09.69 | 00:10.75 | 1.06 | éloignement (zoom arrière ou dolly-out) | 0.94 | 0.01 | -5.54 | -0.59 | constante | 0.24 | faible |
| [V122](videos/V122.md) | 00:13.51 | 00:14.41 | 0.9 | rapprochement (zoom avant ou dolly-in) | 0.57 | -0.72 | 7.29 | 0.56 | constante | 0.23 | faible |
| [V123](videos/V123.md) | 00:01.96 | 00:02.53 | 0.56 | rapprochement (zoom avant ou dolly-in) | -0.91 | 0.52 | 3.39 | 0.83 | constante | 0.29 | faible |
| [V123](videos/V123.md) | 00:03.02 | 00:03.56 | 0.53 | rapprochement (zoom avant ou dolly-in) | -0.73 | 0.12 | 3.49 | -0.3 | constante | 0.32 | faible |
| [V123](videos/V123.md) | 00:13.52 | 00:14.06 | 0.53 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 26.74 | 19.89 | -54.92 | 27.6 | constante | 2.8 | faible |
| [V123](videos/V123.md) | 00:26.85 | 00:27.41 | 0.56 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 48.66 | 13.54 | -92.15 | 81.45 | constante | 3.95 | faible |
| [V123](videos/V123.md) | 00:28.35 | 00:28.84 | 0.5 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 0 | -6.52 | 22.34 | -9.13 | constante | 1.84 | faible |
| [V123](videos/V123.md) | 00:29.31 | 00:30.07 | 0.76 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.92 | 11.54 | 14.1 | 0.85 | constante | 1.46 | faible |
| [V123](videos/V123.md) | 00:30.07 | 00:30.57 | 0.5 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 0.18 | 8.19 | 7.84 | -6.36 | constante | 0.87 | faible |
| [V123](videos/V123.md) | 00:31.40 | 00:31.90 | 0.5 | éloignement (zoom arrière ou dolly-out) | -0.51 | -0.22 | -11.49 | -2.1 | constante | 0.99 | faible |
| [V124](videos/V124.md) | 00:02.52 | 00:03.07 | 0.55 | éloignement (zoom arrière ou dolly-out) | 1.65 | 0.52 | -13.67 | -1.81 | constante | 0.39 | faible |
| [V124](videos/V124.md) | 00:10.91 | 00:11.42 | 0.52 | éloignement (zoom arrière ou dolly-out) | 0.22 | 0.27 | -10.18 | -0.81 | constante | 0.65 | faible |
| [V124](videos/V124.md) | 00:17.78 | 00:18.29 | 0.52 | éloignement (zoom arrière ou dolly-out) | 0.75 | 0.19 | -3.33 | 0.35 | constante | 0.3 | faible |
| [V124](videos/V124.md) | 00:26.44 | 00:26.96 | 0.52 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 42.32 | 29.12 | -28.81 | 26.1 | constante | 4.49 | faible |
| [V124](videos/V124.md) | 00:30.75 | 00:31.17 | 0.41 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 5.55 | -15.33 | -67.71 | 28.78 | constante | 3.12 | faible |
| [V124](videos/V124.md) | 00:34.83 | 00:35.24 | 0.41 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 3.99 | 1.56 | -19.5 | 5.46 | constante | 0.56 | faible |
| [V124](videos/V124.md) | 00:35.34 | 00:35.83 | 0.48 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 4.05 | 0.15 | -10.08 | 4.6 | constante | 0.72 | faible |
| [V124](videos/V124.md) | 00:41.18 | 00:42.25 | 1.07 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -9.31 | 1.24 | -24.38 | -10.62 | constante | 1.22 | faible |
| [V124](videos/V124.md) | 00:42.35 | 00:43.08 | 0.72 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -8.69 | 1.41 | -11.53 | -7.01 | constante | 1.37 | faible |
| [V124](videos/V124.md) | 00:44.97 | 00:45.91 | 0.93 | cadre vers la droite (pan ou travelling) | 6.99 | 0.53 | 0.04 | 1.04 | constante | 0.28 | faible |
| [V124](videos/V124.md) | 00:47.49 | 00:48.36 | 0.86 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 4.05 | -0.05 | 11.88 | -1.29 | constante | 0.55 | faible |
| [V124](videos/V124.md) | 00:48.94 | 00:49.43 | 0.48 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.13 | 0.17 | 37.17 | 1.99 | constante | 0.62 | faible |
| [V124](videos/V124.md) | 00:50.19 | 00:51.01 | 0.83 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 20.75 | 0.07 | 4.97 | 1.72 | constante | 0.64 | faible |
| [V124](videos/V124.md) | 00:51.01 | 00:51.50 | 0.48 | cadre vers la droite (pan ou travelling) | 20.2 | -0.09 | 1.03 | 1.67 | constante | 0.59 | faible |
| [V124](videos/V124.md) | 00:51.77 | 00:52.33 | 0.55 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 19.73 | -0.15 | 6.14 | 2.5 | constante | 0.55 | faible |
| [V124](videos/V124.md) | 00:53.53 | 00:54.88 | 1.35 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -5.27 | -0.11 | -16.75 | -6.86 | constante | 0.71 | faible |
| [V124](videos/V124.md) | 00:56.71 | 00:57.19 | 0.48 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.48 | 0.53 | 9.86 | 1.03 | constante | 0.72 | faible |
| [V124](videos/V124.md) | 01:08.24 | 01:08.86 | 0.62 | éloignement (zoom arrière ou dolly-out) | -1.41 | 0.49 | -6.81 | 0.58 | constante | 0.62 | faible |
| [V124](videos/V124.md) | 01:14.93 | 01:15.42 | 0.48 | éloignement (zoom arrière ou dolly-out) | -1.83 | 0.51 | -4.9 | -0.69 | constante | 0.27 | faible |
| [V124](videos/V124.md) | 01:20.87 | 01:21.42 | 0.55 | rapprochement (zoom avant ou dolly-in) | 0.32 | 0.37 | 3.34 | -1.31 | — | 0.29 | faible |
| [V124](videos/V124.md) | 01:23.22 | 01:24.53 | 1.31 | rapprochement (zoom avant ou dolly-in) | -0.54 | 0.12 | 3.26 | 0.66 | — | 0.38 | faible |
| [V125](videos/V125.md) | 00:11.67 | 00:12.25 | 0.58 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | 12 | 8.97 | 40.74 | -9.46 | accélère | 2.37 | faible |
| [V125](videos/V125.md) | 00:12.45 | 00:12.96 | 0.51 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -7.11 | 13.13 | -39.81 | -6.82 | constante | 0.92 | faible |
| [V125](videos/V125.md) | 00:12.96 | 00:13.43 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -8.53 | 9.53 | -31.18 | -1.29 | constante | 1.07 | faible |
| [V125](videos/V125.md) | 00:14.89 | 00:15.71 | 0.81 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -11.36 | 6.67 | -26.06 | -1.25 | constante | 0.86 | faible |
| [V125](videos/V125.md) | 00:19.68 | 00:20.25 | 0.58 | rapprochement (zoom avant ou dolly-in) | -0.37 | -1.37 | 7.87 | 0.78 | ralentit | 0.82 | faible |
| [V125](videos/V125.md) | 00:20.25 | 00:20.66 | 0.41 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.42 | 1.19 | 7.8 | -8.81 | — | 0.9 | faible |
| [V125](videos/V125.md) | 00:23.17 | 00:23.61 | 0.44 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.05 | 4.31 | -17.37 | 8.49 | constante | 1.53 | faible |
| [V126](videos/V126.md) | 00:02.34 | 00:02.92 | 0.58 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -9.27 | 13.18 | 30 | 1.98 | accélère | 1.22 | faible |
| [V126](videos/V126.md) | 00:03.66 | 00:04.20 | 0.54 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -0.55 | 7.95 | -47.02 | 13.59 | constante | 1.56 | faible |
| [V126](videos/V126.md) | 00:04.20 | 00:04.95 | 0.75 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.24 | 4.72 | -27.08 | -1.04 | constante | 0.66 | faible |
| [V126](videos/V126.md) | 00:12.78 | 00:13.29 | 0.51 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 23.21 | 35.93 | 36.04 | 21.86 | constante | 6.26 | faible |
| [V126](videos/V126.md) | 00:13.60 | 00:14.00 | 0.41 | rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -1.05 | 2.04 | 19.06 | 5.58 | constante | 0.8 | faible |
| [V126](videos/V126.md) | 00:14.00 | 00:14.48 | 0.47 | rapprochement (zoom avant ou dolly-in) | -1.71 | 2.36 | 8.83 | 0.86 | constante | 0.67 | faible |
| [V126](videos/V126.md) | 00:14.99 | 00:15.40 | 0.41 | rapprochement (zoom avant ou dolly-in) | 0.64 | -0.62 | 12.37 | 0.5 | constante | 0.64 | faible |
| [V126](videos/V126.md) | 00:15.80 | 00:16.31 | 0.51 | rapprochement (zoom avant ou dolly-in) | -0.67 | -1.58 | 8.56 | 0.02 | accélère | 0.68 | faible |
| [V126](videos/V126.md) | 00:19.70 | 00:20.55 | 0.85 | rapprochement (zoom avant ou dolly-in) | -1.8 | 0.74 | 5.89 | -0.38 | constante | 0.47 | faible |
| [V126](videos/V126.md) | 00:22.01 | 00:22.72 | 0.71 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 18.56 | -1.11 | -32.8 | 12.66 | constante | 1.11 | faible |
| [V126](videos/V126.md) | 00:23.16 | 00:23.74 | 0.58 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 11.03 | -2.11 | -11.05 | 0.29 | constante | 0.61 | faible |
| [V126](videos/V126.md) | 00:24.45 | 00:24.92 | 0.47 | cadre vers la droite (pan ou travelling) | 5.53 | 1.92 | -0.09 | 0.2 | constante | 0.61 | faible |
| [V126](videos/V126.md) | 00:28.28 | 00:28.76 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 14.92 | 45.34 | -64.18 | 19.29 | constante | 6.48 | faible |
| [V126](videos/V126.md) | 00:30.25 | 00:30.65 | 0.41 | rapprochement (zoom avant ou dolly-in) | -0.39 | 1.06 | 24.12 | -0.43 | ralentit | 0.7 | faible |
| [V126](videos/V126.md) | 00:30.86 | 00:31.74 | 0.88 | rapprochement (zoom avant ou dolly-in) | 0.61 | -0.08 | 7 | -0.39 | — | 0.24 | faible |
| [V127](videos/V127.md) | 00:18.78 | 00:19.77 | 0.99 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.35 | 0.17 | -10.65 | -7.61 | constante | 0.69 | faible |
| [V127](videos/V127.md) | 00:19.87 | 00:20.48 | 0.61 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -0.98 | 0.18 | -10.96 | -4.22 | constante | 0.44 | faible |
| [V127](videos/V127.md) | 00:24.26 | 00:24.91 | 0.65 | rapprochement (zoom avant ou dolly-in) | -1.04 | 0.59 | 6.45 | 2.35 | constante | 0.53 | faible |
| [V127](videos/V127.md) | 00:32.16 | 00:33.11 | 0.95 | rapprochement (zoom avant ou dolly-in) | -0.35 | -0.07 | 2.81 | -0.51 | — | 0.22 | faible |
| [V127](videos/V127.md) | 00:44.95 | 00:47.43 | 2.48 | éloignement (zoom arrière ou dolly-out) | -0.94 | 0.53 | -7.54 | -1.95 | constante | 0.33 | faible |
| [V127](videos/V127.md) | 00:47.54 | 00:49.20 | 1.67 | éloignement (zoom arrière ou dolly-out) | 1 | 0.51 | -5.4 | 0.54 | constante | 0.23 | faible |
| [V127](videos/V127.md) | 00:51.82 | 00:52.30 | 0.48 | éloignement (zoom arrière ou dolly-out) | -1.15 | -0.28 | -4.26 | -0.96 | ralentit | 0.32 | faible |
| [V127](videos/V127.md) | 00:52.57 | 00:55.70 | 3.13 | éloignement (zoom arrière ou dolly-out) | -0.28 | -0.07 | -5.58 | 0.52 | — | 0.23 | faible |
| [V128](videos/V128.md) | 00:10.52 | 00:10.92 | 0.41 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 10.36 | 2.13 | 40.62 | 6.55 | constante | 1.18 | faible |
| [V128](videos/V128.md) | 00:13.80 | 00:14.20 | 0.41 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -5.07 | -1.32 | 57.26 | -7.51 | constante | 1.55 | faible |
| [V128](videos/V128.md) | 00:15.62 | 00:16.20 | 0.57 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 9.39 | 1.71 | -43.44 | -11.06 | constante | 1.74 | faible |
| [V128](videos/V128.md) | 00:18.33 | 00:19.11 | 0.78 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.33 | -1.33 | -5.17 | 14.39 | constante | 0.62 | faible |
| [V128](videos/V128.md) | 00:23.06 | 00:23.47 | 0.41 | rapprochement (zoom avant ou dolly-in) | 1.52 | 0.39 | 6.5 | -1.54 | constante | 0.85 | faible |
| [V128](videos/V128.md) | 00:28.37 | 00:29.18 | 0.81 | éloignement (zoom arrière ou dolly-out) | 0.86 | -1.21 | -2.97 | -0.13 | constante | 0.39 | faible |
| [V128](videos/V128.md) | 00:31.96 | 00:33.18 | 1.22 | éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 0.11 | -0.43 | -22.34 | -10.85 | ralentit | 0.79 | faible |
| [V129](videos/V129.md) | 00:03.30 | 00:03.93 | 0.63 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 3.97 | 0.53 | -9.39 | 1.04 | constante | 0.5 | moyenne |
| [V129](videos/V129.md) | 00:05.13 | 00:05.57 | 0.43 | éloignement (zoom arrière ou dolly-out) | 1.23 | 0.47 | -5.26 | 0.81 | constante | 0.38 | faible |
| [V129](videos/V129.md) | 00:14.37 | 00:14.77 | 0.4 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 5.29 | 0.78 | -20.87 | 23.39 | constante | 3.5 | faible |
| [V129](videos/V129.md) | 00:15.87 | 00:16.27 | 0.4 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.87 | 7.75 | -7.16 | 2.41 | constante | 1.2 | faible |
| [V129](videos/V129.md) | 00:30.81 | 00:31.24 | 0.43 | cadre fixe, sujets/objets en mouvement | -0.09 | -0.38 | -1.46 | -2.66 | — | 0.59 | faible |
| [V129](videos/V129.md) | 00:34.31 | 00:34.74 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | 0.95 | 25.03 | -18.01 | 11.72 | ralentit | 2.43 | faible |
| [V129](videos/V129.md) | 00:38.21 | 00:38.64 | 0.43 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 16.86 | 1.25 | -12.85 | -1 | constante | 1.82 | faible |
| [V129](videos/V129.md) | 00:44.41 | 00:44.98 | 0.57 | rapprochement (zoom avant ou dolly-in) | -1.67 | -0.19 | 14.05 | -0.34 | constante | 0.96 | faible |
| [V129](videos/V129.md) | 01:17.42 | 01:18.09 | 0.67 | cadre fixe, sujets/objets en mouvement | -0.18 | -0.04 | -0.29 | 0.05 | — | 0.3 | vérifiée (confirmé) |
| [V130](videos/V130.md) | 00:03.04 | 00:03.46 | 0.42 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.57 | -10.84 | -205.49 | 0.57 | constante | 2.3 | faible |
| [V130](videos/V130.md) | 00:04.71 | 00:05.17 | 0.45 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 7.69 | -0.77 | -79.06 | -12.43 | constante | 1.6 | faible |
| [V130](videos/V130.md) | 00:07.02 | 00:07.54 | 0.52 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -0.12 | -28.97 | 210.93 | -0.47 | constante | 1.97 | faible |
| [V130](videos/V130.md) | 00:09.46 | 00:09.95 | 0.49 | rapprochement (zoom avant ou dolly-in) + rotation antihoraire du cadre (roll) | -0.78 | -0.1 | 9.96 | -8.42 | accélère | 1.46 | faible |
| [V133](videos/V133.md) | 00:01.53 | 00:02.43 | 0.9 | éloignement (zoom arrière ou dolly-out) | 1.14 | 0.53 | -72.19 | -0.85 | constante | 0.59 | faible |
| [V133](videos/V133.md) | 00:03.16 | 00:03.63 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 7.31 | -11.81 | -94.82 | -9.27 | ralentit | 1.66 | faible |
| [V133](videos/V133.md) | 00:05.59 | 00:07.65 | 2.06 | éloignement (zoom arrière ou dolly-out) | -0.14 | -1.19 | -9.27 | 0.09 | constante | 0.44 | vérifiée (confirmé) |
| [V133](videos/V133.md) | 00:10.78 | 00:11.38 | 0.6 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 3.56 | -0.42 | 8.96 | 0.42 | constante | 0.38 | faible |
| [V133](videos/V133.md) | 00:15.07 | 00:15.97 | 0.9 | éloignement (zoom arrière ou dolly-out) | -1.52 | 0.13 | -4.88 | -0.32 | ralentit | 0.25 | faible |
| [V133](videos/V133.md) | 00:17.30 | 00:17.83 | 0.53 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.54 | 8.53 | -7.96 | -0.79 | ralentit | 0.75 | faible |
| [V133](videos/V133.md) | 00:17.83 | 00:19.16 | 1.33 | éloignement (zoom arrière ou dolly-out) | -0.82 | 0.38 | -11.25 | -1.82 | constante | 0.52 | faible |
| [V133](videos/V133.md) | 00:21.66 | 00:22.56 | 0.9 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -4.74 | -5.26 | -62.72 | 1.26 | constante | 0.59 | faible |
| [V133](videos/V133.md) | 00:23.09 | 00:23.62 | 0.53 | rapprochement (zoom avant ou dolly-in) | -0.17 | -0.61 | 4.08 | -1.19 | — | 0.31 | faible |
| [V133](videos/V133.md) | 00:26.05 | 00:26.52 | 0.47 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | 28.57 | -11.21 | 53.17 | 15.56 | constante | 3.85 | faible |
| [V133](videos/V133.md) | 00:26.62 | 00:27.12 | 0.5 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 10.31 | -0.5 | 16.3 | 1.92 | ralentit | 1.24 | faible |
| [V133](videos/V133.md) | 00:28.05 | 00:28.48 | 0.43 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -22.73 | 5.74 | -33.26 | -15.58 | constante | 2.1 | faible |
| [V133](videos/V133.md) | 00:35.47 | 00:36.00 | 0.53 | éloignement (zoom arrière ou dolly-out) | 1.96 | 0.16 | -4.74 | -0.17 | constante | 0.33 | faible |
| [V133](videos/V133.md) | 00:42.36 | 00:43.05 | 0.7 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | -4.35 | -1.96 | -20.69 | -0.22 | constante | 0.39 | faible |
| [V133](videos/V133.md) | 00:44.88 | 00:45.48 | 0.6 | éloignement (zoom arrière ou dolly-out) | -0.88 | 1.16 | -16.51 | -2.27 | ralentit | 0.6 | faible |
| [V133](videos/V133.md) | 00:47.55 | 00:47.98 | 0.43 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.01 | -5.03 | 23.07 | 1.78 | constante | 0.73 | faible |
| [V133](videos/V133.md) | 00:48.11 | 00:48.54 | 0.43 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -4.13 | -0.51 | 5.95 | -1.36 | constante | 0.55 | faible |
| [V133](videos/V133.md) | 00:51.27 | 00:52.10 | 0.83 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 4.47 | 5.5 | -27.21 | -2.96 | constante | 0.44 | faible |
| [V133](videos/V133.md) | 00:52.50 | 00:52.97 | 0.47 | rapprochement (zoom avant ou dolly-in) | -0.71 | -2.21 | 30.96 | -0.01 | constante | 0.5 | faible |
| [V133](videos/V133.md) | 00:53.14 | 00:53.57 | 0.43 | rapprochement (zoom avant ou dolly-in) | 0.32 | -2.17 | 27.84 | 0.51 | constante | 0.41 | faible |
| [V133](videos/V133.md) | 00:54.00 | 00:54.47 | 0.47 | cadre vers la gauche (pan ou travelling) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -4.16 | 1.35 | -75.45 | -5.78 | constante | 1 | faible |
| [V133](videos/V133.md) | 00:54.67 | 00:55.56 | 0.9 | éloignement (zoom arrière ou dolly-out) | 0.25 | 1.19 | -59.65 | 0.8 | constante | 0.77 | faible |
| [V133](videos/V133.md) | 00:55.56 | 00:56.16 | 0.6 | cadre vers la droite (pan ou travelling) + éloignement (zoom arrière ou dolly-out) | 4.88 | 1.48 | -52.74 | -1.21 | constante | 0.74 | faible |
| [V135](videos/V135.md) | 00:05.32 | 00:06.68 | 1.36 | cadre vers la droite (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | 11.74 | -0.54 | 10.04 | -0.8 | constante | 0.72 | faible |
| [V135](videos/V135.md) | 00:07.44 | 00:07.92 | 0.48 | cadre vers la droite (pan ou travelling) | 4.37 | 0.24 | -0.2 | -1.45 | constante | 0.69 | faible |
| [V135](videos/V135.md) | 00:17.56 | 00:18.32 | 0.76 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -11.94 | -2.09 | 13.55 | 10.57 | ralentit | 2.07 | faible |
| [V135](videos/V135.md) | 00:26.48 | 00:26.92 | 0.44 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 0.15 | -13.94 | -54.7 | -1.11 | constante | 1.51 | faible |
| [V136](videos/V136.md) | 00:03.52 | 00:08.16 | 4.64 | rapprochement (zoom avant ou dolly-in) | -1.19 | -0.89 | 8.36 | 0.59 | accélère | 0.52 | moyenne |
| [V136](videos/V136.md) | 00:18.96 | 00:19.44 | 0.48 | cadre fixe, sujets/objets en mouvement | 0.06 | -0.02 | 0.07 | -0.15 | — | 0.11 | faible |
| [V138](videos/V138.md) | 00:11.66 | 00:12.13 | 0.47 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | -16.22 | 19.37 | -9.99 | -14.85 | accélère | 2.18 | faible |
| [V138](videos/V138.md) | 00:19.17 | 00:19.70 | 0.53 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -8.08 | 0.43 | 24.13 | -0.96 | accélère | 1.3 | faible |
| [V138](videos/V138.md) | 00:20.06 | 00:20.50 | 0.43 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | 0.62 | 13.26 | 12.18 | 1.5 | constante | 0.85 | faible |
| [V139](videos/V139.md) | 00:07.08 | 00:07.56 | 0.48 | cadre vers la droite (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 60.49 | 31.11 | -136.29 | -20.95 | ralentit | 2.37 | faible |
| [V139](videos/V139.md) | 00:07.60 | 00:08.00 | 0.4 | rapprochement (zoom avant ou dolly-in) | 1.28 | -0.94 | 9.74 | -2.5 | ralentit | 0.62 | moyenne |
| [V139](videos/V139.md) | 00:10.76 | 00:11.52 | 0.76 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -6.63 | -2.02 | 13.24 | -0.93 | constante | 0.65 | vérifiée (contredit) |
| [V140](videos/V140.md) | 00:00.03 | 00:01.13 | 1.1 | rapprochement (zoom avant ou dolly-in) | -0.66 | 0.88 | 6.87 | -0.62 | — | 0.36 | faible |
| [V140](videos/V140.md) | 00:02.10 | 00:03.39 | 1.3 | rapprochement (zoom avant ou dolly-in) | -1 | 1.09 | 7.16 | -0.5 | accélère | 0.41 | faible |
| [V140](videos/V140.md) | 00:03.63 | 00:04.19 | 0.57 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) + rotation horaire du cadre (roll) | -28.79 | 20.51 | 125.09 | 11.79 | accélère | 3.46 | faible |
| [V140](videos/V140.md) | 00:04.19 | 00:05.79 | 1.6 | cadre vers la gauche (pan ou travelling) + cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -13.57 | 8.34 | 53.1 | 2.1 | ralentit | 0.71 | faible |
| [V140](videos/V140.md) | 00:07.12 | 00:07.55 | 0.43 | cadre vers le bas (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | -0.62 | 37.72 | -11.15 | 0.14 | accélère | 1.24 | faible |
| [V140](videos/V140.md) | 00:07.75 | 00:08.35 | 0.6 | cadre vers la droite (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation antihoraire du cadre (roll) | 11.97 | -25.66 | -63.82 | -20.29 | ralentit | 1.58 | faible |
| [V140](videos/V140.md) | 00:12.28 | 00:12.81 | 0.53 | rapprochement (zoom avant ou dolly-in) | -0.26 | 0.38 | 33.61 | 0.07 | — | 0.35 | faible |
| [V140](videos/V140.md) | 00:17.20 | 00:18.33 | 1.13 | éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -0.25 | -1.01 | -56.19 | 6.81 | constante | 0.95 | faible |
| [V140](videos/V140.md) | 00:18.97 | 00:19.56 | 0.6 | cadre vers la gauche (pan ou travelling) + cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) + rotation horaire du cadre (roll) | -7.99 | -16.64 | -101.61 | 7.22 | ralentit | 0.95 | faible |
| [V140](videos/V140.md) | 00:20.53 | 00:21.00 | 0.47 | cadre vers la gauche (pan ou travelling) + rapprochement (zoom avant ou dolly-in) | -7.62 | 1.48 | 8.69 | 2.96 | constante | 0.65 | faible |
| [V140](videos/V140.md) | 00:22.83 | 00:23.26 | 0.43 | rapprochement (zoom avant ou dolly-in) | -2.17 | 1.12 | 53.11 | 1.17 | constante | 0.57 | faible |
| [V140](videos/V140.md) | 00:23.86 | 00:24.96 | 1.1 | rapprochement (zoom avant ou dolly-in) | -0.18 | 0.02 | 19.71 | -1.08 | — | 0.39 | faible |
| [V140](videos/V140.md) | 00:25.32 | 00:25.79 | 0.47 | rapprochement (zoom avant ou dolly-in) | -1.37 | 0.38 | 9.43 | 0.25 | accélère | 0.38 | faible |
| [V140](videos/V140.md) | 00:25.79 | 00:26.22 | 0.43 | cadre vers le bas (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.43 | 19.3 | 164.06 | -0.4 | accélère | 1.32 | faible |
| [V140](videos/V140.md) | 00:26.35 | 00:27.05 | 0.7 | rapprochement (zoom avant ou dolly-in) | -0.24 | -0.91 | 35.52 | -0.56 | accélère | 0.6 | faible |
| [V140](videos/V140.md) | 00:27.12 | 00:27.68 | 0.57 | cadre vers le haut (tilt ou pedestal) + rapprochement (zoom avant ou dolly-in) | -1.1 | -4.04 | 6.58 | 0.51 | constante | 0.6 | faible |
| [V140](videos/V140.md) | 00:29.48 | 00:30.21 | 0.73 | cadre vers le haut (tilt ou pedestal) + éloignement (zoom arrière ou dolly-out) | 1.14 | -6.7 | -6.35 | -3.03 | ralentit | 0.4 | faible |
