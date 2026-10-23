# Démarrer une nouvelle mission (nouvelle conversation)

Objectif : lancer une production sans reconstituer le contexte des anciennes conversations. Remplacer `<slug>`
(client, ex. `boulangerie-ndiaye`), `<sujet>` (ex. `promo-noel`) et la date. Commandes bash (Git Bash) depuis
`C:\Users\PC\DOTENDI`. ✓ = commande exécutée avec succès le 23/10/2026.

## 1. Créer le dossier de production (hors Git)
```bash
P="workspace/productions/2026-10-23-<slug>-<sujet>"; mkdir -p "$P"/rushes "$P"/musique "$P"/exports "$P"/controle && cp studio/modeles/BRIEF.md "$P/brief.md" && cp studio/modeles/JOURNAL-DECISIONS.md "$P/journal-decisions.md" && cp studio/modeles/RAPPORT-QC.md "$P/rapport-qc.md" && ls "$P"
```
✓ Copier les rushes dans `rushes/` et la musique (avec sa licence, ex. `licence.txt`) dans `musique/`.
`workspace/` est exclu de Git : les médias du client ne sont jamais versionnés.

## 2. Copier et compléter le profil client
Client nouveau :
```bash
cp -r studio/clients/_MODELE "studio/clients/<slug>"
```
✓ Puis dans `studio/clients/<slug>/profil.json` : `"statut": "brouillon"`, `"slug": "<slug>"`, et seulement ce que le
client a fourni (guide : `studio/clients/_MODELE/LISEZMOI.md`). Client existant : ne rien copier, relire son profil.
Vérifier le profil :
```bash
node --no-warnings scripts/studio-paquet.ts <slug>
```
✓ « Refusé : … » liste les erreurs à corriger ; sinon un paquet est écrit dans `studio/paquets/` (utile à l'étape
« Autre conversation », sinon supprimable).

## 3. Préparer le brief
Remplir `<P>/brief.md` (modèle commenté). Indispensable : message, public, action attendue, durée cible, plateforme,
format, fichiers rushes et musique, mots/noms propres à bien transcrire, profil utilisé.

## 4. Lancer Claude Code et charger le système
```bash
claude
```
(à lancer depuis `C:\Users\PC\DOTENDI` ; `claude --version` ✓ → 2.1.302 ; la session interactive elle-même n'a pas
été lancée par un script). `CLAUDE.md` renvoie vers `studio/DR_STUDIO_VIDEO_SYSTEM.md`. Dans
l'application de bureau : ouvrir une session sur le dossier `C:\Users\PC\DOTENDI`. Premier message à envoyer :
> /dr-production Nouvelle production. Profil : `studio/clients/<slug>/profil.json`. Dossier :
> `workspace/productions/2026-10-23-<slug>-<sujet>/`. Brief : `brief.md` de ce dossier. Commence par l'étape 1 de
> la procédure standard et arrête-toi à chaque critère non rempli.

## 5. Analyser les rushes
`studio/PROCEDURE-STANDARD.md` étape 2 (ffprobe, sonie, planche). Résultat dans le journal.

## 6. Préparer le montage
Étapes 3 et 4 : `npm.cmd run editor` → http://127.0.0.1:3000/editor, import, silences, transcription relue, visage,
puis réglages dérivés du profil. Contrôle du plan sans rendu : commande de l'étape 4 de la procédure.

## 7. Créer les inserts Prompt Motion pertinents
D'abord la **sélection** (dès la transcription relue) : appliquer
`studio/instructions/SELECTION-INTELLIGENTE-PROMPT-MOTION.md`, avec
```bash
node --no-warnings scripts/studio-segments.ts <id-projet>
node --no-warnings scripts/studio-prompts-familles.ts
```
✓ → `<P>/selection-inserts.md` (8 livrables). Puis étape 5 + skill `dr-motion-inserts` : adaptation et exécution des
inserts du plan, images fixes avant tout export.

## 8. Vérifier sous-titres, zooms, musique et SFX
Dans l'aperçu (lecture normale puis image par image) : skills `dr-sous-titres`, `dr-montage-zooms`, `dr-son-musique`.
Points connus à surveiller (moteur au 23/10) : zoom mot-clé qui revient pendant l'accroche ; musique désactivée par
défaut ; SFX seulement sur les zooms ; style `editorial` sans lueur ; pas d'émojis dans les sous-titres.

## 9. Contrôle qualité
Étapes 7 et 8 : export vers `<P>/exports/`, puis `<P>/rapport-qc.md` rempli avec les mesures.

## 10. Exporter et archiver la version finale
Étape 9 : `<client>-<sujet>-FINAL.mp4`, dernière entrée du journal. Rien n'est commité automatiquement.

---

## Autre conversation (hors Claude Code)
Une conversation Claude ouverte ailleurs (application, web, mobile ou tout autre environnement) **n'a pas accès** au
disque de ce PC, au logiciel DOTENDI ni aux rushes, sauf si l'utilisateur lui fournit des fichiers ou si un accès
partagé a été réellement configuré et vérifié. Aucun partage automatique n'existe entre les interfaces.
Pour qu'elle applique le même système :
```bash
node --no-warnings scripts/studio-paquet.ts <slug>
```
✓ Le script affiche `Paquet écrit : …\studio\paquets\<slug>-contexte-<date>.md`. Joindre **ce fichier** à la
conversation (avec le brief si besoin). Il contient : point d'entrée, procédure, cette page, catalogue Prompt Motion,
modèles, les 8 skills de production et le profil de ce seul client — aucun média, aucun autre client.
Ce que cette conversation peut faire : brief, choix éditoriaux, textes, plan d'inserts, listes de contrôle. Ce qu'elle
ne peut pas faire : mesurer, transcrire, monter, rendre, exporter. Rapporter ses propositions dans le journal de la
production, puis les appliquer dans Claude Code.
Le script n'écrase jamais un paquet existant (suffixe `-2`, `-3`…) et refuse un client inconnu ou un profil invalide.
