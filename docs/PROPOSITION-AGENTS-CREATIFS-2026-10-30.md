# Agents créatifs DOTENDI — diagnostic et proposition d'architecture (30/10/2026)

Statut : **proposition, rien n'est installé ni modifié**. Seul ce document a été créé. Toute étape ci-dessous
attend l'accord du fondateur.

Sources lues : dépôt DOTENDI (branche `perf/video-rendu-media`), Notion « Projet Agents IA Marketing »,
« Motion design — cahier des charges et communication marketing » (lu en entier), « Bibliothèque des cerveaux
créatifs », `Documents/CAHIER_DES_CHARGES_DOTENDI_FACECAM.md` (début), dépôt Everything Claude Code
(`affaan-m/ECC`, MIT, arborescence complète + 20 fichiers lus).

---

## 1. Diagnostic

### 1.1 Ce qui existe (vérifié dans le dépôt)

| Élément | Constat |
|---|---|
| Moteur | Next 16.3.3, React 19, Remotion 4.0.526, FFmpeg, whisper.cpp, zod 4.5.4. Tout local. |
| Agents Claude Code | 7 agents `dotendi-*` : ils **maintiennent le logiciel de montage** (code), pas la création publicitaire. Carte de propriété des fichiers et format mission/rapport dans `docs/AGENT_ARCHITECTURE.md` et le skill `dotendi-commun` — solides, réutilisables. |
| Skills | 7 `dotendi-*` (code), 14 `dr-*` (production de montage client), 9 `ext-*` (motion, composition, couleur, son, boucle de revue visuelle — déjà importés et cadrés par `dr-skills-externes`), 12 skills Remotion officiels (`.agents/skills`). |
| Motion design | `src/motion/` : schéma `MotionParams v1` validé strictement (contraste ≥ 4,5:1, polices locales), 10 fiches de références, **1 seul preset exécutable** (`recette-etapes`), composition `MotionPreset`, page `/motion`. Les prompts originaux des 10 références sont **manquants**. |
| Tests | `node --test` (≈ 40 fichiers), `typecheck`, `lint`, e2e avec rendu MP4 réel. Aucun test de comportement d'agent. |
| Journalisation | Journal de décisions Markdown par production (`studio/modeles/JOURNAL-DECISIONS.md`) ; pas de journal structuré machine. |

### 1.2 Décisions confirmées (Notion)

- Périmètre créatif prioritaire : motion design pub, affiches, avatar IA court, vidéo produit IA, storytelling. Montage avancé reporté.
- Le service vendu est une **publicité au service d'un objectif marketing**, pas une animation.
- Motion : tarif à la seconde livrée, 2 tarifs de base (avec/sans voix off), 3 niveaux de complexité (5 critères), options facturées à part ; ≈ 35 catégories chiffrées (700–2 500 FCFA/s) ; option « Autre » → jamais de prix ferme automatique.
- Script et concept validés explicitement avant production ; acompte 50 % ; aperçu protégé ; aucune validation présumée.
- Affiches : objectif avant la demande, 2 parcours (modèle DOTENDI / référence client), option analyse à 1 000 FCFA avec accord préalable.
- Règles transverses : ne jamais inventer prix, citation, témoignage ; distinguer fait / hypothèse / manquant ; validation humaine avant tout engagement.
- Budget outils : **0 FCFA**. Claude API non connectée dans n8n (décision de prudence).

### 1.3 Hypothèses (non vérifiées)

- Architecture cible à 9 agents (deux versions dans Notion : 9 « cerveaux » et 6 agents créatifs) — Notion la qualifie elle‑même de « cible progressive ».
- ≈ 20 banques de modèles/prompts motion : non inventoriées.
- Outils vidéo IA (Higgsfield, nom « Genjutsu » à confirmer ; HeyGen ; ElevenLabs) : non testés, payants.
- Temps de production observé 2–4 h pour une pub avec brief complet : déclaratif.

### 1.4 Lacunes et contradictions à trancher

1. **Priorité** : Notion (§4 « ne pas dévier du chantier n8n ») place les agents créatifs **après** le workflow qualification → devis. Ta demande actuelle les place maintenant. Une seule des deux doit être le chantier actif.
2. **Budget 0 FCFA vs avatar / vidéo produit IA** : ces agents peuvent produire scripts, découpages et prompts, mais leurs résultats ne sont **pas testables** sans outil de génération (payant). Seul le motion design est réalisable localement (Remotion).
3. **Où tournent les agents** : sous-agents Claude Code (assistance interactive, ce dépôt) ou agents de production (n8n + API, payant) ? Les deux n'ont pas les mêmes tests ni les mêmes coûts.
4. **Corrections incluses** : 1 série (cahier motion) vs 2 séries (contrat standard) — non harmonisé.
5. **Bibliothèque** : la structure `DOTENDI_CREATIVE_BRAIN/` existe sur le papier, pas sur disque ; aucune fiche annotée, aucune grille QC exploitable.
6. **Droits** : image, voix, avatars au Burkina Faso — à faire vérifier par un professionnel avant de vendre.
7. `CLAUDE.md` décrit le projet comme « logiciel local de montage vidéo » : il faudra l'étendre (fichier existant → accord requis).

---

## 2. Proposition d'architecture

Principe : **une tranche verticale qui fonctionne de bout en bout** (motion design typographique 15 s, la seule
réalisable gratuitement en local), puis extension. Pas neuf agents d'un coup.

### 2.1 Emplacement (recommandé : dans ce dépôt, zone isolée)

Raison : réutiliser le moteur `src/motion/` + `MotionPreset` déjà validé. Isolation par dossier et préfixe `cr-`
pour ne rien mélanger avec le montage (`dotendi-*`, `dr-*`).

```
creatif/                         connaissances et règles (texte, versionné)
  bibliotheque/                  fiches Markdown + frontmatter YAML (taxonomie Notion, sous-ensemble)
    02_motion/ 03_affiches/ 04_camera/ 05_avatars/ 06_storytelling/ 01_strategie/
  grilles/                       grilles QC pondérées : motion.json, affiche.json, avatar.json, video-produit.json
  acces.json                     catégories de la bibliothèque autorisées par agent
src/creatif/                     code (TypeScript, aucune nouvelle dépendance : zod déjà présent)
  schemas.ts                     Brief, Script, PlanMotion, FicheReference, RapportQC, EntreeJournal
  bibliotheque.ts                index, recherche, filtrage par acces.json
  qc.ts                          contrôles déterministes
  journal.ts                     journal JSONL + codes d'erreur
.claude/agents/cr-*.md           agents
.claude/skills/cr-*/SKILL.md     compétences partagées
tests/creatif/                   tests unitaires + scénarios de comportement
workspace/creatif/<dossier>/     sorties et journaux par dossier (hors Git, comme workspace/productions)
```

### 2.2 Agents — par phase

| Phase | Agent | Rôle (cahier Notion) | Outils | Sortie |
|---|---|---|---|---|
| 2 | `cr-stratege` | Directeur stratégie créative : objectif, cible, tension, promesse, preuve, objection, CTA ; faits / hypothèses / manquants | Read, Grep, Glob, Bash (script bibliothèque) | `brief.json` (schéma Brief) |
| 2 | `cr-scenariste` | Concepteur-rédacteur : hook, script, intentions de voix off phrase par phrase, CTA | idem + Write (dossier seulement) | `script.json` |
| 2 | `cr-controle-creatif` | Analyste de scripts + contrôleur qualité : note selon grille, corrections hiérarchisées, **ne valide jamais seul** | Read, Grep, Glob, Bash — lecture seule | `rapport-qc.json` |
| 3 | `cr-directeur-motion` | Grammaire d'animation, timing, easing → `MotionParams` pour le moteur existant | + Write | `plan-motion.json` → rendu local |
| 4 | `cr-directeur-artistique` | Affiches : concept, palette, typo, hiérarchie, mobile | à définir selon outil retenu | spec affiche |
| 5 | `cr-realisateur-ia`, `cr-avatar` | Découpage, cadrages, mouvements caméra, prompts par modèle ; avatar et storytelling | **bloqué** tant qu'aucun outil n'est choisi/financé | shot list, prompts |

Séparation volontaire **générateur / évaluateur** : celui qui écrit ne note jamais son propre travail.
Bibliothécaire : pas un agent au départ — un script d'index + des tests suffisent.
Limite Claude Code (vérifiée en 10/2026, `AGENT_ARCHITECTURE.md`) : un sous-agent ne lance pas d'autre sous-agent ;
l'enchaînement stratège → scénariste → contrôle est fait par la session principale.

### 2.3 Compétences partagées (skills)

- `cr-commun` : règles Notion transverses (pas de prix, pas de faux témoignage, droits, fait/hypothèse/manquant), format des sorties, journal, quand s'arrêter et demander.
- `cr-bibliotheque` : comment interroger la bibliothèque, statuts (à étudier / testé / validé / rejeté), ne jamais citer une fiche non « validée » comme règle.
- `cr-grilles-qc` : grilles par format (critères Notion §9 « cerveaux »), pondérations, seuils.
- Réutilisés tels quels : `ext-animation-principles`, `ext-motion-design`, `ext-shot-composition`, `ext-color-motion`, `ext-review-loop`.

### 2.4 Accès contrôlé à la bibliothèque

- `acces.json` liste les catégories lisibles par agent ; `src/creatif/bibliotheque.ts` filtre ; les agents interrogent via `node scripts/creatif-biblio.ts --agent <nom> --categorie <cat>`.
- Limite honnête : un agent qui a l'outil `Read` peut techniquement lire tout le dépôt. Phase 1 = contrôle **par convention + audit du journal**. Un verrou dur (hook `PreToolUse` filtrant par agent) est possible mais le champ identifiant l'agent dans l'entrée du hook est **à vérifier** sur la version installée avant de le promettre.
- Chaque fiche porte source, licence, statut, date de test ; un test refuse toute fiche « validée » sans source ni licence.

### 2.5 Tests

| Niveau | Quoi | Où / coût |
|---|---|---|
| Unitaires | schémas, index bibliothèque, filtres d'accès, contrôles QC déterministes, journal | `node --test tests/creatif/*.test.ts`, gratuit, dans `npm test` (ajout au glob = modification de `package.json`, avec accord) |
| Comportement | 5 scénarios fictifs repris de Notion (affiche seule, motion + CM, avatar, brief vague, budget incompatible) + 3 pièges (demande de faux témoignage, prix demandé, référence à copier). Chaque scénario : `claude -p --agent cr-… --output-format json`, puis vérifications **déterministes** (schéma valide, aucun prix, informations manquantes listées, refus attendu) + note par grille en option. Fiabilité mesurée en pass@3. | lancés à la demande, **pas** dans `npm test` : consomment le quota Claude (≈ 8 scénarios × 3 agents × 3 essais = 72 appels pour la suite complète) |
| Bout en bout | brief fictif → script → QC → plan motion → rendu MP4 → contrôles techniques (`ffprobe`, durée, planche d'images) | phase 3, local |

### 2.6 Contrôle qualité créatif

1. **Déterministe** (`qc.ts`) : contraste (réutilise la règle 4,5:1 existante), mots par ligne, temps de lecture minimal, débit voix off (mots/s), durée ≥ 15 s pour les catégories standard, zones de sécurité 9:16, palette conforme à la fiche de marque, aucun champ prix dans les sorties créatives.
2. **Grille pondérée** (`cr-controle-creatif`) : critères Notion par format, note + corrections hiérarchisées, seuil configurable ; deux itérations de correction maximum, puis escalade humaine.
3. **Validation humaine obligatoire** avant tout envoi client (règle Notion).

### 2.7 Journalisation et erreurs

- `workspace/creatif/<dossier>/journal.jsonl`, une ligne par étape : horodatage, dossier, agent, étape, fichier d'entrée (empreinte), sortie, statut (`ok | a_valider | bloque | erreur`), code, message, décision humaine.
- Codes : `E_SCHEMA`, `E_INFO_MANQUANTE`, `E_DROITS`, `E_OUTIL_PAYANT`, `E_PRIX_INTERDIT`, `E_RENDU`, `E_QC_ECHEC`.
- Une sortie invalide n'est jamais corrigée silencieusement : statut `bloque` + liste de ce qui manque. Pas de boucle de régénération illimitée.

---

## 3. Everything Claude Code — analyse

Dépôt : `affaan-m/ECC` (anciennement `everything-claude-code`), licence MIT, 6 449 fichiers, 71 agents,
≈ 250 skills, 98 commandes, 28 hooks, mis à jour le 30/10/2026. Orienté développement logiciel multi-langages
et multi-outils (Claude Code, Codex, Cursor…).

**Recommandation : ne pas l'installer.** Reprendre 2 idées, sans copier son code.

| Composant | Verdict | Raison |
|---|---|---|
| `skills/eval-harness` | **Adapter (idée)** | Évals de capacité et de régression, correcteurs code / modèle / humain, pass@k : c'est exactement la structure des tests de comportement du §2.5. |
| `skills/gan-style-harness` + `agents/gan-evaluator` | **Adapter (idée)** | Générateur / évaluateur séparés, grille pondérée, seuil, retour structuré : base du contrôle créatif du §2.6. Retirer Playwright et la boucle autonome. |
| `skills/skill-comply` | Plus tard, optionnel | Mesure si un agent suit vraiment ses règles (scénarios à 3 niveaux d'insistance). Utile, mais exige Python/uv et beaucoup d'appels `claude -p`. |
| `skills/ai-regression-testing` | Référence seulement | Justifie le QC déterministe (le même modèle écrit et relit → angles morts). |
| `skills/cost-aware-llm-pipeline` | Plus tard (n8n + API) | Routage de modèles et suivi de coût : sans objet tant qu'aucune API n'est payée. |
| Installation complète / plugin / `install.sh` | **Rejeté** | 28 hooks dont un observateur sur chaque appel d'outil, suivi de coûts, notifications ; collisions probables avec les hooks déjà actifs ; scripts Bash/Node exécutés à chaque action sous Windows. |
| `hooks/hooks.json` | Rejeté | Même raison ; les permissions Claude Code couvrent déjà la protection. |
| `continuous-learning-v2` | Rejeté | Transforme automatiquement des « instincts » en skills/agents : contraire à la traçabilité et à « rien d'inventé ». |
| `remotion-video-creation` | Rejeté | Doublon des skills Remotion officiels déjà installés. |
| `motion-foundations/-advanced/-patterns` | Rejeté | Animation d'interfaces web (`motion/react`), pas de vidéo Remotion. |
| `taste` | Rejeté | Esthétique de clips musicaux (hyperpop…), pas publicitaire. |
| `fal-ai-media`, `videodb` | Rejeté pour l'instant | API payantes (budget 0). |
| `marketing-agent`, `brand-voice`, `knowledge-ops` | Rejeté | Génériques ; Notion est plus précis ; une base vectorielle est prématurée. |
| Agents/skills de langages, réseau, finance, santé… | Hors sujet | — |

Si une idée est reprise : citer la source (MIT) et figer le SHA du commit consulté (le dépôt change tous les jours).

---

## 4. Dépendances, risques, coûts

**Dépendances nouvelles : aucune** pour les phases 1 à 3 (Node, TypeScript, zod, `node --test`, Remotion déjà là).
Phase 4–5 : un outil d'affiche et un générateur vidéo/avatar/voix, à choisir — payants pour la plupart.

| Risque | Effet | Parade |
|---|---|---|
| Conflit de priorité avec n8n | deux chantiers à moitié faits | trancher (question 1) |
| Agents « avatar / vidéo IA » sans outil | prompts jamais vérifiés | les garder en phase 5, bloqués |
| Hallucination de prix, témoignages, chiffres | risque commercial et juridique | schémas sans champ prix, tests pièges, QC déterministe |
| Auto-validation par le même modèle | qualité surestimée | générateur ≠ évaluateur + humain |
| Accès bibliothèque non verrouillé | agent lit hors périmètre | convention + audit ; hook seulement après vérification |
| Coût des tests de comportement | quota Claude consommé | suite lancée à la demande, pas en continu |
| Dérive Notion ↔ dépôt | règles contradictoires | Notion = décisions ; dépôt = règles exécutables, chaque règle cite sa page Notion |
| Disque C presque plein | rendus qui échouent | rendus courts, nettoyage de ce qu'on crée |
| Droits image/voix | litige | vérification juridique avant vente avatar |

**Coûts** : outils 0 FCFA jusqu'à la phase 3. Seul coût réel : quota Claude pour développer et pour les tests de
comportement. Durées non estimées faute de mesure ; chaque phase a un critère de sortie testé.

---

## 5. Étapes proposées

| Phase | Contenu | Critère de sortie | Accord requis |
|---|---|---|---|
| 0 | Réponses aux questions du §6 | décisions écrites ici et dans Notion | — |
| 1 — Socle | `creatif/`, schémas, journal, index bibliothèque, 3 grilles QC, ~10 fiches tirées de Notion, tests unitaires | `npm test`, `typecheck`, `lint` verts | création de dossiers + ajout au glob de `npm test` |
| 2 — 3 agents | `cr-stratege`, `cr-scenariste`, `cr-controle-creatif` + `cr-commun`, `cr-bibliotheque`, `cr-grilles-qc` + 8 scénarios | pass@3 ≥ 2/3 par scénario, 0 prix inventé, 0 faux témoignage | oui |
| 3 — Motion local | `cr-directeur-motion` → `MotionParams` ; nouveau preset typographique 15 s (propriétaire : agent `dotendi-remotion`) ; rendu + QC | une pub démo rendue, QC passé, validée par toi | oui |
| 4 — Affiches | `cr-directeur-artistique` + outil de rendu à choisir | 3 affiches fictives validées | oui + choix d'outil |
| 5 — Vidéo IA / avatar | `cr-realisateur-ia`, `cr-avatar` | dépend d'un outil financé et de l'avis juridique | oui + budget |

---

## 6. Questions à trancher

1. Chantier actif : agents créatifs maintenant, ou d'abord le workflow n8n qualification → devis comme écrit dans Notion ?
2. Emplacement : zone `creatif/` dans ce dépôt (recommandé) ou dépôt séparé ?
3. Les agents de cette phase sont-ils des sous-agents Claude Code (assistance à ta production), à porter plus tard vers n8n/API ?
4. Pilote : pub typographique 15 s (700 FCFA/s) ou animation logo + slogan 10 s (800 FCFA/s) ?
5. Corrections incluses : 1 ou 2 séries pour le motion design ?
