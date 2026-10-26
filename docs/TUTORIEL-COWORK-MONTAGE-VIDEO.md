# Tutoriel — monter une vidéo avec DOTENDI depuis Claude CoWork

Document créé le 26/10/2026. Il décrit l'usage **réel** du logiciel existant (`C:\Users\PC\DOTENDI`) piloté par Claude
CoWork. Il ne remplace ni `EDITEUR.md` ni `studio/PROCEDURE-STANDARD.md` : il les résume pour l'usage quotidien.
Chaque point est marqué **[code]** (lu dans le code), **[doc]** (affirmé par la documentation du projet) ou
**[à valider]** (pas encore prouvé : à constater au premier montage réel).

## 1. Ce dont CoWork a besoin
- Le PC allumé, l'application Claude ouverte et liée à la session (sinon Claude ne peut pas lancer le logiciel).
- Moins de mémoire utilisée : fermer CapCut et les gros programmes avant un montage (le rendu et Whisper consomment
  beaucoup, 7,9 Go de RAM au total). Le rendu dure environ 9 s par seconde de vidéo [doc].
- Une seule vidéo à la fois. Une seule tâche lourde à la fois (Whisper, visage, rendu) [code].

## 2. Comment me donner la vidéo
1. **Meilleure méthode :** donnez-moi le chemin Windows complet, par exemple
   `C:\Users\PC\Videos\ma-video.mp4`. Je ne déplace pas ce fichier : le logiciel en fait une copie dans
   `workspace\projects\<id>\source.mp4` et l'original reste intact [code].
2. Si le fichier est une pièce jointe du chat, il arrive dans l'environnement cloud, pas sur le PC : je devrai
   l'écrire dans un dossier connecté (aujourd'hui seul `C:\Users\PC\DOTENDI` l'est). Préférez le chemin Windows.
3. Dites-moi aussi : le but de la vidéo (message, public), la plateforme, la durée visée, les noms propres et mots
   techniques à reconnaître, si une musique doit être ajoutée (fichier + licence), et si la vidéo est pour DOTENDI ou
   pour un client DR STUDIO (un seul profil client par production [doc]).

## 3. Ce que je fais ensuite (workflow)
Le logiciel n'a pas de commande « une vidéo en entrée » : il expose une API locale sur `http://127.0.0.1:3000`
[code]. Je démarre le serveur (`npm.cmd run editor`) puis j'enchaîne :

| Étape | Appel (API existante) | Remarques |
|---|---|---|
| Import | `POST /api/editor/projects` (en-tête `x-file-name`) | copie la source, mesure la vidéo [code] |
| Silences | `POST /api/editor/projects/<id>/silences` | seuil enregistré dans les réglages [code] |
| Transcription | `POST .../transcribe` (`mode` rapide ou precis, `prompt` = noms propres) | Whisper local, lourd [code] |
| Visage | `POST .../face` | le suivi n'est utilisé que si `zoom.faceMode` = `auto` [doc] |
| Réglages | `GET` puis `PATCH /api/editor/projects/<id>` | styles de sous-titres, zooms, SFX, scènes, export [code] |
| Contrôle du plan | calcul du plan sans rendu (commande dans `studio/PROCEDURE-STANDARD.md`, étape 4) | durée, coupes, zooms, avertissements |
| Rendu | `POST .../render` avec `{"mode":"apercu"}` puis `{"mode":"final"}` | suivi par `GET /api/editor/jobs/<jobId>` [code] |

Le serveur modifie `tsconfig.json` et `next-env.d.ts` au démarrage (constaté le 25/10) : cela n'a pas d'incidence
sur le montage, mais à garder en tête avant un commit.

## 4. Relecture des sous-titres (obligatoire)
Whisper laisse passer des erreurs avec une confiance élevée [doc]. Avant l'export final :
1. Je vous donne la transcription complète avec les mots douteux (confiance < 0,6) signalés.
2. Vous me dites les corrections ; je les applique mot par mot (`PATCH .../transcript` avec l'identifiant du mot ;
   l'horodatage est conservé) [code].
3. Je ne présente jamais une transcription non relue comme exacte.

## 5. Où se trouve le résultat
- **Export final :** `C:\Users\PC\DOTENDI\workspace\exports\<nom>.mp4`. Le nom par défaut est `montage` ; si le fichier
  existe, le logiciel crée `montage (2).mp4`, etc. : **jamais d'écrasement** [code].
- **Plan de montage :** `<nom>.mp4.plan.json`, à côté du MP4 (scènes, zooms, SFX, coupes réellement rendus) [code].
- **Aperçu réduit :** dans `workspace\projects\<id>\renders\` [code].
- **Production client :** pour DR STUDIO, je règle `export.outputDir` sur le dossier `exports\` de la production
  (chemin absolu existant) et je nomme le fichier `<client>-<sujet>-v<N>` [doc].
- **Journal :** `workspace\projects\<id>\logs\projet.log` [doc].

## 6. Comment vérifier le résultat
**Je le fais (preuves chiffrées) :**
- Le résultat intégré du logiciel : dimensions, durée, audio, écart audio/vidéo (`verifyExport`) [code].
- `ffprobe` indépendant : codec, 1080×1920, 30 i/s, AAC, durée [doc].
- Sonie (LUFS) et crête (dBTP), détection d'écrans noirs et de décodage en erreur [doc].
- Une planche d'images (1 image/s) pour contrôler le cadrage, les sous-titres et l'habillage.
- Pour les SFX : `node --no-warnings scripts/studio-sfx-verif.ts <id> "<MP4>"` [doc].

**Vous le faites (je ne peux pas) :**
- Regarder la vidéo en entier à vitesse normale.
- Écouter le son : voix, musique, effets. Je ne peux pas écouter.
- Relire les sous-titres une dernière fois.

## 7. Limites connues (à ne pas oublier)
- Musique, B-roll, réduction de bruit, exports horizontal ou carré, vidéos de plus de 3 minutes : non prouvés par
  le test de bout en bout [doc].
- La voix off séparée n'existe pas : un projet = une seule source vidéo [doc].
- Le zoom « punchline » peut revenir en pleine phrase d'accroche : à contrôler à l'image près [doc].
- Les émojis ne sont pas encore rendus dans les sous-titres [doc].
- L'appel direct de l'API (hors interface web) n'a jamais été exécuté de bout en bout depuis CoWork : **[à valider]**
  au premier montage ; en cas d'échec, l'interface web `http://127.0.0.1:3000/editor` reste la solution de repli.
- Aucune validation humaine à l'écoute n'est faite par Claude.

## 8. Règles de sécurité
- Aucune suppression, aucun nettoyage, aucun `git reset`, aucun commit sans votre accord.
- Les originaux ne sont jamais modifiés ; les exports ne sont jamais écrasés.
- Les travaux du jour restent non commités : ne jamais lancer `git clean`, `git stash` ni `git checkout -- .`.
