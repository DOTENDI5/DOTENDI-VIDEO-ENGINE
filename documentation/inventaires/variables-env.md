# Variables d'environnement lues par le code

Méthode : recherche `process.env.NOM` dans `src/`, `scripts/`, `tests/`, `config.mjs`, `deploy.mjs`, `next.config.js`, `remotion.config.ts` (07/11/2026).
Aucune valeur n'est consignée ici. Le modèle à copier est `.env.example` (noms seulement). Les vrais fichiers `.env.local` et
`env/test/.env.test.local` sont ignorés par Git et ne doivent JAMAIS être publiés.

| Variable | Usage déduit du nom (à confirmer dans le code avant dépendance forte) | Obligatoire ? |
|---|---|---|
| DOTENDI_ROOT | racine du dépôt | non (défaut probable : dossier courant) |
| DOTENDI_WORKSPACE | dossier de travail (projets, rendus) | non |
| DOTENDI_URL | URL locale de l'interface (scripts e2e, relais) | non |
| DOTENDI_FFMPEG / DOTENDI_FFPROBE | chemins des binaires FFmpeg/ffprobe | non (sinon PATH ou paquet npm) |
| DOTENDI_WHISPER_DIR / DOTENDI_WHISPER_BIN / DOTENDI_WHISPER_MODEL | dossier, exécutable et modèle whisper.cpp | non si `whisper.cpp/` est à la racine |
| DOTENDI_FACE_MODEL | chemin du modèle YuNet ONNX | non si `models/` est présent |
| DOTENDI_MOTION_PACK | racine du pack Motion acheté (hors Git) | non ; sans lui la bibliothèque Motion Design est vide |
| MOTION_SOURCES_DIR | dossier des sources de prompts motion | non |
| DOTENDI_CERVEAUX_DIR / DOTENDI_MISSIONS_DIR / DOTENDI_COMMANDES_DIR | dossiers des cerveaux, missions, commandes | non |
| DOTENDI_CLAUDE_BIN | exécutable Claude Code appelé par les cerveaux | non |
| DOTENDI_LLM / DOTENDI_LLM_MODELE | choix du moteur LLM des cerveaux | non |
| DOTENDI_REJEU | mode rejeu de réponses enregistrées (tests) | non |
| DOTENDI_CLE_HUMAINE / DOTENDI_CLE_ORCHESTRATEUR / DOTENDI_DECIDEUR | clés/identités d'accès aux routes de missions et validations HITL | à définir si l'orchestration est utilisée (SECRETS) |
| N8N_URL / N8N_EVENEMENT_URL | adresses de n8n pour le relais | non |
| ELEVENLABS_API_KEY / ELEVENLABS_BASE_URL | module voix ElevenLabs (non suivi par Git, récent) | uniquement pour la voix ; clé = SECRET |
| REMOTION_AWS_ACCESS_KEY_ID / REMOTION_AWS_SECRET_ACCESS_KEY | rendu Lambda (déjà dans `.env.example`) | non en local ; SECRETS |
| AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY | lus par le code Lambda | non en local ; SECRETS |
| APPDATA | chemin Windows standard | n/a |
| CAS, FONCTIONNEL, SCENARIOS, FAUX_CLAUDE_MODE | variables de scripts de test | non |

Note : `.env.example` actuel ne liste que les deux variables REMOTION_AWS_*. Un modèle complet (noms seulement, valeurs vides)
est proposé dans `documentation/.env.example.propose` — il n'a PAS remplacé `.env.example` (aucune configuration remplacée sans justification).
