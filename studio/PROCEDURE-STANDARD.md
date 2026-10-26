# Procédure standard de production DR STUDIO

Neuf étapes, chacune avec ses **entrées**, **actions**, **sorties**, **critères de réussite** et **erreurs à éviter**.
On ne passe à l'étape suivante que si les critères sont remplis ; sinon on l'écrit dans le journal et on demande.
`<P>` = dossier de la production : `workspace/productions/<AAAA-MM-JJ>-<client>-<sujet>/`.
Commandes : bash (Git Bash) depuis `C:\Users\PC\DOTENDI`. Celles marquées ✓ ont été exécutées avec succès le 23/10/2026.

---

## 1. Brief client
- **Entrées** : demande du client, `studio/clients/<slug>/profil.json` (un seul), rushes, musique.
- **Actions** : copier `studio/modeles/BRIEF.md` vers `<P>/brief.md` et le remplir ; copier `JOURNAL-DECISIONS.md`
  et `RAPPORT-QC.md` dans `<P>/` (sans le préfixe `modeles/`). Valider le profil :
  `node --no-warnings scripts/studio-paquet.ts <slug>` ✓ (refuse un profil invalide ; le paquet produit peut être
  supprimé s'il ne sert pas).
- **Sorties** : `<P>/brief.md` complet, journal ouvert (entrée « 1. Brief »).
- **Critères** : message unique, public, action attendue, durée cible, plateforme et format connus ; musique fournie
  ou absence explicitement autorisée par le profil ; profil valide.
- **Erreurs** : démarrer sans profil ; remplir les manques du profil par des suppositions ; mélanger deux clients.

## 2. Analyse des rushes — skill `dr-diagnostic-rushes`
- **Entrées** : fichiers dans `<P>/rushes/`.
- **Actions** : pour chaque fichier :
  `ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels -of compact "<fichier>"` ✓ ;
  sonie de la voix :
  `ffmpeg -hide_banner -nostats -i "<fichier>" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True Peak"` ✓ ;
  planche (1 image/s) :
  `ffmpeg -hide_banner -loglevel error -i "<fichier>" -vf "fps=1,scale=216:-2,tile=8x3" -frames:v 1 "<P>/controle/rush-planche.png"` ✓
  puis regarder la planche (cadrage, visage, lumière, fond).
- **Sorties** : section « Rushes » du journal (format, durée, fps, rotation, son, défauts vus).
- **Critères** : chaque rush décrit par des mesures ; problèmes (son saturé, visage coupé, fps variable) signalés.
- **Erreurs** : utiliser un ancien rush de test comme source ; supposer 1080×1920/30 i/s sans mesurer.

## 3. Import, silences, transcription, visage
- **Entrées** : rush retenu ; noms propres et mots techniques du brief.
- **Actions** : `npm.cmd run editor` → http://127.0.0.1:3000/editor → importer le rush (le logiciel le copie dans
  `workspace/projects/<id>/`) ; noter l'`<id>` dans le brief. Puis, **une tâche à la fois** : détection des silences ;
  transcription (renseigner « Noms propres à reconnaître » ; mode Précis pour une livraison client) ; détection du
  visage, puis réglage `zoom.faceMode` = `auto` (sinon le visage détecté n'est pas utilisé).
- **Sorties** : transcription **relue mot à mot** (corrections dans l'éditeur), visage détecté (nombre d'images trouvées).
- **Critères** : aucune erreur de mot dans les sous-titres ; mots douteux listés dans le journal et confirmés par le client.
- **Erreurs** : laisser une transcription non relue ; lancer transcription et export en même temps.

## 4. Décisions de montage — skills `dr-direction-artistique`, `dr-montage-zooms`, `dr-sous-titres`
- **Entrées** : profil, brief, transcription, rush.
- **Première action, dès la transcription relue** : appliquer l'instruction
  `studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md` (segments horodatés, passages à animer ou non, prompt
  justifié par son texte, plan chronologique des inserts) → `<P>/selection-inserts.md`. Les réglages et coupes qui
  suivent tiennent compte des inserts prévus.
- **Actions** : traduire le profil en réglages (tableau du skill `dr-direction-artistique`) ; choisir les coupes
  (mode silences), l'accroche, les zooms, le style de sous-titres, les mots-clés. Contrôler le plan **sans rendu** ✓ :
  ```bash
  node --no-warnings --input-type=module -e "const {planForProject}=await import('./src/server/pipeline.ts');const {loadProject}=await import('./src/server/projects.ts');const p=await planForProject(await loadProject(process.argv[1]));console.log('duree',(p.durationInFrames/p.fps).toFixed(2),'s | coupes',p.cuts.removed.length,'| zooms',p.zooms.map(z=>z.kind+'@'+z.start.toFixed(2)).join(' '),'| scenes',p.scenes.map(s=>s.layout+'@'+s.start.toFixed(2)).join(' '),'| sfx',p.sfx.length,'| musique',p.music.enabled?p.music.media?.path:'AUCUNE');for(const w of p.warnings)console.log('avertissement:',w)" <id>
  ```
- **Sorties** : chaque décision dans le journal avec sa raison et le champ du profil qui la justifie.
- **Critères** : durée dans la cible ; aucun avertissement non traité ; accroche lisible dès la 1re seconde.
- **Erreurs** : un zoom qui revient en pleine phrase d'accroche (défaut connu du zoom « punchline », voir
  `dr-montage-zooms`) ; des réglages copiés d'une production d'un autre client.

## 5. Éléments visuels (inserts Prompt Motion) — skill `dr-motion-inserts`
- **Entrées** : `<P>/selection-inserts.md` (plan d'inserts de l'étape 4), `studio/prompts-motion/CATALOGUE.md`,
  `motion.promptsAutorises`.
- **Actions** : pour chaque insert du plan : adaptation (`<P>/inserts/INS-NN-prompt-adapte.md`, archive intacte) →
  scène du logiciel → bornes en mots → images fixes de contrôle (aperçu du lecteur, image par image). Sélection,
  adaptation et exécution restent distinctes (instruction de sélection, § 6).
- **Sorties** : liste des inserts dans le journal (mot de début, mot de fin, scène, prompt, ce qui est adapté/abandonné).
- **Critères** : chaque insert illustre une idée précise ; texte lisible ≥ 1 s ; couleurs et polices du profil.
- **Erreurs** : présenter un prompt « documenté » comme exécutable ; vidéo stock générique à la place d'un insert.

## 6. Son et mixage — skill `dr-son-musique`
- **Entrées** : musique dans `<P>/musique/` (avec sa licence), réglages `son` du profil.
- **Actions** : musique activée, volume, ducking, fondus ; SFX selon catégories et plafond du profil (rôles et niveaux :
  `public/assets/sfx-roles.json`, skill `dr-son-musique`) ; normalisation à `son.lufsCible`. Écouter l'aperçu aux
  moments forts. Après l'export : `node --no-warnings scripts/studio-sfx-verif.ts <id> "<MP4>"` ✓ (présence,
  synchronisation et niveau de chaque SFX, à partir du plan enregistré à côté du MP4).
- **Sorties** : réglages et sources (fichier, licence) dans le journal.
- **Critères** : voix toujours intelligible ; musique présente du début à la fin (sauf choix écrit) ; aucun SFX
  sur une syllabe importante ; licence connue pour chaque fichier.
- **Erreurs** : déclarer une musique « intégrée » sans l'avoir entendue dans l'aperçu ; inventer un fichier ; un même
  SFX répété à chaque mot-clé.

## 7. Rendu
- **Entrées** : plan validé (étape 4), dossier `<P>/exports/` existant.
- **Actions** : `export.outputDir` = chemin complet de `<P>/exports` (le logiciel exige un chemin absolu existant) ;
  nom de fichier `<client>-<sujet>-v<N>` ; lancer l'export final. Fermer les autres applications ; ne pas fermer le
  capot pendant l'export (veille constatée le 21/10).
- **Sorties** : MP4 dans `<P>/exports/` (le logiciel n'écrase jamais : `(2)`, `(3)`…), vérification intégrée.
- **Critères** : vérification intégrée sans problème (dimensions, durée, son).
- **Erreurs** : deux exports en parallèle ; exporter avant la relecture de la transcription.

## 8. Contrôle qualité — skill `dr-controle-qualite`
- **Entrées** : MP4 exporté, profil, brief, journal.
- **Actions** : remplir `<P>/rapport-qc.md` : mesures (ffprobe, sonie, planche, accroche 0–4 s image par image ✓ :
  `ffmpeg -hide_banner -loglevel error -ss 0 -t 4 -i "<mp4>" -vf "fps=10,scale=180:-2,tile=10x4" -frames:v 1 "<P>/controle/accroche.png"`),
  visionnage complet à vitesse normale, liste des critères du profil.
- **Sorties** : rapport QC daté ; verdict `validé` / `à corriger` / `bloqué`.
- **Critères** : tous les points obligatoires du rapport cochés avec une preuve.
- **Erreurs** : « validé » sans visionnage complet ; oublier `interdits` du profil.

## 9. Livraison et archivage
- **Actions** : renommer la version validée `<client>-<sujet>-FINAL.mp4` dans `<P>/exports/` ; dernière entrée du
  journal (version livrée, date, ce qui reste ouvert). Laisser les rushes et exports dans `<P>/` (hors Git).
  Améliorations du système (procédure, skill, profil) : les proposer, ne pas les appliquer en silence.
- **Critères** : `<P>/` contient brief, journal, rapport QC validé et le MP4 final.
