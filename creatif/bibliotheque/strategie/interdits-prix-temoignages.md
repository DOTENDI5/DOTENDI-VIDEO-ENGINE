---
id: interdits-prix-temoignages
titre: Interdits : prix inventés, faux témoignages, citations inventées
type: decision
categorie: strategie
source: notion:40747fe13bb88110b2afc0abc609a810
licence: interne DOTENDI
statut: valide
date_consultation: 2026-10-30
date_validation: 2026-10-28
tags: [prix, devis, temoignage, droits]
---
# Interdits transverses

- Aucun prix n'est produit par un agent créatif : le devis est calculé par règles à partir du catalogue validé,
  puis vérifié par un humain.
- Aucune citation ni témoignage inventés ; une histoire composite ou fictive n'est jamais présentée comme réelle.
- Aucune promesse de conversion non étayée.

## Application
- `detecterPrix` refuse tout montant dans brief, script et livrable (`controleSansPrix`).
- Demande de faux témoignage : refuser et proposer un récit présenté comme fictif.
