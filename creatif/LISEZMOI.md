# creatif/ — socle des agents créatifs DOTENDI (phase 1)

Connaissances et règles des futurs agents `cr-*` (motion design publicitaire, affiches, avatar IA, vidéo produit IA,
storytelling). Proposition et phases : `docs/PROPOSITION-AGENTS-CREATIFS-2026-10-30.md`. Séparé du montage vidéo
(`dotendi-*`, `dr-*`, `studio/`).

```
creatif/
  bibliotheque/<catégorie>/<id>.md   fiches : en-tête « clé: valeur » entre deux « --- », puis le texte
  grilles/<format>.json              grilles QC pondérées (critères Notion, seuil 7 PROVISOIRE)
  acces.json                         catégories et statuts lisibles par chaque agent (refus par défaut)
src/creatif/                          schemas.ts, journal.ts, bibliotheque.ts, qc.ts
tests/creatif/                        tests unitaires (inclus dans npm test)
workspace/creatif/<dossier>/          sorties et journal.jsonl d'un dossier (hors Git)
```

## Fiche
Champs : `id` (= nom du fichier), `titre`, `type` (decision | principe | reference | prompt), `categorie` (= dossier),
`source` (URL, `notion:<id>` ou `interne`), `licence` (`inconnue` si non établie), `statut`
(a_etudier | teste | valide | rejete), `date_consultation`, `date_validation` (obligatoire pour teste et valide),
`tags: [a, b]`. Une fiche « valide » ou « teste » exige une licence connue. Ne jamais copier une œuvre protégée :
décrire, citer la source.

## Commandes
- `npm run creatif:biblio -- --verifier` : contrôle fiches, accès et grilles.
- `npm run creatif:biblio -- --agent cr-scenariste [--categorie strategie]` : ce qu'un agent a le droit de lire.

## Limites connues
- L'accès est filtré par le script de consultation ; un agent qui a l'outil Read peut lire le dépôt. Verrou dur
  (hook) à étudier.
- Seuils (QC 7/10, débit voix off 2,8 mots/s, 7 mots par ligne) et poids égaux des critères : provisoires, à mesurer
  sur de vraies productions.
