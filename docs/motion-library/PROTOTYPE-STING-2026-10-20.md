# Prototype « Sting produit » — rapport du 20/10/2026

Inspiré de la référence 3 (`pm-03-sting-produit-12s`), adapté en 2D. **Non généralisé** : une composition autonome
(`StingProduit`), qui ne passe ni par ScenesLayer ni par le schéma des presets. Rien n'est commité.

## Contenu
- `src/motion/presets/sting-produit.ts` (pur, testé) : plans f0–f359, coupes sèches f72 / f101 / f159, tables
  d'images clés continues (`kf`), courbes, frappe du prompt, défilement de la page, découpe du texte qui ne coupe
  jamais la phrase clé, réduction de la ligne d'en-tête pour un nom long, palette.
- `src/remotion/MotionSting/StingProduit.tsx` : les 8 plans (en-tête et fenêtre, icône et orbite, barre et saisie
  en verre, page réponse, carte, deux cartes à titre de verre, disque logo, carte de fin). Flous directionnels SVG
  (x / y séparés) qui suivent la vitesse ; verre = copie floutée et éclaircie du fond, découpée à la forme.
- `src/remotion/Root.tsx` : composition « StingProduit » (1080×1080, 30 i/s, 360 images).
- `/motion` : section « Prototype en validation » (aperçu Player).
- `tests/editor/sting-produit.test.ts` : 7 tests.

## Écarts assumés avec la référence
- **Pas de musique ni d'effets sonores** : aucune piste à licence vérifiée (la référence cite une musique Mixkit,
  non téléchargée). Piste audio muette, imposée par l'export.
- 30 i/s au lieu de 29,97 / 59,94 (cadences prises en charge par la Motion Library).
- Aucune marque tierce : pas de Whop, pas de « Frame by Frame », pas de barre de menus macOS (barre générique sans
  horloge ni icônes système) ; marque, textes et visuels de couverture propres à DR STUDIO, calculés (aucune image).
- Palette : bleu nuit et jaune DR STUDIO dans les rôles de la référence ; ni violet, ni magenta, ni orange (testé).
- Police Archivo (locale, OFL) au lieu d'Inter (non présente dans le dépôt).

## Vérifications
| Vérification | Résultat |
|---|---|
| Tests (`npm test`) | 413 exécutés, 413 réussis (406 + 7) |
| `npm run typecheck` / `npm run lint` | 0 erreur / aucun problème |
| Images clés (19) rendues et inspectées | `workspace/qa/sting-produit-2026-10-20/f*.png`, `planche-v1.png` |
| Défauts trouvés à l'image, corrigés, re-rendus | titre des cartes coupé à droite ; verre grisâtre ; curseur sur la phrase clé au lieu de dessous ; flash qui effaçait toute la page à f159 ; f303 trop coûteux (14,7 → 7,5 s) — `planche-v2.png` |
| Comparaison avec l'aperçu actuel (preset recette) | `comparaison-apercu-actuel-vs-sting.png` |
| MP4 avec les réglages d'export du worker (crf 20, medium, AAC 192k, yuv420p, bt709, JPEG 90) | H.264 1080×1080, 30 i/s, 360 images, 12,000 s, 1,3 Mo, rendu en 108,6 s ; images extraites aux coupes : `mp4-extraits.png` |
| **Vrai worker** `scripts/render-worker.mjs`, non modifié, lancé comme le serveur (fork + IPC) | 30 images d'`AutoEdit` rendues en 33,6 s avec le bundle qui contient la nouvelle composition : export existant intact |

## Limite (non contournée)
Le worker ne rend que la composition `AutoEdit` (identifiant écrit en dur). Le MP4 du sting vient d'un script de
contrôle qui reproduit sa configuration à l'identique, sauf l'identifiant de composition. Exporter le sting par
l'application demande de changer le worker (accepter un identifiant de composition) : **accord requis**.

## Non testé
Lecture fluide de l'aperçu sur la machine de référence ; noms de produit longs rendus à l'image (seulement testés par
calcul) ; autres textes que ceux par défaut.

## Mise à jour (20/10) — export par le vrai worker (accord donné)
- `scripts/render-worker.mjs` accepte `compositionId` (facultatif, `AutoEdit` par défaut) parmi une liste fermée :
  `AutoEdit`, `MotionPreset`, `StingProduit` ; tout autre identifiant est refusé avec une erreur. Textes facultatifs
  (`texts`) transmis à la composition. Le serveur (`src/server/render.ts`) n'est pas modifié : il n'envoie pas
  d'identifiant, donc l'export du montage est inchangé.
- Vérifié avec le worker lancé comme le serveur (fork + IPC) : `StingProduit` images 150–179 rendues (4,8 s,
  H.264, 30 images) ; sans identifiant → `AutoEdit` rendu (30 images, 25,5 s) ; identifiant `Inconnue` refusé.
- Reste à faire : bouton d'export dans `/motion` (route serveur qui transmet `compositionId`).

## Mise à jour (20/10, nuit) — bouton Exporter, flash corrigé, MP4 final
- `.gitattributes` : aucune conversion de fin de ligne pour les prompts archivés (prouvé sur un clone neuf avec
  `core.autocrlf=true` : 22 fichiers modifiés sans la règle, 0 avec).
- Bouton « Exporter en MP4 » dans `/motion` → `POST /api/motion/export` (`src/server/motion-export.ts`) → file de
  tâches (une tâche lourde à la fois) → worker, **non modifié**. Liste fermée côté serveur (`StingProduit` seul),
  journal `workspace/motion/export.log`, sortie `workspace/exports/motion/`.
- Coupe f158 → f159 : deux images presque vides (voile 0,9 puis flash 0,85 + flou 24 px). Corrigé : voile plafonné à
  0,45 / 0,35, flou du raccord 10 px ; images f154–f165 avant / après : `transition-avant.png`, `transition-apres.png`.
- MP4 final (par le bouton) : `workspace/exports/motion/sting-produit-20261020-010706.mp4` — H.264 High, 1080×1080,
  30 i/s constants, 360 images, 12,000 s, 1,31 Mo, rendu 71,9 s. Un second export identique (même MD5 vidéo) a été
  lancé depuis la page à 01:09 sans action de ma part (clic dans le panneau probable) : `…-010918.mp4`.
- Continuité mesurée (écart moyen entre images consécutives) : plus grands écarts exactement aux coupes ; aucun saut
  ailleurs. **Gels non voulus restants** : f87–89 (croix verrouillée), f110–115 (barre avant le panoramique),
  f255–268 et f288–290 (approche et départ du disque, en plus de l'arrêt voulu f269–287).
