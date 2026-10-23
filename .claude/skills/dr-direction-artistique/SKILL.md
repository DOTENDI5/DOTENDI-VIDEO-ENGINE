---
name: dr-direction-artistique
description: Traduire le profil client DR STUDIO (studio/clients/<slug>/profil.json) en réglages concrets du projet DOTENDI — palette, polices, thème, scènes, sous-titres, zooms, son, export — et les appliquer sans mélanger les clients. À utiliser à l'étape 4 de la procédure, après import et transcription.
---

# Direction artistique : du profil aux réglages

**Entrées** : profil (un seul), brief, `studio/inventaire/INVENTAIRE-RESSOURCES.md`. **Sortie** : réglages du projet
`workspace/projects/<id>/project.json` + entrée au journal listant chaque correspondance.

## Correspondances profil → réglages DOTENDI (`src/editor/types.ts`)
| Profil | Réglage | Remarque |
|---|---|---|
| `identite.palette.fond/texte/accent/secondaire` | `theme.colors.background/text/accent` ; `graphics.palette` {background,text,accent,secondary} | |
| `identite.polices.titre/texte/accent` | `theme.fonts.title`, `graphics.titleFont`, `graphics.bodyFont`, `captions.fontFamily`, `captions.emphasisFontFamily` | La police doit figurer dans l'inventaire ; sinon le signaler, ne rien substituer en silence |
| `sousTitres.*` | `captions.style`, `maxWordsPerPage`, `uppercase`, `fontSizePx`, `keywordColor`, `keywords`, `positionY`, `glow`/`gloss` | voir `dr-sous-titres` |
| `camera.*` | `zoom.intensity`, `zoom.alternateOnCuts`, `zoom.cutTransition` | voir `dr-montage-zooms` |
| `son.musique.*`, `son.sfx.*`, `son.lufsCible` | `music.*`, `sfx.*`, `audio.normalize` + `audio.targetLufs` | voir `dr-son-musique` |
| `export.*` | `export.fileName`, `export.outputDir` (chemin complet de `<P>/exports`) | |
| `interdits` | rien à régler : vérifié en QC | |

Repères d'intensité (`zoom.intensity`) : aucune → `zoom.enabled=false` ; douce 0,4 ; moyenne 0,7 (défaut) ; forte 0,9.

## Appliquer les réglages
- **Interface** (préférée pour quelques réglages) : `npm.cmd run editor` → http://127.0.0.1:3000/editor, panneaux.
- **Par script** (méthode utilisée pour VIDEO 16 le 22/10) : la route `PATCH /api/editor/projects/<id>` **remplace
  tous les réglages** par ceux envoyés (validés par `sanitizeSettings`). Donc : lire
  `workspace/projects/<id>/project.json`, copier `settings`, modifier seulement les champs voulus, écrire
  `{ "settings": … }` dans `<P>/reglages-vN.json` (script gardé dans `<P>/`, hors Git), puis
  `curl -s -X PATCH http://127.0.0.1:3000/api/editor/projects/<id> -H "content-type: application/json" --data-binary @<P>/reglages-vN.json`
  et recharger l'éditeur. Vérifier ensuite avec la commande de plan (procédure, étape 4).

## Critères de réussite
- Chaque réglage modifié est relié à un champ du profil ou à une raison écrite au journal.
- Aucun réglage, palette ou mot-clé repris d'un autre client.

## Erreurs à éviter
- Envoyer un `PATCH` partiel : les champs absents reviennent aux valeurs par défaut.
- Modifier le projet dans l'interface pendant qu'un script le modifie.
- Croire que `captions.glow` agit sur le style `editorial` : il l'ignore (moteur au 23/10).
