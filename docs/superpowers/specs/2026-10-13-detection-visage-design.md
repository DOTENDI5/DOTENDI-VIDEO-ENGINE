# Détection automatique du visage — design (DOTENDI v1.3)

Date : 2026-10-13 · Statut : approuvé en conversation, en relecture

## 1. Objectif

Aujourd'hui, les zooms centrés sur le visage exigent de cliquer des repères à la main
(`zoom.faceKeyframes`). On ajoute une **détection automatique du visage**, 100 % locale, qui
fournit au moteur existant (`src/editor/face.ts`) une suite de positions brutes.

### Ce que l'utilisateur a demandé
- Les zooms trouvent le visage tout seuls.
- Un sélecteur **Automatique / Manuel** : les deux modes ne se mélangent jamais.
- Les vidéos contiennent **toujours une seule personne**.
- Le logiciel garde le nom DOTENDI.

### Hypothèses
- Vidéos face caméra, PC modeste (i5-7200U, Intel HD 620, pas de GPU dédié).
- La détection doit être nettement plus rapide que Whisper : objectif < 30 s de calcul par
  minute de vidéo.

### Critères de réussite
1. En mode Automatique, après « Détecter le visage », l'aperçu ET l'export zooment sur le
   visage sans aucun repère manuel.
2. L'aperçu et l'export utilisent les mêmes détections (même plan).
3. Les projets existants ne changent pas de comportement (mode Manuel par défaut).
4. Aucune vidéo ni image ne quitte le PC.

### Hors périmètre
- Plusieurs personnes / suivi d'identité.
- Mélange auto + corrections manuelles.
- Accélération GPU.
- Détection en temps réel pendant la lecture.

## 2. Données

### Réglage
`ProjectSettings.zoom.faceMode: "auto" | "manuel"`, valeur par défaut `"manuel"`.
Les projets enregistrés sans ce champ sont lus comme `"manuel"` (validation dans
`src/editor/validate.ts`, même logique que `followFace`). `faceKeyframes` est conservé en mode
auto (masqué, pas supprimé).

`faceMode` est un réglage **propre au projet** : appliquer un profil (intégré ou enregistré) ne
le modifie pas, et un profil enregistré par l'utilisateur ne le capture pas.

### Fichier de résultats
`workspace/projects/<id>/face.json`, au format `FaceTrackInput` déjà défini dans `face.ts` :

```json
{ "source": "auto", "detector": "yunet-2023mar@5fps-320px",
  "samples": [ { "t": 0.0, "x": 0.51, "y": 0.36, "h": 0.24, "confidence": 0.93 },
               { "t": 0.2, "lost": true } ] }
```

- Coordonnées normalisées 0..1 dans l'image SOURCE affichée (rotation appliquée).
- `x, y` = centre de la boîte du visage ; `h` = hauteur de la boîte / hauteur de l'image.
- `t` = secondes, chronologie source.
- Écriture atomique (`writeJson` existant).

### Témoin dans le projet
`ProjectFile.faceRun: { at: string; detector: string; frames: number; found: number } | null`,
initialisé à `null` à la création (comme `silenceRun`). La source d'un projet est immuable
après l'import, donc aucune invalidation n'est nécessaire.

## 3. Flux

1. Onglet *Zooms & effets* → mode **Automatique** → **Détecter le visage**.
2. Route `POST /api/editor/projects/[id]/face` → `startJob(id, "visage", …)` →
   `runFaceDetection(id, ctx)` dans `src/server/pipeline.ts`.
3. Le job écrit `face.json`, puis met à jour `faceRun`.
4. `GET /api/editor/projects/[id]` renvoie aussi `face` (null si pas d'analyse) ;
   `ProjectState` gagne `face: FaceTrackInput | null`.
5. `buildEditPlan` reçoit `faceInput` **uniquement si `faceMode === "auto"`**, à deux endroits :
   - `planForProject` (`src/server/pipeline.ts`) pour l'export ;
   - `Workspace.tsx` pour l'aperçu.
6. `plan.ts` :
   - mode auto : utilise `faceInput` ; jamais les repères manuels ;
   - mode manuel : comportement actuel, `faceInput` ignoré ;
   - mode auto, zooms + suivi activés, sans `faceInput` : avertissement
     « Détection du visage non lancée : les zooms visent le point d'ancrage. Lancez *Détecter le visage* dans l'onglet Zooms. »
   - mode auto avec analyse mais 0 visage trouvé : `buildFaceTrack` renvoie null →
     avertissement « Aucun visage trouvé par la détection : les zooms visent le point d'ancrage. »

## 4. Détecteur

### Modèle
YuNet, OpenCV Model Zoo, `face_detection_yunet_2023mar.onnx` (≈ 230 Ko, licence MIT).
- Emplacement : `models/face_detection_yunet_2023mar.onnx` (racine du dépôt, comme
  `whisper.cpp/`), modifiable par `DOTENDI_FACE_MODEL`. Ajouté à `.gitignore`.
- Téléchargé une seule fois, avec accord explicite de l'utilisateur ; ensuite hors ligne.
- `checkTools()` gagne `faceModel: { ok, message }`.

### Dépendance
`onnxruntime-node` (exécution CPU).

### Pipeline (`src/server/face-detect.ts`)
1. FFmpeg (sans shell, via `proc.ts`) :
   `-i <source> -vf fps=5,scale=320:-2 -f rawvideo -pix_fmt bgr24 pipe:1`.
   L'auto-rotation de FFmpeg est conservée : coordonnées = image telle qu'affichée.
   Les dimensions de sortie sont lues avant la boucle (et non supposées).
2. Le flux est découpé en images de `largeur × hauteur × 3` octets.
3. Chaque image est complétée (bas/droite, zéros) à un multiple de 32, convertie en tenseur
   NCHW float32, puis passée au modèle.
4. Les sorties sont décodées par le module pur (§5), puis converties en échantillon.
5. Progression = images traitées / images attendues (durée × 5). Annulation via `ctx.signal`
   (arrêt de FFmpeg et de la boucle) ; dans ce cas, rien n'est écrit.
6. La vitesse mesurée (secondes de calcul / seconde de vidéo) est enregistrée dans
   `workspace/visage-vitesse.json` (même logique que `whisper-vitesse.json`) pour l'estimation.

**Première tâche obligatoire de l'implémentation** : charger le modèle et journaliser les noms,
formes et types de ses entrées/sorties réelles. Le décodeur est écrit d'après ce relevé,
pas d'après la mémoire.

## 5. Module pur `src/editor/face-detect-decode.ts`

Sans Node, sans ONNX, testable par `node --test` :
- `decodeYunet(outputs, dims, opts)` → boîtes `{ x, y, w, h, score }` en pixels de l'image complétée ;
- `nms(boxes, iou)` ;
- `pickMainFace(boxes, minScore)` → la boîte au meilleur `score × aire`, ou null ;
- `toSample(box | null, t, frameW, frameH)` → `FaceSample` (coordonnées normalisées par la
  taille de l'image AVANT complétion) ou `{ t, lost: true }`.

Seuil de score de la détection : 0,5 (cohérent avec `minConfidence` de `face.ts`).

## 6. Interface

Onglet *Zooms & effets* → *Cadrage sur le visage* :
- Sous « Cadrer les zooms sur le visage » : sélecteur **Automatique / Manuel**.
- **Automatique** :
  - bouton *Détecter le visage* (ou *Relancer la détection*), avec estimation de durée ;
  - après analyse : « Visage trouvé sur 94 % des images (282/300) » ;
  - bande sous la barre de temps : vert = visage connu, gris = perdu ;
  - les repères manuels sont masqués.
- **Manuel** : interface actuelle inchangée.
- Le libellé du job dans `Workspace.tsx` : « Détection du visage ».

## 7. Erreurs

| Situation | Comportement |
|---|---|
| Modèle absent | `UserError` : « Modèle de détection introuvable : models\face_detection_yunet_2023mar.onnx » |
| `onnxruntime-node` ne se charge pas | `UserError` avec le message d'origine, consigné au journal |
| Aucun visage trouvé | Job réussi, résumé « Aucun visage trouvé », avertissement dans le plan |
| Annulation | Arrêt propre, `face.json` et `faceRun` inchangés |
| Source sans vidéo | `UserError` : « Pas de piste vidéo : rien à analyser. » |

## 8. Tests

- `tests/editor/face-detect.test.ts` : décodage sur sorties construites à la main, NMS,
  choix du visage principal, normalisation (complétion exclue), échantillons `lost`.
- Tests de plan : mode auto → utilise `faceInput` ; mode manuel → l'ignore ; auto sans analyse
  → avertissement ; auto avec 0 visage → avertissement ; ancien projet sans `faceMode` → manuel.
- `tests/e2e/pipeline.e2e.ts` : étape « détection du visage » sur la vidéo de test ; vérifie
  `found / frames > 0,5` et coordonnées dans [0, 1].
- `npm test`, `npm run typecheck`, `npm run lint` restent verts.

## 9. Documentation

`EDITEUR.md` : section « Détection automatique du visage (version 1.3) » ; la phrase
« Il n'y a pas de détection automatique de visage » est remplacée ; ajout de
`DOTENDI_FACE_MODEL` et du dossier `models\` dans « Outils utilisés ».
