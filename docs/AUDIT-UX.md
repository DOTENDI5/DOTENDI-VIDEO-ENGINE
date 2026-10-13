# Audit UX/UI de DOTENDI — 14/10/2026

Méthode : lecture du code (`src/app`, `src/components/editor`, `styles/global.css`) et captures réelles
de l'éditeur en 1366×800 (ordinateur) et 390×844 (téléphone), sur le projet « VIDEO 10 ».

## Outils externes demandés

| Outil | Ce que c'est | Accès | Installé ? | Décision |
|---|---|---|---|---|
| UI UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`, CLI `uipro`) | Skill de règles UI/UX : 79 styles, 192 palettes, 74 associations de polices, 119 règles UX (données CSV hors ligne) | Gratuit, MIT, sans compte | Non | Non installé : ses scripts exigent **Python 3, absent de ce PC** (installation globale), et il recoupe les skills déjà présents `frontend-design`, `design:design-system`, `design:accessibility-review`. Installation possible plus tard : `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` puis `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill`. |
| 21st MCP (ex-Magic MCP, `21st-dev/magic-mcp`) | Serveur MCP : recherche et génération de composants React/Tailwind | **Clé d'API obligatoire** (compte sur 21st.dev/mcp), service hébergé ; génération IA selon l'offre | Non | Non installé : création de compte nécessaire (à faire par vous), requêtes envoyées à un service en ligne, gain faible pour une interface déjà sur mesure. Installation : `npx @21st-dev/cli@latest init --client claude`. |

## Problèmes relevés (par priorité)

### P1 — gênent l'usage ou l'accessibilité
1. **Accueil** : titre d'onglet « Remotion and Next.js », langue déclarée anglaise (`lang="en"`), fond de page blanc
   sous l'éditeur (modèle de départ).
2. **Zoom bloqué sur téléphone** (`maximumScale: 1`) : un utilisateur malvoyant ne peut pas agrandir.
3. **Parcours invisible** : 10 onglets à plat, sans ordre ni indication d'étape ; sur ordinateur ils passent sur
   deux lignes ; rien n'indique ce qui est fait (transcription, silences) ni ce qui reste.
4. **Export caché** : le bloc « Rendu » est sous le lecteur et les avertissements, hors de l'écran ; sur
   téléphone, environ 1 800 px plus bas.
5. **Champs sans anneau de focus** au clavier (listes, champs texte, curseurs) ; seuls les boutons en ont.

### P2 — clarté
6. **Accueil** : le bloc « Outils détectés » (versions, chemins d'exécutables) occupe autant de place que
   l'import ; utile seulement en cas de problème.
7. **Aucune police d'interface définie** (« Inter » déclarée mais jamais chargée) : rendu différent selon
   l'appareil.
8. **Polices** : pas de vue d'ensemble des polices disponibles (aperçu, graisses, usages, licence) ; choix
   dispersé entre sous-titres, thème et scènes ; pas de réglage d'interligne des sous-titres.

### P3 — finitions
9. Variables héritées du modèle (`--geist-*`) à côté de la charte : conservées, encore utilisées par la page `/`.
10. La page `/` affiche la démo du modèle Remotion, pas DOTENDI (l'éditeur est sur `/editor`).

## Plan (étapes)
- **B — Système de design** : jetons centralisés dans `styles/global.css` (surfaces, bordures, textes,
  sémantique succès/danger/info, rayon, anneau de focus), police d'interface système (aucune dépendance
  réseau), corrections de `layout.tsx` (titre, `lang="fr"`, zoom autorisé, fond).
- **C — UX prioritaire** : barre d'étapes du parcours (1 Profil · 2 Sous-titres · 3 Habillage · 4 Export) avec
  état réel ; onglets ordonnés, sur une ligne défilante ; bouton d'export toujours visible dans l'en-tête ;
  outils de l'accueil résumés (détails à la demande, ouverts automatiquement en cas d'erreur) ; focus clavier.
- **D — Bibliothèque typographique** : polices réellement présentes (fichier, graisses, licence, usages),
  aperçu réel chargé depuis les mêmes fichiers que le rendu Remotion, application aux sous-titres et aux titres
  de scènes ; interligne des sous-titres réglable.
- **E — Vérifications** : tests unitaires, typecheck, lint, captures ordinateur/téléphone, export MP4 réel.

## Réalisé (14/10/2026, branche `interface-pro`)

| Problème | Statut | Vérification |
|---|---|---|
| 1. Titre, langue, fond | Corrigé : « DOTENDI — Montage vidéo automatique », `lang="fr"` | onglet du navigateur |
| 2. Zoom bloqué sur téléphone | Corrigé : `maximumScale` retiré | code |
| 3. Parcours invisible | Barre de 4 étapes (coupes, sous-titres, habillage, export) avec état réel ; sous-onglets sur une ligne défilante, dans l'ordre de l'étape | tests `workflow.test.ts` + captures 1366 px et 375 px |
| 4. Export caché | « Aperçu » et « Exporter le MP4 » toujours visibles dans l'en-tête, progression pendant le rendu | capture |
| 5. Focus clavier | Anneau jaune sur tous les champs (`styles/global.css`) | feuille de style servie |
| 6. Outils de l'accueil | Résumés en une ligne, détails repliés, ouverts d'office si un outil manque ; modèle de visage ajouté | capture |
| 7. Police d'interface | Polices système (Segoe UI / Roboto), aucun téléchargement | feuille de style servie |
| 8. Polices des vidéos | Onglet « Polices » : 19 familles réelles, aperçu chargé depuis le même fichier que le rendu, licence, usages ; sous-titres, mots-clés, titres et texte des scènes ; interligne des sous-titres | tests `font-library.test.ts`, 19 polices chargées sans erreur dans le navigateur |
| Débordement sur téléphone (trouvé pendant les tests) | Corrigé : le lecteur Remotion élargissait la colonne (383 px pour 335) | mesure en 375 px : 0 élément hors écran |

Restent (P3) : variables `--geist-*` du modèle, page `/` (démo du modèle Remotion).
