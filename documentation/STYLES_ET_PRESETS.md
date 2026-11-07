# STYLES ET PRESETS RÉELLEMENT PRÉSENTS

Extraction faite le 07/11/2026 en important les modules TypeScript du dépôt avec Node (script jetable `workspace/tmp-presets.ts`, `tmp-presets2.ts`, sorties `workspace/presets.json`, `presets2.json`). Les chiffres viennent du code, pas de la mémoire.
Aucune capture de comparaison n'a été générée dans cette session (RAM libre ≈330 Mo : pas de rendu lancé). `captures/` est vide ; voir la procédure en fin de document.

## Totaux
| Catégorie | Nombre | Source |
|---|---|---|
| Styles de sous-titres (`CaptionStyleId`) | 8 | `src/editor/types.ts` |
| Presets typographiques (`TYPO_PRESETS`) | 5 | `src/editor/typography.ts` |
| Palettes de sous-titres | 14 | `design-system.ts` (`CAPTION_PALETTES`) |
| Presets de montage complets | 4 | `presets.ts` (`BUILTIN_PRESETS`) |
| Formats de sortie | 4 | `presets.ts` (`FORMATS`) |
| Thèmes de marque (`THEMES`) | 3 (DOTENDI, neutre, DOTENDI rose) | `presets.ts` |
| Presets de scène graphique | 6 | `scenes.ts` (`SCENE_PRESETS`) |
| Palettes de scène | 24 (8 génériques + 8 DR/thématiques + 8 « graphique-0x ») | `scenes.ts` (`SCENE_PALETTES`) |
| Palettes graphiques / thématiques | 8 + 8 | `design-system.ts` |
| Dégradés | 9 | `design-system.ts` (`GRADIENTS`) |
| Grilles | 6 | `design-system.ts` (`GRIDS`) |
| Presets de zoom | 13 | `zoom.ts` (`ZOOM_PRESETS`) |
| Catégories SFX | 12 | `sfx.ts` (`SFX_CATEGORIES`) |
| Effets visuels | 16 | `effects.ts` (`EFFECT_LABELS`) |
| Gabarits B-roll | 11 (7 catégories) | `broll-library.ts` |
| Références Motion Library | 10 (`pm-01` à `pm-10`) | `src/motion/references.ts` |
| Presets Motion exécutables | 1 (`recette-etapes`) | `src/motion/library.ts` |
| Compositions Remotion | 14 | `src/Root.tsx` |
| Styles du pack Motion acheté | 20 (+55 effets sonores) | `src/motion-pack/catalogue.ts` (pack HORS Git) |
| LUT | 3 (démonstration) | `public/assets/luts/` |
| Polices disponibles / demandées non téléchargées | 7 / 6 | `design-system.ts` |

**Total de styles et presets distincts repérés : 8 + 5 + 4 + 6 + 13 + 11 + 20 + 1 = 68 « styles/presets nommés » (sans compter palettes, dégradés, grilles, effets).** Le décompte dépend de la définition de « style » ; le détail ci-dessous permet de recalculer.

## 1. Styles de sous-titres (8)
`simple`, `motParMot`, `karaoke`, `motsCles`, `bandeau`, `anime`, `createur`, `editorial`.
Réglages : `CaptionSettings` (`types.ts` l.108) ; palettes via `applyCaptionPalette` ; contrôle des couleurs `captionColorProblems`. Zones de sécurité : `SAFE_ZONES` (`captions.ts`) et `SAFE_AREAS` (vertical : haut 11 %, droite 14 %, bas 20 %, gauche 7 % ; horizontal : 7/6/10/6 % ; carré : 8/8/12/8 %).
Presets typo : `clean`, `bold`, `cinematic`, `futuristicGloss`, `glamGloss`.
Statut : code + tests (`typography.test.ts` 11, `design-system.test.ts` 26, `captions-transcript.test.ts` 17). Aucun style n'a été rendu pendant cette session.

## 2. Presets de montage (4)
| id | Description (texte du code) |
|---|---|
| facecam-dynamique | Silences coupés prudemment, sous-titres karaoké, zooms d'impact, SFX ponctuels |
| facecam-pedagogique | Coupes douces, sous-titres très lisibles, zooms occasionnels |
| publicite-courte | Rythme serré, mots-clés colorés, transitions sonores, mise en valeur du message |
| sobre | Coupes propres, sous-titres simples, peu d'effets |

## 3. Zooms (13)
lentIn, rapideIn, lentOut, rapideOut, revelation, reaction, punchline, alterne, panoramique, microRythme, rebond, cameraDynamique, retourFluide (durée, amplitude, direction, easing, maintien et retour définis dans `ZOOM_PRESETS`). Exemple : `rapideIn` = 0,45 s, +14 %, maintien 1,2 s ; `revelation` = 1,2 s, +25 %, easeOut.

## 4. Scènes graphiques (6 presets)
`editorialBlanc`, `premiumSombre`, `information`, `typoDynamique`, `chronologie`, `carteIllustree`. Palettes de scène : creme-encre, nuit-or, ciel-cobalt, graphite-citron, sable-foret, blanc-marine, ardoise-corail, olive-lin ; DR : dr-identite (#0A1F44 / #FFD23F), dr-editorial, dr-corporate, dr-luxe, dr-documentaire, dr-finance, dr-technologie, dr-narration ; graphique-01 à 08.
Identité de marque DOTENDI : bleu nuit + jaune (`dr-identite`), tons neutres ; thème rose `DOTENDI_PINK_THEME` créé pour le projet Beauty Station.

## 5. B-roll (11 gabarits)
data : `chiffre-cle`, `chiffre-premium` ; kinetic : `mot-impact`, `phrase-editoriale` ; processus : `etapes`, `enumeration`, `chronologie` ; cartes : `lieu`, `bandeau-nom` ; transitions : `titre-chapitre`, `question`. Catégories `produit` (3D) et `ui` signalées « pas encore disponibles ».

## 6. Correspondance avec les noms demandés dans la mission
| Nom demandé | Présent ? | Où / remarque |
|---|---|---|
| Hormozi | **Non** (aucune occurrence du mot dans `src/`, `docs/`, `studio/`) | `publicite-courte` + sous-titres `motsCles`/`createur` s'en rapprochent, mais ce n'est pas un style « Hormozi » |
| Kinetic Typography | Oui | gabarits B-roll `kinetic/*`, scène `typoDynamique`, style pack `motion-kinetic-type` |
| Dynamic Captions | Pas sous ce nom | sous-titres `karaoke`, `motParMot`, `anime` |
| Cinematic | Oui (partiel) | preset typo `cinematic` |
| Minimal | Oui (équivalent) | preset `sobre`, typo `clean` |
| Editorial | Oui | sous-titres `editorial`, scène `editorialBlanc`, thème `dr-editorial` |
| Split-flap | Oui | style du pack acheté `motion-split-flap` (hors Git) |
| Morph | Oui | `src/motion/fx/morph.ts`, style du pack `motion-liquid-morph` |

## 7. Pack Motion Design acheté (20 styles)
motion-particles, liquid-morph, holographic, neon-glow, wireframe-3d, glassmorphism, kinetic-type, isometric, clay-3d, ascii-art, gradient-mesh, comic-book, split-flap, retro-vhs, halftone, bauhaus, pixel-art, blueprint, art-deco, neo-brutalism. Version « Motion Video Director 3.5.2 », licence mono-utilisateur sans diffusion : **ne jamais publier ces fichiers**. Réinstallation : racheter/retélécharger le pack et pointer `DOTENDI_MOTION_PACK`.

## 8. Références Motion Library (10)
pm-01 showreel 15 s (partiel), pm-02 galerie 3D (expérimental), pm-03 sting produit 12 s (référence seule), pm-04 showreel télécom (partiel), pm-05 film produit 20 s, pm-06 intro site 15 s, pm-07 showreel sans titre (partiel), pm-08 showreel produit recherche, pm-09 survol 3D landing (expérimental), pm-10 showreel @fal.

## 9. Procédure pour produire les planches de comparaison (non exécutée ici)
1. Vérifier la RAM libre (> 2 Go) et fermer le navigateur. 2. Copier un rush de test dans `workspace/` (jamais l'original). 3. Utiliser `scripts/apercus-gif-styles.ts` (non suivi, existe déjà) ou rendre une seule image par style avec la commande `remotion still`. 4. Écrire les PNG dans `documentation/captures/` sous un nom `style-<id>.png`. Fait vérifié le 07/11 : `workspace/apercus-styles/` contient 20 aperçus MP4 (un par style du pack, `motion-<style>.mp4`, de 52 Ko à 15,6 Mo). Ils dérivent du pack sous licence mono-utilisateur : ils restent LOCAUX et ne sont ni copiés dans `captures/` ni versionnés. Aucun aperçu des styles de sous-titres/scènes natifs n'a été trouvé.
