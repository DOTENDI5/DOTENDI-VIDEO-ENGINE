# Étape 8 — Son, musique, mixage

1. Musique de fond OBLIGATOIRE (profil `music.obligatoire`). Sources : `public/assets/music/dr-studio/` (= `C:\DR_STUDIO_PUB\assets\MUSIC`), piste Envato fournie par l'utilisateur, puis tiers.
2. Une piste différente par vidéo quand c'est possible (varier les ambiances du lot).
3. Volume recommandé par mesure (`recommendMusicVolume`), ducking activé (niveau ~0,6), fondus 0,8 / 1,5 s.
4. Voix toujours intelligible : musique ≥ 12 dB sous la voix pendant la parole.
5. SFX perceptibles sur les événements réels (entrée de scène, zoom, punchline), jamais sur une syllabe importante ; varier les fichiers.
6. Volume SFX 0,8–0,9 ; pic réel ≤ −1,5 dBTP après export. Si dépassé : baisser sfx.volume et réexporter (nouvelle version).
7. Mesurer : sonie (loudnorm), crête vraie, `studio-sfx-verif.ts` ; consigner les chiffres.
8. Licence de chaque fichier notée ; une affirmation de l'utilisateur (Content ID) est notée comme telle, non vérifiée.
9. Claude n'écoute pas : l'écoute humaine reste à demander.

## À éviter
- Vidéo sans musique. Musique qui couvre la voix. SFX qui écrase ou clippe. Même SFX à chaque mot.

## Étape suivante → `09-rendu-export.md`

## Courbe d'émotion (26/10/2026)
Départ sobre, montée, un pic au point fort (60–80 % de la durée), descente au CTA. SFX ni trop chargés ni trop faibles,
crête ≤ −1,5 dBTP. Détail : skill `dr-sources-libres` § 4.
