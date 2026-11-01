---
id: mvt-rapprochement
titre: Rapprochement (push-in, zoom avant)
type: reference
categorie: camera
source: interne (audit audiovisuel du 31/10/2026 — vidéos tierces de Downloads/PUB)
licence: inconnue (œuvres tierces ; la fiche est une description interne)
statut: a_etudier
date_consultation: 2026-10-31
tags: [camera, push-in, zoom, mouvement]
---
# Rapprochement (push-in / dolly-in / zoom-in)

- **Mécanique** : agrandissement global de l'image ; zoom optique, dolly ou caméra virtuelle non distingués (modèle 2D).
- **Mesure** : 43 segments de confiance moyenne ou vérifiés dans 22 vidéos ; vitesse médiane 15.8 %/s ; durée médiane 0.6 s.
- **Exemples (source + timecode)** : V136 00:03.52–00:08.16 ; V085 00:29.17–00:31.48 ; V057 00:16.10–00:18.33 ; V075 00:21.54–00:23.50 ; V048 00:28.43–00:30.08 ; vérifiés : V018 00:00.23–00:02.00 (accélère de 28 à 70 %/s), V085 00:29.17–00:31.48 (7 %/s), V093 00:14.68–00:15.85 (12 %/s)
- **Intention** : concentrer l'attention, préparer une révélation (interprétation).

## Observation
Primitive la plus fréquente avec l'éloignement (532 segments bruts Z+, toutes confiances). Vérifié sur 3 vidéos : rapprochement lent sur un sujet (V085), sur un objet 3D (V093), rapprochement accéléré continu depuis l'espace (V018).

## Interprétation
Le rapprochement lent accompagne un plan contemplatif ; l'accéléré crée un effet de plongée (V018).

## Principe reproductible
Un seul mouvement principal par plan ; vitesse lente (≈ 5–15 %/s) pour un plan d'observation, accélération progressive pour une plongée.

**Base du principe** : 3 observations vérifiées (V018, V085, V093) ; vitesses et durées tirées des segments de confiance moyenne non vus. Une observation isolée n'est pas une règle universelle.

## Recommandation
Prompt Runway/Veo : « the camera slowly pushes in » ou « slow dolly in » ; dans le moteur DOTENDI : zoom de caméra existant (`src/editor/camera.ts`).

## Hypothèse à tester
Un rapprochement accéléré en ouverture retient davantage qu'un rapprochement constant (non mesuré : aucune donnée d'audience).
