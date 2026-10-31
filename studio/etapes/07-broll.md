# Étape 7 — B-rolls (détail : skill `dr-broll-pertinence`)

1. Test du spectateur ordinaire : en 1 seconde, sans sous-titre, il reconnaît l'objet, l'émotion et l'idée. Sinon → refusé.
2. Format : clips verticaux (portrait) d'abord ; un clip horizontal n'est accepté que si le recadrage 9:16 centré
   sur le sujet reste net, lisible et pertinent (vérifié sur image réelle recadrée).
3. Jamais de gros plan de visage qui devient flou/trop serré après recadrage ; sujet entier ou action visible.
4. Un B-roll = une idée de la phrase (« tu accueilles tes clients » = poignée de main / accueil au comptoir ;
   « tu contrôles ton stock » = personne qui compte/scanne des cartons, étagères pleines et éclairées).
5. Ordre de recherche : bibliothèque (`assets/videos/b-roll`) → tiers (Pixabay…) ; consigner licence et source dans `assets/tiers-registre.json`.
6. Durée 1,2–2 s, ≤ 1 B-roll / 6 s, volume 0, fondu 0,15 s, assombri si clair (sous-titres lisibles).
7. Pas de logo/marque tiers reconnaissable, pas de personnes identifiables dans un contexte trompeur.
8. Contrôler sur image : crop 9:16 de chaque B-roll, sous-titre lisible dessus.

## À éviter
- Plan sombre ou abstrait (entrepôt noir) que seul le monteur comprend. Clip paysage zoomé au hasard. B-roll décoratif sans lien avec le mot.

## Étape suivante → `08-son-musique.md`

## Pas de bon B-roll → motion design (règle du 26/10/2026)
Un B-roll flou, dessiné, mal recadré ou voisin de l'idée est refusé. On crée à la place une illustration en motion design
à partir des prompts (références : prompt-16, prompt-18, prompt-19, après lecture du texte de toute l'archive). Détail et
vérifications : skill `dr-broll-pertinence`, section « Règle de repli ».

## Sources libres et clip paysage (26/10/2026)
Sources à utiliser en permanence : Pexels, Pixabay, Freesound, Wikimedia Commons (licences à relire fichier par fichier).
Clip paysage dans une vidéo 9:16 : cadre jaune sur fond bleu nuit, jamais de bandes noires. Skill `dr-sources-libres`.
