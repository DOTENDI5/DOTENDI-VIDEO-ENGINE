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

## Règle de repli : pas de bon B-roll → motion design (consigne DOTENDI, 26/10/2026)

**Un B-roll qui n'illustre pas bien l'idée ne se met pas.** Ni clip « à peu près » (flou, dessin animé avec bandes
noires, image bricolée sur fond gris, lieu voisin), ni bricolage de recadrage. Si, après la procédure ci-dessus
(bibliothèque, puis Pixabay), aucun clip ne passe le test d'une seconde ou le tableau de jugement :

1. **Ne pas insérer le B-roll.** Passer en motion design.
2. **Relire les prompts Prompt Motion par leur texte** (`docs/motion-library/sources/document-prompt-motion/prompt-NN.txt`,
   règles de `studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md` : le titre ou le numéro ne prouvent rien ;
   une capacité n'est attribuée que si une phrase du prompt la décrit ; la citer ; « aucun prompt adapté » reste une
   réponse valable). Parcourir toute l'archive (22 fichiers) avant de choisir.
3. **Références à essayer en premier** (demande de DOTENDI) : `prompt-16` (famille A : typographie cinétique,
   morphing de formes, passage 2D→3D, moment « donnée ou interface »), `prompt-18` et `prompt-19` (famille D : un
   *objet conducteur* qui se transforme à chaque scène, accroche en 3–5 mots, carte de fin). Ce sont des films de
   10–30 s en 16:9 : pour un insert 9:16 de 2–7 s, **transposer une seule technique** (un objet qui se transforme
   en l'élément suivant ; un mot qui se déforme en schéma) et l'écrire dans la sélection (« transposé / abandonné »).
4. **Créer l'illustration** avec le moteur DOTENDI (scène signature existante la plus proche : `filConducteur`,
   `depart`, `chrono`, `etapes`, `pageProfil`…, ou nouvelle scène si aucune ne convient), calée sur les mots par
   identifiants, palette et polices du profil. Rien d'inventé (chiffre, fait, nom).
5. **Vérifier** : image fixe à l'entrée, au milieu, à la sortie ; lisibilité ≥ 1 s ; sous-titres masqués ou lisibles ;
   pas deux scènes de même apparence de suite. Écrire « animation générée » seulement après rendu **et** contrôle.
6. Ne jamais présenter une capacité que le moteur n'a pas (interface réelle, curseur, WebGL, capture de site) :
   écrire « non réalisable avec le moteur actuel » et prendre la voie plus simple.

Cette règle fait partie de la vérification : au contrôle final, tout B-roll jugé faible déclenche ce repli au lieu
d'être accepté.

## Clip paysage dans une vidéo 9:16 (consigne du 26/10/2026)
Ne pas recadrer un clip paysage au hasard : l'encadrer d'une bordure jaune `#E8C547` (8–12 px) sur fond bleu nuit `#0A1F44`.
Détails, sources (Pexels, Pixabay, Freesound, Wikimedia Commons) et courbe sonore : skill `dr-sources-libres`.
