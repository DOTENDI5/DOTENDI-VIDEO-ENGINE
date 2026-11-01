# Bibliothèque Motion Design (pack « Motion Video Director » 3.5.2) — intégration DOTENDI (01/11/2026)

## 1. Inventaire et protection
| Élément du pack | Contenu vérifié | Où dans DOTENDI |
|---|---|---|
| 20 styles (`20-reference-motion-styles/motion-*`) | par style : `SKILL.md` (contrat, mouvement, paramètres, bon pour, à éviter, variations), `template.html` (canvas + JS, `renderFrame(t)`, paramètres par l'adresse), `render.py`, `preview.jpg` | copie identique : `workspace/bibliotheque-motion/original/` |
| Démonstrations | `PREVIEW-all-20-styles.mp4/.jpg`, `gallery.html`, `assets/*.gif/.jpg/.png` (visuels promotionnels de l'auteur) | **bibliothèque distincte** : listées comme « démonstration du pack », jamais comme rendu DOTENDI |
| Effets sonores | 55 fichiers, 8 catégories (Camera Shutters 3, Clicks 6, Data Collect 5, Gear 7, Money 4, Pop 6, Risers 5, Whooshes 19) | **49 déjà présents** dans DOTENDI (bibliothèque Superforce, octet pour octet) ; 6 nouveaux (4 Money, 2 Whooshes) ; licence **inconnue** pour les 55 |
| Skill « motion-video-director » | `SKILL.md`, guides `reference/`, scripts Python, gabarit de rendu | conservé dans la copie, lu en privé ; non installé comme skill |

- **Original intact** : `C:\Users\PC\Downloads\mvqgyq8m-6072f9d4 (1)` n'a pas été modifié ; la copie est vérifiée
  identique fichier par fichier (`workspace/bibliotheque-motion/original.sha256`, 197 empreintes SHA-256) et revérifiée
  après chaque campagne de rendus.
- **Licence** : licence commerciale **mono-utilisateur, sans diffusion** (LICENSE.md du pack ; le README des 20 styles
  annonce « free to share », la règle la plus stricte est appliquée). D'où : copie hors Git (`workspace/` est ignoré), fiches
  et catalogue générés hors Git, aucun fichier du pack dans le dépôt. Les vidéos produites restent utilisables
  commercialement selon cette licence.
- Aucun téléchargement, aucune installation (Python Playwright absent : le rendu utilise le Chromium déjà fourni avec Remotion).

## 2. Fiches de styles
`npm run motion:catalogue` lit le pack et écrit `workspace/bibliotheque-motion/catalogue.json` et
`workspace/bibliotheque-motion/fiches/<style>.md` (20 fiches) : caractéristiques, fichiers (+ SHA-256), animations,
paramètres configurables avec valeurs par défaut **lues dans le gabarit**, rôles des couleurs, typographies réellement
utilisées (sans / mono / serif), assets, effets sonores compatibles, adaptation à la direction artistique, contraintes
techniques, preview. Une section absente ou un fichier manquant arrête la génération : rien n'est complété au hasard.

Ce qui est une **suggestion DOTENDI** (et marqué comme tel) : la correspondance mouvement → catégorie de sons (mots-clés
de la section « Motion »), les règles de prudence (durée entre 0,5 et 2 fois la durée par défaut, 1 son / 1,5 s au plus).

Capacités communes vérifiées dans les 20 gabarits : formats libres (mise en page sur le petit côté), transparence,
rendu déterministe (aléatoire à graine fixe), 4 à 5 couleurs (`bg`, `c1`…`c4`), `text` / `sub`. **Aucun** gabarit
n'accepte d'image ou de vidéo : un média du client ne peut servir que de fond, sous le style rendu en transparence.

## 3. Cerveau indépendant `cr-motion-design`
Carte : `creatif/cerveaux/cr-motion-design.json`. Code : `src/motion-pack/` (catalogue, rendu, cerveau, contrôle).
- **Entrée** : brief, objectif, type de vidéo, style, direction artistique, couleurs (fond, principale, secondaire,
  accent, quatrième), typographie (police locale), durée, format (vertical 1080×1920, portrait 1080×1350, carré, paysage
  1920×1080), texte, sous-texte, médias (fond vidéo/image, musique de la bibliothèque), sons oui/non.
- **Sélection** (et rejet consigné avec sa raison) : couleurs seulement pour les rôles fournis et existants ; police
  chargée **sous le nom attendu par le gabarit** (Inter, Playfair Display) sans modifier le fichier ; emploi « mono »
  conservé ; médias hors projet écartés ; catégories de sons limitées à celles du mouvement du style (+ « Money » si le
  brief parle d'argent) ; sons placés sur les **pics de mouvement mesurés au rendu**, 4 au plus. Règles du pack appliquées :
  longueur du texte, fonds clairs et phrases longues déconseillés. Style ou texte absent → **besoin humain** (le cerveau ne
  rédige pas le texte ; il propose 3 styles d'après le brief).
- **Production** : rendu image par image du gabarit d'origine (Chromium de Remotion, accélération ANGLE mesurée 5× plus
  rapide), fond média superposé, mixage FFmpeg ; avec musique : −14 LUFS / −1,5 dBTP mesurés ; sons seuls : plafond de crête.
- **Indépendant et compatible n8n** : contrat `dotendi.tache/1` → `dotendi.resultat/1` ; appel direct
  `POST /api/cerveaux/cr-motion-design/executer` ; plan de mission `motion-design` exécuté par les workflows n8n existants
  sans modification (ou par l'orchestration locale, mêmes appels, quand n8n n'est pas lancé).

## 4. Interface `/motion-design`
Parcours : bibliothèque des 20 styles (preview marquée **« Démonstration du pack »**) → demande (brief, objectif, type,
direction artistique, couleurs par rôle avec la couleur du style par défaut, typographie, durée, format, fond média,
musique, sons) → **Soumettre à la production** (mission réelle) → suivi des étapes → vidéo marquée **« Animation générée
par DOTENDI »**, choix retenus/écartés, contrôle qualité, blocages de livraison → décision humaine (clé humaine requise,
jamais donnée à n8n).

## 5. Contrôle qualité et validation humaine
`cr-controle-creatif` (mode `motion-design`) refait les mesures sur le fichier exporté : brief (style, textes), technique
(ffprobe, gabarit chargé sans erreur, police chargée, crête), **direction artistique** (chaque couleur demandée présente
dans les images échantillonnées), lisibilité (règles du pack, contraste ≥ 3:1), rythme (part d'images en mouvement,
nombre et espacement des sons), ressources (gabarit identique au manifeste, sons présents, licences). Jamais « validé » :
au mieux « conforme » ; la porte « résultat » puis la porte « livraison » attendent un humain. Effets sonores ou musique
sans licence vérifiée → seule l'option « archiver sans livrer » est proposée.

## 6. Limites
- Effets sonores : autorisés par déclaration du propriétaire (01/11/2026), licence de chaque fichier **non vérifiée** ;
  voir docs/MUSIQUE-AUTORISATION-2026-11-01.md.
- Sons choisis par catégorie et calés sur le mouvement, **non écoutés** ; jugement esthétique non automatisé.
- Le cerveau est déterministe : il applique la demande, il ne réécrit pas un texte ni ne réinterprète une consigne libre ;
  une correction se fait en modifiant la demande.
- Médias : seulement en fond (aucun gabarit n'accepte d'image dans la composition) ; lisibilité mesurée pixel par pixel
  (contraste entre ce que dessine le style et le média dessous), pas par reconnaissance du texte.
- Textes fixes en anglais dans 6 gabarits (Split-Flap, Comic Book, Glassmorphism, Neo-Brutalism, Blueprint, Retro VHS) :
  non modifiables sans changer le gabarit, signalés par le cerveau.
- Typographie : 5 polices locales ; pas de police mono locale.
- Les « variations » du pack qui exigent de modifier le gabarit (ex. timings `FLICK`) ne sont pas proposées : les
  gabarits restent intacts.
