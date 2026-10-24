# Profil client — mode d'emploi du modèle

Un profil décrit **les règles artistiques et techniques d'un client**. Il ne contient **aucun média** (ni rush, ni
musique, ni logo en fichier, ni chemin de fichier) : le validateur refuse toute extension audio/vidéo et tout chemin
absolu. Les médias d'une production vont dans `workspace/productions/<production>/` (hors Git).

## Créer un profil
1. Copier ce dossier : `studio/clients/_MODELE/` → `studio/clients/<slug>/` (slug : minuscules, chiffres, `-`, `_`).
2. Dans `profil.json` : `"statut": "brouillon"` et `client.slug` = nom exact du dossier.
3. Remplir ce que le client a réellement fourni. **Laisser vide plutôt qu'inventer.**
4. Vérifier : `node --no-warnings scripts/studio-paquet.ts <slug>` (refuse un profil invalide, affiche les erreurs).
5. Passer à `"approuve"` **seulement** après accord écrit du client : renseigner `validation.approuvePar` et
   `validation.dateApprobation` (AAAA-MM-JJ) — sinon le validateur refuse.

## Champs
| Champ | Contenu attendu | Effet en production |
|---|---|---|
| `statut` | `modele` (réservé à `_MODELE`), `brouillon`, `approuve` | Un brouillon s'utilise, mais chaque décision tirée d'un champ vide est notée « à confirmer » dans le journal |
| `client` | nom, slug, secteur, langue, contact | Identité ; `slug` = dossier |
| `objectif` | message unique, public cible, action attendue (appel, visite, achat…), ton, durée cible (s) | Guide les coupes, l'accroche et la fin |
| `identite.palette` | 4 couleurs `#RRGGBB` : fond, texte, accent, secondaire | Thème, scènes, mot clé |
| `identite.polices` | familles exactes (titre, texte, accent) | Doivent exister dans `studio/inventaire/INVENTAIRE-RESSOURCES.md` ; sinon signaler, ne pas substituer en silence |
| `identite.logo` | nom de l'asset du catalogue ou description | Jamais un chemin |
| `identite.referencesArtistiques` | descriptions ou liens publics de vidéos de référence | Pas de fichiers |
| `sousTitres.style` | un style du moteur : `simple`, `motParMot`, `karaoke`, `motsCles`, `bandeau`, `anime`, `createur`, `editorial` | Réglage `captions.style` |
| `sousTitres.motsParPage`, `majuscules`, `tailleMinPx`, `positionY` (0,1–0,9) | lisibilité | `captions.*` |
| `sousTitres.couleurMotCle`, `motsCles`, `lumiere` | mise en valeur ; `lumiere` = `aucune`/`douce`/`forte` | `captions.keywordColor`, `captions.keywords` ; `lumiere` → `captions.glow`/`gloss` (≈ 0 / 0,2 / 0,55), **ignorés par le style `editorial`** au 23/10 |
| `camera.intensiteZoom` | `aucune`, `douce`, `moyenne`, `forte` | `zoom.intensity` (voir dr-montage-zooms) |
| `camera.accroche` | `statique`, `pousseeLente`, `punch` | Comportement souhaité sur la 1re phrase (règle d'accroche du moteur à venir ; aujourd'hui appliquée à la main) |
| `camera.alternanceSurCoupes`, `transitions` | rythme des plans | `zoom.alternateOnCuts`, `zoom.cutTransition` |
| `emojis` | `actives`, `maxParMinute` (0–6), `correspondances` mot → émoji, `interdits` | **Pas encore rendu dans les sous-titres** (voir dr-sous-titres) |
| `motion.promptsAutorises` | identifiants `pm-01` … `pm-22` du catalogue | Seuls ces prompts servent aux inserts |
| `motion.intensite`, `notesDeStyle` | `sobre`/`moyenne`/`forte`, consignes | Direction des inserts |
| `son.musique` | `obligatoire` (true par défaut), ambiance, volume 0–1, ducking, fondus (s) | Musique : fichier fourni par production, jamais dans le profil |
| `son.sfx` | activés, catégories autorisées, max/minute, volume | `sfx.*` |
| `son.lufsCible` | −24 à −9 (réseaux sociaux : −14) | `audio.targetLufs` |
| `export` | plateformes, `vertical`/`carre`/`horizontal`, `1080x1920`, fps, durée max | Contrôle qualité final |
| `interdits` | ce que le client refuse (couleurs, mots, effets, musiques…) | Vérifié au contrôle qualité |
| `validation.criteres` | critères d'acceptation du client | Rapport QC |

## Erreurs à éviter
- Copier le profil d'un autre client et oublier de changer `slug` : refusé (slug ≠ dossier).
- Mettre un rush, une musique ou un logo en fichier dans ce dossier : non lu, non versionné (règle `.gitignore`), et
  jamais inclus dans un paquet.
- Marquer `approuve` sans accord écrit du client.
