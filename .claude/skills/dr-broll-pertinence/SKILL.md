---
name: dr-broll-pertinence
description: Use when choosing, searching, creating or judging B-roll clips for a DR STUDIO vertical (9:16) video, or when a B-roll looks unclear, too zoomed, dark or off-topic.
---

# B-rolls DR STUDIO — choisir vite, juger juste

## Principe
Un B-roll sert la phrase, pas la décoration. Test unique : **un spectateur ordinaire, 1 seconde, sans sous-titre, comprend l'objet, l'émotion et l'idée.** Sinon on refuse.

## Procédure (rapide)
1. Découper le discours en idées ; pour chaque idée, écrire en 5 mots l'image attendue (« poignée de main au comptoir »).
2. Chercher d'abord dans `public/assets/videos/b-roll/` et `public/assets/tiers-registre.json` (réutiliser = gain de temps).
3. Sinon Pixabay (recherche dans le navigateur, privilégier le vertical) ; télécharger le CDN `_large.mp4`.
4. Convertir en 1080×1920/30 : portrait natif, sinon recadrage 9:16 **centré sur le sujet** (pas le centre géométrique par défaut).
5. Extraire 3 images du clip recadré et les regarder : sujet entier, net, éclairé, reconnaissable.
6. Si clair → créer la variante « -sombre » (sous-titres blancs lisibles). Enregistrer source, auteur, licence dans le registre, puis `npm run catalog`.
7. Placer : 1,2–2 s, volume 0, fondu 0,15 s, ≤ 1 B-roll / 6 s, début sur le mot-clé.

## Tableau de jugement
| Question | Refus si… |
|---|---|
| Reconnu en 1 s ? | il faut réfléchir ou lire pour comprendre |
| Lien avec LE mot ? | idée voisine seulement (entrepôt sombre pour « stock ») |
| Après crop 9:16 ? | visage trop serré/flou, sujet coupé, détail zoomé |
| Émotion juste ? | ton contraire à la phrase |
| Lisible sous sous-titres ? | zone claire/chargée derrière le texte |
| Droits ? | marque/logo reconnaissable, licence inconnue |

## Exemples de remplacement
- « Tu accueilles tes clients » : poignée de main, accueil comptoir en plan moyen (pas un gros plan de casque).
- « Tu contrôles ton stock » : personne qui scanne/compte des cartons, étagères pleines, lumière claire.

## Erreurs fréquentes
Clip paysage zoomé au hasard ; plan trop sombre ; plan abstrait ; même B-roll dans plusieurs vidéos du lot ; ne pas regarder l'image recadrée ; oublier la licence.
