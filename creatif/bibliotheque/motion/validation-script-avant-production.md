---
id: validation-script-avant-production
titre: Script et concept validés avant production
type: decision
categorie: motion
source: notion:40847fe13bb88177800beb253275f624
licence: interne DOTENDI
statut: valide
date_consultation: 2026-10-30
date_validation: 2026-10-29
tags: [workflow, validation]
---
# Validation obligatoire avant production

La production motion ne démarre qu'après approbation explicite et traçable du script et du concept par le client.
Toute modification après validation peut changer périmètre, délai et prix et doit être réévaluée. Le nombre de séries
de corrections incluses (1 dans le cahier motion, 2 dans le contrat standard) n'est pas harmonisé : ne pas le coder en dur.

## Application
- Journal : étape « script » au statut `a_valider` tant que la validation client n'est pas enregistrée.
