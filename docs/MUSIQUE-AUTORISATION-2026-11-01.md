# Musiques de la bibliothèque : autorisation du propriétaire (01/11/2026)

**Décision** : la note de validation du propriétaire du projet DOTENDI est approuvée ; les 8 morceaux présents dans
`public/assets/music/dr-studio/` peuvent être utilisés dans les productions et montages DOTENDI, livraison comprise.

**Ce que cette décision n'est pas** : une vérification juridique. Les licences restent « documentées d'après le nom du
fichier (Mixkit) », `verified` reste `false`, et tous les affichages disent « autorisée par le propriétaire · licence non
vérifiée juridiquement ».

## Trois états, jamais confondus (`src/library/musique.ts`)
| État | Condition | Effet |
|---|---|---|
| `verifiee` | `verified: true` + nom et adresse de licence saisis | utilisable, livrable |
| `autorisee_proprietaire` | `autorisationProprietaire` saisi (qui, quand, portée, note) | utilisable, livrable, **signalé** dans les rapports |
| `non_autorisee` | ni l'un ni l'autre | utilisable en brouillon, livraison bloquée |

L'autorisation est enregistrée par morceau dans `public/assets/asset-metadata.json` : un morceau ajouté plus tard n'est
**pas** autorisé automatiquement. Enregistrer une fiche depuis la page Bibliothèque ne l'efface pas.

## Ce qui a changé
- Export des presets (`src/server/motion-export.ts`) : la musique autorisée ne bloque plus la livraison ; le rapport
  `.controle.json` garde `droitsMusique` (statut + libellé).
- Contrôle Motion Design (`src/motion-pack/controle.ts`) : nouveau contrôle `ressources-musique` ; blocage seulement si la
  musique n'est ni vérifiée ni autorisée.
- Cerveau Motion Design : musique « automatique » (média `{ type: "musique", chemin: "auto" }`), choisie parmi les
  morceaux utilisables, raison consignée.
- Montage (AutoEdit, `Panels.tsx`) : les 8 morceaux sont dans le menu principal « Fichier » de la musique de fond, avec
  leur statut de droits ; bouton **« Choisir automatiquement »** (même fonction de choix) ; la sélection manuelle
  existante (« Utiliser ce morceau ») est conservée.
- Interface Motion Design : option « Automatique » et libellé des droits.
- Avertissement du preset recette : le statut de droits est à vérifier, l'autorisation n'étant pas une vérification juridique.

## Inchangé
Moteur de montage (mixage, volume, fondus, ducking, creux sur punchlines, normalisation), effets sonores et leurs
catégories (116 au catalogue ; leurs droits : voir la section « Effets sonores » ci-dessous),
gabarits du pack Motion Design, workflows n8n.

## Choix automatique
Parmi les morceaux utilisables et sans erreur d'analyse : d'abord les mots du brief retrouvés dans l'ambiance, les
mots-clés ou le nom ; puis un morceau assez long pour couvrir la vidéo (sinon boucle) ; puis un choix stable propre à la
production (varie d'une production à l'autre). Aujourd'hui aucune ambiance n'est renseignée pour ces 8 morceaux : le choix
se fait donc sur la durée et la variation, pas sur le sens du brief.

## Effets sonores : déclaration du propriétaire (01/11/2026)
Le propriétaire déclare que les effets sonores ont été téléchargés depuis des sources gratuites sous licence libre. Cette
déclaration est enregistrée comme `autorisationProprietaire` (même état « autorisée par le propriétaire · licence non
vérifiée juridiquement » que la musique) :
- 111 effets du catalogue rangés par source : `assets/sound-effects/superforce/` (87) et `assets/sound-effects/dr-studio/` (24) ;
- les 55 effets du pack Motion Design : 49 identiques à Superforce (couverts par leur fiche), 6 absents du catalogue
  (4 « Money », 2 « Whooshes ») enregistrés dans `workspace/bibliotheque-motion/autorisations-sfx.json` par empreinte SHA-1.

- les 5 effets à la racine (`chime`, `impact`, `riser`, `tick`, `whoosh` .wav) : origine non documentée dans le dépôt
  (commit 55dede7), inclus sur confirmation du propriétaire qu'ils proviennent des mêmes sources.

Total : les 116 effets du catalogue et les 55 du pack.

Le contrôle Motion Design vérifie désormais les droits **son par son** (`ressources-sons-droits`) ; la livraison n'est plus
bloquée par des sons couverts. « Gratuit » ne garantit pas l'absence de conditions (attribution, usage commercial) : ces
conditions n'ont pas été contrôlées.
