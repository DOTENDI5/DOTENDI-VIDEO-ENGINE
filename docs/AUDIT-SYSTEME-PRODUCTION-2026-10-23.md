# DR STUDIO — audit pour un système de production persistant (23/10/2026)

Phase 1 : audit et plan. **Aucun code modifié, aucun rendu, aucun commit.** Seul ce rapport a été créé.
Légende des preuves : **[C]** confirmé par commande/mesure/lecture de code, **[S]** supposé, **[T]** reste à tester.

---

## 1. État réel du dépôt

| Point | Constat | Preuve |
|---|---|---|
| Branche | `perf/video-rendu-media` (≠ `main`) | `git branch --show-current` [C] |
| Dernier commit | `53df12d` existe : délai audio 43 ms + défauts de l'audit opérationnel (18 fichiers) | `git show --stat 53df12d` [C] |
| Correction `Workspace.tsx` (clic sur un mot → image suivante, `Math.ceil`) | **Pas dans 53df12d.** Présente uniquement dans la copie de travail (non commitée depuis le 21/10) | `git diff src/components/editor/Workspace.tsx` [C] |
| Modifications non commitées | 12 fichiers modifiés + 3 nouveaux fichiers source/test (montage VIDEO 16 : sous-titres « éditorial », 4 scènes signature, correction `itemTimes`, catalogue régénéré) | `git status --short` [C] |
| Non suivis | `carousel-dotendi/` (pas à moi, intact), 3 rapports des 20–22/10, `EditorialCaption.tsx`, `SignatureScenes.tsx`, `editorial-signature.test.ts` | [C] |
| Polices Cormorant Garamond | `public/assets/fonts/dr-studio/` est ignoré par Git (`.gitignore:61`) : non versionné | `git check-ignore -v` [C] |
| Tests | 431/431 réussis, `typecheck` sans erreur, sur l'arbre actuel | `npm test`, `npm run typecheck` (23/10) [C] |
| Protections | `dotendi-web/`, `C:\DR_STUDIO_PUB` et `carousel-dotendi/` non touchés | [C] |
| Disque C: | 88 Go libres | `df -h` [C] |

**Recommandation préalable** : commiter (ou mettre de côté) le travail VIDEO 16 avant la phase 2, pour ne pas mélanger
deux sujets dans un même commit. Nécessite votre accord.

---

## 2. Carte de l'architecture actuelle

```
Import (POST /api/editor/projects)          → workspace/projects/<id>/  (source, project.json)
Silences   src/editor/silence.ts, server/media.ts (FFmpeg silencedetect)
Transcription  server/whisper.ts (whisper.cpp, q8_0, local)
Visage     server/face-detect.ts → editor/face.ts (lissage) — exige zoom.faceMode "auto"
            │
            ▼  UN SEUL PLAN : editor/plan.ts buildEditPlan()  (aperçu Player = images fixes = export)
   timeline.ts (coupes) · captions.ts (pages, mots-clés) · zoom.ts (événements + continuité)
   camera.ts frameTransformAt (cadrage image par image, visage) · scenes.ts (scènes graphiques)
   effects.ts · sfx.ts (sons liés aux événements) · audio.ts (fondus, ducking, dips) · grading/LUT
            │
            ▼  Remotion composition AutoEdit (src/remotion/AutoEdit/*)
   AutoEdit.tsx → vidéo cadrée, Captions.tsx (+ EditorialCaption.tsx), Scenes.tsx (+ SignatureScenes.tsx),
   Effects.tsx (dont « Émoji animé »), LottieOverlay, AssetFonts ; <Audio> voix + musique + SFX → UNE piste mixée
            │
            ▼  Export : scripts/render-worker.mjs (.mov PCM) → server/media.ts encodeAudioAac (FFmpeg)
   → MP4 H.264/AAC, normalisation −14 LUFS optionnelle, limiteur de crête
Motion (hors montage) : src/motion/ (schema, references, presets recette/sting/showreel, fx morph/synth/tmix)
   compositions MotionPreset, StingProduit, ShowreelBoucleSousImages ; page /motion
Réglages : editor/presets.ts (DEFAULT_SETTINGS + presets intégrés + SettingsPatch + fusion profonde),
   validate.ts (sanitizeSettings) ; un projet = un ProjectSettings complet dans project.json
Ressources : public/assets/** + asset-catalog.json (npm run catalog) ; skill asset-intelligence
Agents/skills de DÉVELOPPEMENT : .claude/agents/dotendi-*, .claude/skills/dotendi-* (+ asset-intelligence)
```
Constat clé [C] : il n'existe **aucune notion de client** dans le moteur. Les « presets » (`presets.ts`) sont des
styles de montage génériques ; la charte DR STUDIO est codée comme thème par défaut. Les skills existants
décrivent **comment développer** le logiciel, pas **comment produire** une vidéo.

---

## 3. Défauts observés

Mesures faites sur le plan du projet VIDEO 16 (`20261022-2143-88a5e1`), **sans rendu**, uniquement pour diagnostiquer
le moteur (pas de nouveau montage). Scripts : `scratchpad/audit/zoom-mesure.ts`, `audio-plan.ts`.

| # | Défaut | Preuve | Cause | Certitude | Correction proposée |
|---|---|---|---|---|---|
| A1 | Zoom d'ouverture qui casse l'accroche | Zoom « punchline » auto à 0,94 s : entrée **0,32 s** (pic 0,021 d'échelle/image ≈ +2 % par image), recadrage simultané jusqu'à **14 px/image** vertical ; maintien 0,79 s ; **retour à 1,0 entre 2,07 et 2,67 s, au milieu de la première phrase** [C] | `buildZoomEvents` : zoom mot-clé = entrée rapide + maintien borné à la page de sous-titres (`clamp(p.end − w.start, 0.4, 2)`) + retour 0,6 s, sans tenir compte de la phrase ni de l'accroche ; le zoom « phrase » est écarté (`busy`) [C] | Faits : élevée. Que ce soit LE défaut que vous voyez : moyenne (à confirmer sur l'export concerné) | Règle « accroche » : sur la 1re phrase (ou ≤ 3 s), une seule poussée lente et continue (≈ 1,00 → 1,06 sur toute la phrase), aucun retour avant une coupe ou la fin de phrase ; retours de zoom uniquement sur coupe (masqués) ou en fin de phrase ; plafond de vitesse d'échelle et de recadrage par image |
| A2 | Courbe mathématiquement continue (pas de saut) | Aucune discontinuité d'échelle ni de position sur 150 images [C] | `smoothstep` + continuité + fondu 0,5 s fonctionnent | élevée | Garder ; ajouter un test « vitesse max / image » |
| B1 | Sous-titres peu lumineux | Seule une ombre noire (`0 3px 14px rgba(0,0,0,.55)`), aucun halo ni dégradé ; mot-clé en or plat `#E8C547` [C] (`EditorialCaption.tsx`) | Choix d'implémentation | élevée (fait) ; « pas assez premium » = jugement à aligner sur la référence | Couche lumineuse sobre (halo or léger + contour fin), dégradé discret sur le mot-clé, à valider sur images fixes |
| B2 | Hiérarchie : petits mots petits | Petits mots à 0,62 × taille (≈ 53 px pour 1080 de large à 86 px), lignes sans mot-clé à 0,82 × [C] | Ratios fixés pour VIDEO 16 | Lisibilité téléphone : [T] (comparer à la référence mesurée) | Ratios dans le profil client + taille minimale absolue |
| B3 | Pas de mot actif ni de sortie | Après apparition, aucun mot n'est mis en valeur ; la page disparaît sans animation [C] | Style « éditorial » minimal | élevée | Mot prononcé souligné/éclairé, sortie courte (≈ 0,1 s) |
| C1 | Pas d'émojis dans les sous-titres | Seul l'effet « Émoji animé » existe (`Effects.tsx`), texte brut sans police déclarée → dépend de la police système [C] | Non développé | élevée | Émojis en images locales (SVG/PNG) liés à des mots, fréquence plafonnée, désactivables par profil, repli = pas d'émoji |
| C2 | Rendu des émojis à l'export | `seguiemj.ttf` (Segoe UI Emoji) présent sur le PC [C] ; rendu couleur dans Chrome headless et dans le MP4 : **[T]** ; licence d'usage de la police Microsoft dans une vidéo : non vérifiée | — | — | Préférer un jeu local sous licence libre (Twemoji CC-BY 4.0 ou Noto Emoji OFL) : **téléchargement à autoriser** |
| D1 | SFX peu précis / répétitifs | VIDEO 16 : 8 sons, tous liés aux 4 zooms mots-clés (4 « swoosh », 4 « impact » = **le même fichier 4 fois**) ; **0 son** aux 4 entrées de scènes et aux révélations (cartes, rature, porte, anneau) [C] | `buildSfxEvents` ne connaît que zooms, effets, pages et coupes ; les scènes n'émettent aucun repère sonore [C] | élevée | Repères sonores émis par les scènes (entrée, chaque `itemTimes`, moment signature) ; choix par catégorie + rotation ; plafond par minute du profil |
| D2 | Licences SFX | 5 sons racine (`whoosh/impact/tick/riser/chime.wav`) : licence **inconnue** ; 24 sons Mixkit : licence « à confirmer sur mixkit.co » [C] (catalogue) | Provenance non documentée | élevée | Vous confirmez les licences ; rien n'est remplacé sans accord |
| E1 | Musique absente par défaut | `DEFAULT_SETTINGS.music.enabled = false`, `media = null` [C] ; VIDEO 16 n'avait de la musique que parce que je l'avais réglée | Réglage par défaut | élevée | Production = musique obligatoire : export bloqué (avec message) tant qu'aucune musique n'est choisie, sauf si le profil dit explicitement « sans musique » |
| E2 | Mixage : outils présents, contrôle absent | Ducking (`duckGain`, sur les intervalles de voix), fondus, baisse sur punchlines existent [C] ; normalisation −14 LUFS de **l'ensemble** [C] ; aucun contrôle du rapport voix/musique, aucune piste séparée exportée [C] | Pas de QC audio par piste | élevée | Contrôle qualité : mesurer voix seule, musique seule et mix ; export facultatif des pistes séparées (voix / musique / SFX en WAV) — coût de rendu [T] |
| E3 | Licences musique | 8 musiques Mixkit, licence « NON vérifiée » [C] | — | élevée | Vos fichiers + licences ; je n'invente aucun fichier |
| F1 | Prompt Motion : catalogue incomplet | 22 prompts archivés mot pour mot ; **10 fiches** seulement (`src/motion/references.ts`), prompts 11–22 sans fiche [C] | Travail du 18/10 limité aux 10 premiers | élevée | Fiches 11–22 + statut à 4 niveaux (voir § 4.3) |
| G1 | Correction du clic sur un mot non commitée | § 1 [C] | — | élevée | Commit (accord requis) |

### État Prompt Motion (distinction demandée)
| Élément | Statut réel |
|---|---|
| 22 prompts du document | **documentés** (archivés, empreintes SHA-256) ; « PROMPT MOTION(2).docx » **introuvable** — le fichier trouvé `Documents/PROMPT MOTION.docx` a la même empreinte MD5 que la copie archivée |
| Preset « Recette en étapes » (maison) | **intégré** à `/motion` ; exporté par script de test le 18/10 |
| Sting produit (d'après prompt 3) | **prototype intégré**, **validé en export** par le vrai worker (20/10) ; composition séparée, pas un insert de montage |
| Showreel en boucle (prompts 1/4/7) | **prototype**, exporté par l'application (20/10) ; défauts listés dans son rapport |
| Scènes signature (adaptation du prompt 2 en CSS 3D : mur de cartes, page profil, manifeste, chrono) | **intégrées au montage AutoEdit**, **validées en export une fois** (VIDEO 16, 22/10) ; **non commitées** ; textes propres à VIDEO 16 (paramétrables mais non génériques) |
| Prompts 5, 6, 8–22 | **référence seule** (objet conducteur, interface reconstruite, curseur, WebGL… absents) |

### Voice Studio
Raccourci `Desktop/VoiceStudio.lnk` → `C:\Users\PC\AppData\Local\Programs\VoiceStudio\VoiceStudio.exe` [C]. Application
installée hors dépôt, **non inspectée** : pertinence (voix off ?) [T].

---

## 4. Architecture persistante proposée

Principe : **le moteur reste commun ; tout ce qui est production, client et savoir-faire vit dans des fichiers texte
versionnés**, lisibles par n'importe quelle session Claude (ou un humain).

```
studio/                                     ← nouveau, versionné
  DR_STUDIO_VIDEO_SYSTEM.md                 ← POINT D'ENTRÉE : démarrer une mission, ordre de lecture, règles
  PROCEDURE-STANDARD.md                     ← brief → rushes → transcription → décisions → visuels → mix → rendu → QC → export
                                              (porte de validation à chaque étape, commandes exactes)
  prompts-motion/CATALOGUE.md (+ .json)     ← 22 prompts : usage, paramètres, dépendances, format/fps/durée,
                                              statut {documenté | prototype | intégré | validé-export}, lien vers le texte archivé
  clients/_MODELE/profil.json + LISEZMOI.md ← modèle VIERGE (aucun client fictif)
  clients/<client>/profil.json              ← un dossier par client ; references/ (liens, pas de vidéos lourdes)
  inventaire/INVENTAIRE-RESSOURCES.md       ← généré par script depuis asset-catalog.json + vérifs (polices, émojis,
                                              SFX, musiques, LUTs, Lottie, outils installés, licences)
  modeles/BRIEF.md, JOURNAL-DECISIONS.md, RAPPORT-QC.md
.claude/skills/                             ← skills de PRODUCTION (en plus des dotendi-* de développement)
  dr-diagnostic-rushes, dr-direction-artistique, dr-sous-titres, dr-montage-zooms,
  dr-motion-inserts, dr-son-musique, dr-controle-qualite, dr-export
workspace/productions/<AAAA-MM-JJ>-<client>-<sujet>/   ← NON versionné (vidéos clients)
  brief.md · journal-decisions.md · rapport-qc.md · reglages-appliques.json · exports/
```

### 4.1 Isolation entre clients
- Une production **référence un seul** `clients/<client>/profil.json` (chemin écrit dans `brief.md`).
- Le skill d'entrée impose : lire `DR_STUDIO_VIDEO_SYSTEM.md` → le profil désigné → **aucun autre dossier client**.
- Côté moteur : le profil est converti en `SettingsPatch` (mécanisme existant de `presets.ts`) appliqué sur
  `DEFAULT_SETTINGS`, jamais sur les réglages d'un autre projet → pas de fuite de réglages d'un client à l'autre.

### 4.2 Format de profil (modèle vierge — champs à fournir)
```jsonc
{
  "version": 1, "statut": "brouillon",            // "approuve" seulement après votre validation
  "client": { "nom": "", "slug": "", "secteur": "", "contact": "" },
  "identite": { "palette": { "fond": "", "texte": "", "accent": "", "secondaire": "" },
                "polices": { "titre": "", "texte": "", "accent": "" }, "logo": null },
  "sousTitres": { "style": "", "tailleMinPx": null, "motsParPage": null, "majuscules": null,
                  "couleurMotCle": "", "lumiere": "aucune|douce|forte", "position": null },
  "emojis": { "actives": false, "frequenceMaxParMinute": 0, "liste": {} },   // mot → émoji
  "camera": { "intensiteZoom": null, "accroche": "pousseeLente|statique", "alternanceSurCoupes": null },
  "inserts": { "promptsAutorises": [], "intensiteAnimation": "", "styleNotes": "" },
  "musique": { "obligatoire": true, "fichiers": [], "volume": null, "ducking": true, "fondus": [null, null] },
  "sfx": { "categoriesAutorisees": [], "maxParMinute": null, "volume": null },
  "transitionsEtEffets": { "autorises": [], "interdits": [] },
  "sortie": { "plateformes": [], "format": "vertical|carre|horizontal", "resolution": "", "fps": null, "lufs": -14 },
  "references": [], "interdits": [], "validation": { "exigences": [], "validePar": null }
}
```
Informations à me fournir par client : tout ce qui est vide ci-dessus. Pour DR STUDIO, une partie est connue
(bleu nuit `#0A1F44`, or `#E8C547`, Cinzel + Cormorant Garamond, monogramme or) mais **je ne créerai le profil
qu'en « brouillon »** tant que vous ne l'avez pas approuvé.

### 4.3 Bibliothèque Prompt Motion
Réutilise l'archive existante (`docs/motion-library/sources/document-prompt-motion/`, rien n'est déplacé). Ajout d'un
catalogue lisible avec, pour chaque prompt : idée illustrée, entrées, durée, fps, format, dépendances, adaptation
DOTENDI possible (CSS 3D / SVG / Remotion), statut à 4 niveaux, et lien vers les compositions existantes.

### 4.4 Claude Code et les autres environnements (« Claude Go »)
- **Confirmé** : Claude Code (cette session) lit le disque local, `CLAUDE.md` et `.claude/skills/` du projet.
- **Non confirmé / non configuré** : une conversation Claude séparée (application ou web) **n'a pas accès** à ce disque.
  Je n'ai trouvé aucune configuration partagée. Je ne sais pas précisément ce que désigne « Claude Go » ici : à préciser.
- **Méthode réaliste** : tout le système est en Markdown/JSON. Un script `npm run studio:paquet -- <client>`
  produirait un fichier unique `studio/paquets/<client>-contexte.md` (point d'entrée + procédure + skills de production
  + profil du client) à **joindre** à la conversation ou à ajouter aux connaissances d'un Projet Claude. Ce qui reste
  impossible dans cet autre environnement sans accès disque : lancer le moteur, mesurer, exporter.

---

## 5. Fichiers créés ou modifiés en phase 2 (proposition)

**Créés (documentation/outillage, sans risque pour le moteur)** : `studio/**` (§ 4), `.claude/skills/dr-*/SKILL.md`
(8), `scripts/studio-inventaire.mjs`, `scripts/studio-paquet.mjs`, `docs/motion-library` → **aucune modification**,
seulement référencé.

**Moteur (une correction = un test qui échoue d'abord)** :
| Fichier | Changement | Domaine |
|---|---|---|
| `src/editor/zoom.ts` | règle d'accroche, retours seulement sur coupe/fin de phrase, plafond de vitesse | remotion |
| `src/editor/camera.ts` | plafond de vitesse du recadrage (si confirmé nécessaire) | remotion |
| `src/editor/sfx.ts` + `src/editor/scenes.ts` | repères sonores émis par les scènes | audio + remotion |
| `src/editor/audio.ts`, `src/server/media.ts` | mesures QC voix/musique ; pistes séparées (option) | audio |
| `src/remotion/AutoEdit/EditorialCaption.tsx`, `Captions.tsx` | lumière, mot actif, sortie, émojis | remotion |
| `src/editor/captions.ts` | association mot → émoji avec plafond | remotion |
| `src/editor/types.ts`, `validate.ts`, `presets.ts` | réglages nouveaux + `music.required` ; `studio/profile` → `SettingsPatch` | coordinateur |
| `src/studio/profil.ts` (nouveau) | lecture + validation du profil, conversion en `SettingsPatch` | coordinateur |
| `src/server/pipeline.ts` | porte « musique obligatoire » avant export | coordinateur |
| `src/components/editor/*` | choix du profil client, avertissements QC | interface |
| `tests/editor/*.test.ts` | un test par correction | diagnostic |

---

## 6. Plan de correction (priorité · risque · dépendances)

| Ordre | Lot | Risque | Dépend de | Validation |
|---|---|---|---|---|
| 0 | Commit (ou mise de côté) du travail VIDEO 16 non commité | faible | **votre accord** | `git status` propre |
| 1 | Système persistant : point d'entrée, procédure, modèles, profil vierge, catalogue Prompt Motion, inventaire, skills de production | nul (texte) | — | relecture par vous |
| 2 | Zoom d'accroche (A1) | faible, local à `zoom.ts` | — | tests de vitesse + planche d'images + lecture à vitesse normale de l'aperçu (sans export) |
| 3 | Musique obligatoire + QC audio (E1, E2) | faible | vos musiques | export court réel + mesures LUFS voix/musique |
| 4 | SFX liés aux scènes (D1) | moyen (densité sonore) | licences confirmées | écoute + liste horodatée |
| 5 | Sous-titres premium (B1–B3) | moyen (jugement esthétique) | votre vidéo de référence désignée | images fixes comparées à la référence |
| 6 | Émojis (C1, C2) | moyen | accord de téléchargement d'un jeu sous licence | image extraite du MP4 final |
| 7 | Profils intégrés au moteur + sélection dans l'interface | moyen | lots 1, 3, 5, 6 | tests + parcours UI |
| 8 | Test de production complet sur votre nouvelle vidéo | — | tous | rapport QC |

Un seul rendu lourd à la fois ; pas d'export avant le lot 8 sauf extrait court explicitement annoncé.

---

## 7. Ressources que vous devez fournir
1. La **nouvelle vidéo brute** (je n'utiliserai pas l'ancien rush comme source).
2. Les **musiques** (+ licence ou provenance de chacune).
3. **Quelle vidéo de référence** pour les sous-titres « premium » (EXEMPLE, EXEMPLE 02 ou une autre ?).
4. **Quel export** montre le zoom d'ouverture qui vous gêne (VIDEO 16 ou un autre).
5. Confirmation des **licences** des SFX Mixkit et des 5 sons racine d'origine inconnue.
6. Accord pour télécharger un **jeu d'émojis** sous licence libre (Twemoji CC-BY 4.0 ou Noto Emoji OFL), quelques Mo.
7. Les **informations du profil** de chaque client (§ 4.2) ; validation du profil DR STUDIO.
8. Le fichier « **PROMPT MOTION(2).docx** » s'il diffère de `Documents/PROMPT MOTION.docx`.
9. Ce que vous appelez « **Claude Go** » et comment vous l'utilisez.

---

## 8. Démarrer un nouveau client dans une nouvelle session (cible après phase 2)
1. Ouvrir Claude Code dans `C:\Users\PC\DOTENDI` (CLAUDE.md pointe vers `studio/DR_STUDIO_VIDEO_SYSTEM.md`).
2. Copier `studio/clients/_MODELE/` vers `studio/clients/<slug>/`, remplir `profil.json`.
3. Écrire une seule phrase : « Nouvelle production pour `<slug>` : `<chemin de la vidéo>`, musique `<fichier>` ».
4. Claude lit le point d'entrée + le profil, crée `workspace/productions/<date>-<slug>-<sujet>/` avec brief,
   journal et QC, puis suit la procédure standard en s'arrêtant aux portes de validation.
Hors Claude Code : `npm run studio:paquet -- <slug>` puis joindre le fichier produit à la conversation.

---

## 9. Confirmé / supposé / à tester
**Confirmé** : état Git (§ 1) ; 431 tests verts ; correction Workspace non commitée ; 22 prompts archivés, 10 fiches ;
chorégraphie du zoom d'ouverture (mesures) ; absence de lumière, de mot actif et de sortie dans le style éditorial ;
absence d'émojis dans les sous-titres ; SFX uniquement liés aux zooms et répétés ; musique désactivée par défaut ;
ducking/fondus présents ; une seule piste audio mixée ; licences musique/SFX non vérifiées ; aucun concept de client.
**Supposé** : que le zoom mesuré soit celui qui vous gêne ; que des sous-titres plus lumineux soient « premium »
selon votre référence ; que Segoe UI Emoji s'affiche en couleur dans le rendu.
**À tester** : émojis dans Remotion et dans le MP4 ; export des pistes séparées (coût) ; lisibilité réelle sur
téléphone ; Voice Studio ; tout ce qui figure déjà en « non vérifié » dans `STABILITE-ET-CHECKLIST-2026-10-21.md`
(débruitage, étalonnage, vidéos > 3 min, lecture sur les réseaux sociaux).
