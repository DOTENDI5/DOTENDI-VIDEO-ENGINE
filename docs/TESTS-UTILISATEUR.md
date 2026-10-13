# Tests utilisateur — version 1.3 (14 octobre 2026)

Lancer l'éditeur : double-clic sur `Lancer-editeur.cmd` (ou `npm run editor`), puis
http://127.0.0.1:3000/editor. Utilisez de préférence votre vidéo réelle de **8 min 17 s**.

**Signaler un défaut** : noter le numéro du test, l'heure dans la vidéo (affichée sous le
lecteur : « Position : … »), ce que vous attendiez, ce que vous avez vu/entendu, et cliquer
**Journal technique** (copier les dernières lignes). Une capture d'écran aide beaucoup.

## Priorité 1 — lecture et synchronisation

| # | Scénario | Résultat attendu |
|---|---|---|
| 1 | Importer la vidéo de 8 min 17 s, *Détecter les silences*, lire 1 min depuis le **début** | Aucune phrase répétée, aucun retour en arrière ; le son suit les lèvres |
| 2 | Cliquer au **milieu** de la barre de lecture, lire 1 min | Idem |
| 3 | Cliquer près de la **fin**, lire jusqu'au bout | La lecture s'arrête sur la dernière image, sans répétition |
| 4 | Écouter 5 coupes successives (endroits où un silence a été retiré) | Pas de mot coupé en deux ; une très courte attente à une coupe est possible dans l'aperçu (pas dans l'export) |
| 5 | Transcrire (mode Rapide), activer les sous-titres, lire 1 min | Les mots s'affichent au moment où ils sont prononcés, y compris juste après une coupe |

## Priorité 2 — transcription

| # | Scénario | Résultat attendu |
|---|---|---|
| 6 | Noter la durée estimée affichée, lancer la transcription Rapide, noter la durée réelle (onglet Tâches) | Durée réelle proche de l'estimation ; progression en % visible ; *Annuler* arrête la tâche |
| 7 | Relire la transcription Rapide | Qualité française acceptable ; noter les mots faux (noms propres surtout) |
| 8 | Changer la police, les couleurs, un zoom, le thème | **Aucune** transcription ne se relance (onglet Tâches inchangé) |
| 9 | Corriger un mot, puis cliquer « Retranscrire (forcer le recalcul) » | Une confirmation demande si les corrections peuvent être remplacées ; « Annuler » garde la correction |

## Priorité 3 — audio

| # | Scénario | Résultat attendu |
|---|---|---|
| 10 | Audio → Réduction du bruit **Forte** → *Préparer l'aperçu traité*, écouter, puis **Désactivée** | Bruit de fond nettement réduit ; voix compréhensible ; « Désactivée » rend le son d'origine immédiatement |
| 11 | Audio → choisir une des 8 musiques DR STUDIO (bibliothèque) → *Suggérer un volume mesuré* → *Appliquer* | Une explication chiffrée s'affiche ; la musique reste nettement sous la voix |
| 12 | Régler fondus d'entrée/sortie et ducking, écouter le début, une phrase, la fin | Fondus audibles, musique qui baisse pendant la voix |
| 13 | *Retirer du montage* | La musique disparaît du montage mais reste dans la liste |

## Priorité 4 — visuel et export

| # | Scénario | Résultat attendu |
|---|---|---|
| 14 | Parcourir les onglets | Bleu nuit et jaune, aucun rose dans l'interface ; boutons verts/bleus/rouges selon leur rôle |
| 15 | Zooms, transitions, SFX (onglets Zooms et Audio) sur 30 s | Mouvements doux, sons au bon moment |
| 16 | Onglet Assistant | Le texte explique ce qu'il analyse ; *Accepter* ajoute vraiment le son (visible dans Audio) |
| 17 | Export → format 9:16, *Exporter le MP4 final* ; puis 16:9 et 1:1 | Le contrôle automatique affiche ✔ ; ouvrir chaque MP4 dans le lecteur Windows : image, son et sous-titres corrects |
| 18 | Sous-titres → police **Anton** (ou Cinzel, Caveat…), marquée « (assets : …) » dans le menu ; lire puis exporter | La police s'affiche dans l'aperçu et dans le MP4 (déjà vérifié sur un aperçu de 24 s) |
| 19 | Ouvrir un ancien projet (créé avant le 12/10) | Mot surligné, barre de progression et logo en **jaune**, plus en rose |
| 20 | Créer un **nouveau** projet et lancer tout de suite un *Aperçu rapide* | Le rendu se termine et le fichier apparaît (ce premier aperçu échouait avant cette nuit) |

## Ce qui n'a pas pu être vérifié par l'agent cette nuit
- L'**écoute** réelle (réduction de bruit, musique, fondus) : seules des mesures chiffrées ont été faites.
- La vidéo réelle de 8 min 17 s n'a pas été trouvée sur le PC : la lecture a été validée sur une
  vidéo de test synthétique de même durée et même nombre de coupes.
- Musiques, SFX, B-rolls et polices de `C:\DR_STUDIO_PUB\assets` sont intégrés ; un aperçu réel avec
  Anton + une musique Mixkit a été rendu (dossier `renders\` du projet « VIDEO 10 »), mais pas écouté.
- Licences Mixkit non vérifiées (aucun fichier de licence fourni).
