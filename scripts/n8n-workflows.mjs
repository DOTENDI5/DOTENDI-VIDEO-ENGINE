// Génère les workflows n8n de l'orchestration DOTENDI (orchestration/n8n/workflows/*.json), importables tels quels
// (n8n 2.x : `n8n import:workflow --separate --input=orchestration/n8n/workflows`). Les workflows ne contiennent
// AUCUN secret : l'accès à l'API passe par l'identifiant « DOTENDI orchestrateur » (en-tête x-dotendi-cle) à créer.
// Usage : node scripts/n8n-workflows.mjs [url DOTENDI, défaut http://127.0.0.1:3000]
import console from "node:console";
import { mkdirSync, writeFileSync } from "node:fs";
import process from "node:process";
import path from "node:path";

const URL_DOTENDI = process.argv[2] ?? "http://127.0.0.1:3000";
const DIR = path.join("orchestration", "n8n", "workflows");
export const IDS = { reception: "DtdReception0001", orchestrer: "DtdOrchestrer001", etape: "DtdExecEtape0001", validation: "DtdValidation001", cloture: "DtdCloture000001", surveillance: "DtdSurveillanc01", erreurs: "DtdErreurs000001", commandes: "DtdCommandes0001", managerMotion: "DtdManagerMotion", worker: "DtdWorkerExec001" };
const CRED = { httpHeaderAuth: { id: "DtdCleOrch000001", name: "DOTENDI orchestrateur" } };
/** Secrets exigés des appelants des webhooks exposés (en-tête X-Dotendi-Webhook-Cle) : un par webhook, jamais dans ce fichier. */
const AUTH_COMMANDE = { httpHeaderAuth: { id: "DtdWebhookCmd001", name: "DOTENDI webhook commande" } };
const AUTH_STATUT = { httpHeaderAuth: { id: "DtdWebhookStat01", name: "DOTENDI webhook statut" } };
/** Profondeur maximale d'une chaîne de relances orchestrateur → étape → orchestrateur (garde-fou contre les boucles). */
const PROFONDEUR_MAX = 60;

let seq = 0;
const node = (name, type, typeVersion, parameters, extra = {}) => ({ id: `n${String(++seq).padStart(4, "0")}-${name.replace(/[^a-z0-9]/gi, "").slice(0, 20).toLowerCase()}`, name, type, typeVersion, position: [0, 0], parameters, ...extra });
const config = () => node("Config", "n8n-nodes-base.set", 3.4, { assignments: { assignments: [{ id: "cfg-url", name: "dotendiUrl", value: URL_DOTENDI, type: "string" }] }, includeOtherFields: true, options: {} });
/** Requête vers DOTENDI : réponse complète et jamais d'exception (le code HTTP est examiné ensuite). */
const http = (name, method, urlExpr, body, timeoutMs = 30000, extra = {}) =>
  node(name, "n8n-nodes-base.httpRequest", 4.2, {
    method, url: `={{ $('Config').first().json.dotendiUrl }}${urlExpr}`, authentication: "genericCredentialType", genericAuthType: "httpHeaderAuth",
    ...(body ? { sendBody: true, specifyBody: "json", jsonBody: body } : {}),
    options: { timeout: timeoutMs, response: { response: { fullResponse: true, neverError: true } } },
  }, { credentials: CRED, ...extra });
const code = (name, jsCode) => node(name, "n8n-nodes-base.code", 2, { jsCode });
const execWf = (name, workflowId, wait) => node(name, "n8n-nodes-base.executeWorkflow", 1.2, {
  workflowId: { __rl: true, value: workflowId, mode: "id" },
  workflowInputs: { mappingMode: "defineBelow", value: {}, matchingColumns: [], schema: [], attemptToConvertTypes: false, convertFieldsToString: true },
  mode: "each", options: { waitForSubWorkflow: wait },
});
const trigger = () => node("Déclencheur (sous-workflow)", "n8n-nodes-base.executeWorkflowTrigger", 1.1, { inputSource: "passthrough" });
/** Webhook POST ; `auth` : identifiant Header Auth exigé (refus 403 AVANT toute exécution du workflow). */
const webhook = (name, p, responseMode = "responseNode", auth = null) => node(name, "n8n-nodes-base.webhook", 2, { httpMethod: "POST", path: p, responseMode, ...(auth ? { authentication: "headerAuth" } : {}), options: {} }, { webhookId: `dotendi-${p.replace(/\//g, "-")}`, ...(auth ? { credentials: auth } : {}) });
const repondre = (name, expr, statusExpr = 200) => node(name, "n8n-nodes-base.respondToWebhook", 1.1, { respondWith: "json", responseBody: expr, options: { responseCode: statusExpr } });
const egal = (name, left, right, type = "string") => node(name, "n8n-nodes-base.if", 2.2, {
  conditions: { options: { caseSensitive: true, leftValue: "", typeValidation: "loose", version: 2 }, conditions: [{ id: `${name}-c`, leftValue: left, rightValue: right, operator: { type, operation: "equals" } }], combinator: "and" }, options: {},
});
const switchType = (name, valeurs) => node(name, "n8n-nodes-base.switch", 3.2, {
  rules: { values: valeurs.map((v) => ({ conditions: { options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 }, conditions: [{ leftValue: "={{ $json.type }}", rightValue: v, operator: { type: "string", operation: "equals" } }], combinator: "and" }, renameOutput: true, outputKey: v })) },
  options: { fallbackOutput: "none" },
});
const noop = (name) => node(name, "n8n-nodes-base.noOp", 1, {});
/** Aiguillage sur un champ quelconque ; la dernière sortie reçoit tout le reste (« autre »). */
const switchSur = (name, champ, valeurs) => node(name, "n8n-nodes-base.switch", 3.2, {
  rules: { values: valeurs.map(([v, sortie]) => ({ conditions: { options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 }, conditions: [{ leftValue: `={{ $json.${champ} }}`, rightValue: v, operator: { type: "string", operation: "equals" } }], combinator: "and" }, renameOutput: true, outputKey: sortie })) },
  options: { fallbackOutput: "extra", renameFallbackOutput: "autre" },
});

/** Assemble un workflow : `liens` = [source, sortie, cible]. Positions calculées en colonnes pour rester lisibles. */
const workflow = (id, name, description, nodes, liens) => {
  const connections = {};
  for (const [src, out, dst] of liens) {
    connections[src] ??= { main: [] };
    while (connections[src].main.length <= out) connections[src].main.push([]);
    connections[src].main[out].push({ node: dst, type: "main", index: 0 });
  }
  const niveau = {};
  const visite = (n, l) => { if ((niveau[n] ?? -1) >= l || l > 40) return; niveau[n] = l; for (const [s, , d] of liens) if (s === n) visite(d, l + 1); };
  for (const n of nodes) if (!liens.some(([, , d]) => d === n.name)) visite(n.name, 0);
  const parNiveau = {};
  for (const n of nodes) {
    const l = niveau[n.name] ?? 0;
    parNiveau[l] = (parNiveau[l] ?? 0) + 1;
    n.position = [l * 260, (parNiveau[l] - 1) * 180];
  }
  return { id, name, nodes, connections, settings: { executionOrder: "v1", errorWorkflow: id === IDS.erreurs ? undefined : IDS.erreurs, saveDataErrorExecution: "all", saveDataSuccessExecution: "all", saveManualExecutions: true }, active: false, pinData: {}, meta: { description }, tags: [] };
};

const W = [];

// 01 — Réception des briefs : enregistrement idempotent, réponse immédiate, puis lancement de l'orchestration.
{
  seq = 0;
  const n = [
    webhook("Brief reçu (POST /webhook/dotendi/brief)", "dotendi/brief"),
    config(),
    http("Enregistrer la mission", "POST", "/api/missions", "={{ JSON.stringify($('Brief reçu (POST /webhook/dotendi/brief)').first().json.body) }}"),
    egal("Mission enregistrée ?", "={{ $json.statusCode < 300 }}", "true", "boolean"),
    repondre("Répondre : mission", "={{ JSON.stringify({ missionId: $json.body.data.mission.id, deja: $json.body.data.deja, statut: $json.body.data.mission.statut }) }}", "={{ $json.statusCode }}"),
    code("Préparer l'orchestration", "return [{ json: { missionId: $('Enregistrer la mission').first().json.body.data.mission.id, profondeur: 0, source: 'reception' } }];"),
    execWf("Lancer l'orchestration", IDS.orchestrer, false),
    repondre("Répondre : refus", "={{ JSON.stringify({ erreur: $json.body.error ?? 'refus' }) }}", "={{ $json.statusCode }}"),
  ];
  W.push(workflow(IDS.reception, "DOTENDI 01 — Réception des briefs", "Reçoit un brief, l'enregistre (idempotent), répond, puis lance l'orchestrateur.", n, [
    ["Brief reçu (POST /webhook/dotendi/brief)", 0, "Config"], ["Config", 0, "Enregistrer la mission"], ["Enregistrer la mission", 0, "Mission enregistrée ?"],
    ["Mission enregistrée ?", 0, "Répondre : mission"], ["Répondre : mission", 0, "Préparer l'orchestration"], ["Préparer l'orchestration", 0, "Lancer l'orchestration"],
    ["Mission enregistrée ?", 1, "Répondre : refus"],
  ]));
}

// 02 — Orchestrateur : demande au noyau ce qu'il faut faire, distribue, ne décide rien lui-même.
{
  seq = 0;
  const n = [
    trigger(),
    webhook("Réveil (POST /webhook/dotendi/evenement)", "dotendi/evenement", "onReceived"),
    code("Normaliser le réveil", "const b = $json.body ?? {};\nreturn [{ json: { missionId: String(b.missionId ?? ''), profondeur: 0, source: b.source ?? 'evenement' } }];"),
    config(),
    code("Garde-fou de profondeur", `const p = Number($json.profondeur ?? 0);\nif (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(String($json.missionId))) throw new Error('missionId invalide : ' + $json.missionId);\nif (p > ${PROFONDEUR_MAX}) throw new Error('Boucle d\\'orchestration suspecte : profondeur ' + p + ' pour ' + $json.missionId);\nreturn [{ json: { missionId: $json.missionId, profondeur: p, dotendiUrl: $json.dotendiUrl } }];`),
    http("Avancer la mission", "POST", "/api/missions/{{ $json.missionId }}/avancer"),
    code("Répartir les actions", "const r = $json;\nif (r.statusCode >= 300) throw new Error('avancer : ' + r.statusCode + ' ' + JSON.stringify(r.body).slice(0, 300));\nconst ctx = $('Garde-fou de profondeur').first().json;\nconst actions = r.body.data.actions;\nif (!actions.length) return [{ json: { type: 'attente', missionId: ctx.missionId, statut: r.body.data.mission.statut } }];\nreturn actions.map((a) => ({ json: { ...a, missionId: ctx.missionId, profondeur: ctx.profondeur + 1 } }));"),
    switchType("Type d'action", ["executer_etape", "demander_validation", "cloturer", "attente"]),
    execWf("Exécuter l'étape (parallèle)", IDS.etape, false),
    execWf("Demander la validation", IDS.validation, true),
    execWf("Clôturer", IDS.cloture, true),
    noop("Rien à faire (attente humaine ou étapes en cours)"),
  ];
  W.push(workflow(IDS.orchestrer, "DOTENDI 02 — Orchestrateur", "Boucle de coordination : avancer → distribuer (étapes en parallèle, validations, clôture). Relancé à chaque fin d'étape, décision humaine ou passage de surveillance.", n, [
    ["Déclencheur (sous-workflow)", 0, "Config"], ["Réveil (POST /webhook/dotendi/evenement)", 0, "Normaliser le réveil"], ["Normaliser le réveil", 0, "Config"],
    ["Config", 0, "Garde-fou de profondeur"], ["Garde-fou de profondeur", 0, "Avancer la mission"], ["Avancer la mission", 0, "Répartir les actions"], ["Répartir les actions", 0, "Type d'action"],
    ["Type d'action", 0, "Exécuter l'étape (parallèle)"], ["Type d'action", 1, "Demander la validation"], ["Type d'action", 2, "Clôturer"], ["Type d'action", 3, "Rien à faire (attente humaine ou étapes en cours)"],
  ]));
}

// 03 — Exécution d'une étape : bail → cerveau → dépôt du résultat → relance de l'orchestrateur.
{
  seq = 0;
  const n = [
    trigger(),
    config(),
    http("Réserver l'étape", "POST", "/api/missions/{{ $json.missionId }}/etapes/{{ $json.etapeId }}/reserver"),
    egal("Réservée ?", "={{ $json.statusCode }}", 200, "number"),
    http("Exécuter le cerveau", "POST", "/api/cerveaux/{{ $json.body.data.tache.cerveau }}/executer", "={{ JSON.stringify({ tache: $json.body.data.tache, executeur: $json.body.data.executeur }) }}", 960000, { onError: "continueRegularOutput" }),
    egal("Cerveau a répondu ?", "={{ $json.statusCode }}", 200, "number"),
    http("Déposer le résultat", "POST", "/api/missions/{{ $('Déclencheur (sous-workflow)').first().json.missionId }}/etapes/{{ $('Déclencheur (sous-workflow)').first().json.etapeId }}/resultat", "={{ JSON.stringify($json.body.data) }}"),
    http("Signaler l'échec", "POST", "/api/missions/{{ $('Déclencheur (sous-workflow)').first().json.missionId }}/etapes/{{ $('Déclencheur (sous-workflow)').first().json.etapeId }}/echec", "={{ JSON.stringify({ jeton: $('Réserver l\\'étape').first().json.body.data.tache.jeton, code: $json.statusCode === 0 || !$json.statusCode ? 'E_DELAI' : 'E_CERVEAU_INDISPONIBLE', message: 'Cerveau injoignable ou en erreur HTTP ' + ($json.statusCode ?? '?') + ' : ' + JSON.stringify($json.body ?? $json.error ?? '').slice(0, 300) }) }}"),
    code("Relancer l'orchestrateur", "const t = $('Déclencheur (sous-workflow)').first().json;\nreturn [{ json: { missionId: t.missionId, profondeur: Number(t.profondeur ?? 0) + 1, source: 'etape:' + t.etapeId } }];"),
    execWf("Orchestrateur (suite)", IDS.orchestrer, false),
    noop("Déjà prise ou non prête (pas de double exécution)"),
  ];
  W.push(workflow(IDS.etape, "DOTENDI 03 — Exécution d'une étape", "Réserve une étape (bail, refus si déjà en cours), appelle le cerveau, dépose son résultat (vérifié par le noyau), signale l'échec sinon, puis relance l'orchestrateur.", n, [
    ["Déclencheur (sous-workflow)", 0, "Config"], ["Config", 0, "Réserver l'étape"], ["Réserver l'étape", 0, "Réservée ?"],
    ["Réservée ?", 0, "Exécuter le cerveau"], ["Réservée ?", 1, "Déjà prise ou non prête (pas de double exécution)"],
    ["Exécuter le cerveau", 0, "Cerveau a répondu ?"], ["Cerveau a répondu ?", 0, "Déposer le résultat"], ["Cerveau a répondu ?", 1, "Signaler l'échec"],
    ["Déposer le résultat", 0, "Relancer l'orchestrateur"], ["Signaler l'échec", 0, "Relancer l'orchestrateur"], ["Relancer l'orchestrateur", 0, "Orchestrateur (suite)"],
  ]));
}

// 04 — Validation humaine : notification seulement. La décision se prend HORS de n8n (clé humaine).
{
  seq = 0;
  const n = [
    trigger(),
    code("Préparer la notification", "return [{ json: { missionId: $json.missionId, validationId: $json.validationId, sujet: 'DOTENDI — validation demandée (' + $json.missionId + ')', message: $json.question + '\\n\\nDécider : npm run missions -- decider ' + $json.missionId + ' ' + $json.validationId + ' <choix> \"<commentaire>\"' } }];"),
    node("Envoyer un e-mail (SMTP à configurer)", "n8n-nodes-base.emailSend", 2.1, { fromEmail: "dotendi@localhost", toEmail: "a-configurer@exemple.invalid", subject: "={{ $json.sujet }}", emailFormat: "text", text: "={{ $json.message }}", options: {} }, { disabled: true }),
    noop("Notification consignée (notifications.jsonl côté DOTENDI)"),
  ];
  W.push(workflow(IDS.validation, "DOTENDI 04 — Validation humaine (notification)", "Prévient l'humain qu'une validation l'attend. Ne décide jamais : n8n ne possède pas la clé humaine. Nœud e-mail désactivé tant que le SMTP n'est pas configuré.", n, [
    ["Déclencheur (sous-workflow)", 0, "Préparer la notification"], ["Préparer la notification", 0, "Envoyer un e-mail (SMTP à configurer)"], ["Préparer la notification", 0, "Notification consignée (notifications.jsonl côté DOTENDI)"],
  ]));
}

// 05 — Clôture et archivage (seulement après la décision humaine de livraison ou d'archivage).
{
  seq = 0;
  const n = [
    trigger(),
    config(),
    http("Clôturer et archiver", "POST", "/api/missions/{{ $json.missionId }}/cloturer"),
    code("Vérifier la clôture", "if ($json.statusCode >= 300) throw new Error('clôture refusée : ' + JSON.stringify($json.body).slice(0, 300));\nreturn [{ json: $json.body.data.synthese }];"),
  ];
  W.push(workflow(IDS.cloture, "DOTENDI 05 — Clôture et archivage", "Clôt une mission dont la livraison (ou l'archivage sans livraison) a été décidée par un humain : synthèse, archive, plus aucune modification.", n, [
    ["Déclencheur (sous-workflow)", 0, "Config"], ["Config", 0, "Clôturer et archiver"], ["Clôturer et archiver", 0, "Vérifier la clôture"],
  ]));
}

// 06 — Surveillance : délais dépassés, validations expirées, reprise des missions en suspens (après panne).
{
  seq = 0;
  const n = [
    node("Toutes les 2 minutes", "n8n-nodes-base.scheduleTrigger", 1.2, { rule: { interval: [{ field: "minutes", minutesInterval: 2 }] } }),
    config(),
    http("Maintenance du noyau", "POST", "/api/missions/maintenance"),
    code("Missions à reprendre", "if ($json.statusCode >= 300) throw new Error('maintenance : ' + $json.statusCode);\nconst ids = $json.body.data.actionnables;\nreturn ids.map((missionId) => ({ json: { missionId, profondeur: 0, source: 'surveillance' } }));"),
    execWf("Reprendre (orchestrateur)", IDS.orchestrer, false),
  ];
  W.push(workflow(IDS.surveillance, "DOTENDI 06 — Surveillance et reprise", "Toutes les 2 minutes : baux expirés → échec E_DELAI, validations sans réponse → expirées (jamais approuvées), missions en suspens → orchestrateur.", n, [
    ["Toutes les 2 minutes", 0, "Config"], ["Config", 0, "Maintenance du noyau"], ["Maintenance du noyau", 0, "Missions à reprendre"], ["Missions à reprendre", 0, "Reprendre (orchestrateur)"],
  ]));
}

// 07 — Erreurs : tout workflow DOTENDI en échec est consigné côté DOTENDI (incidents.jsonl) et notifié.
{
  seq = 0;
  const n = [
    node("Erreur d'un workflow", "n8n-nodes-base.errorTrigger", 1, {}),
    config(),
    http("Consigner l'incident", "POST", "/api/missions/incidents", "={{ JSON.stringify({ workflow: $('Erreur d\\'un workflow').first().json.workflow?.name, noeud: $('Erreur d\\'un workflow').first().json.execution?.lastNodeExecuted, message: $('Erreur d\\'un workflow').first().json.execution?.error?.message, execution: String($('Erreur d\\'un workflow').first().json.execution?.id ?? '') }) }}"),
  ];
  W.push(workflow(IDS.erreurs, "DOTENDI 07 — Gestion des erreurs", "Error Trigger de tous les workflows DOTENDI : incident consigné et notifié ; la mission reste dans son état (rien n'est perdu), la surveillance la reprendra.", n, [
    ["Erreur d'un workflow", 0, "Config"], ["Config", 0, "Consigner l'incident"],
  ]));
}

// 08 — ORCHESTRATOR (commandes) : socle de l'orchestrateur central. Reçoit une commande « dotendi.commande/1 », la fait
// valider, identifier et enregistrer par DOTENDI (qui détermine le service et le manager), lance l'orchestrateur des
// missions sur la mission de pilotage, et répond au suivi (statut, résultat du manager). Ne décide rien.
{
  seq = 0;
  const n = [
    webhook("Commande reçue (POST /webhook/dotendi/commande)", "dotendi/commande", "responseNode", AUTH_COMMANDE),
    webhook("Suivi demandé (POST /webhook/dotendi/commande-statut)", "dotendi/commande-statut", "responseNode", AUTH_STATUT),
    code("Entrée : commande", "const b = $json.body;\nreturn [{ json: { type: 'commande', body: b && typeof b === 'object' && !Array.isArray(b) ? { ...b, origine: 'site-public' } : null } }];"),
    // Identifiant mal formé → identifiant inexistant (404), jamais une URL vide qui lirait la liste des commandes.
    code("Entrée : suivi", "const id = String($json.body?.commandeId ?? '');\nreturn [{ json: { type: 'suivi', commandeId: /^[a-z0-9][a-z0-9-]{2,59}$/.test(id) ? id : 'identifiant-invalide' } }];"),
    config(),
    switchType("Type d'entrée", ["commande", "suivi"]),
    http("Enregistrer la commande", "POST", "/api/commandes", "={{ JSON.stringify($('Config').first().json.body) }}"),
    egal("Commande acceptée ?", "={{ $json.statusCode < 300 }}", "true", "boolean"),
    egal("Transmise à un manager ?", "={{ Boolean($json.body.data.commande.missionId) }}", "true", "boolean"),
    repondre("Répondre : commande transmise", "={{ JSON.stringify({ commandeId: $json.body.data.commande.id, deja: $json.body.data.deja, statut: $json.body.data.commande.statut }) }}", "={{ $json.statusCode }}"),
    code("Préparer l'orchestration", "const c = $('Enregistrer la commande').first().json.body.data.commande;\nreturn [{ json: { missionId: c.missionId, manager: c.manager, profondeur: 0, source: 'commande:' + c.id } }];"),
    switchSur("Quel manager ?", "manager", [["mg-motion-design", "Motion Design"]]),
    execWf("Appeler le manager Motion Design (09)", IDS.managerMotion, false),
    execWf("Autre service : orchestrateur générique (02)", IDS.orchestrer, false),
    repondre("Répondre : commande sans manager", "={{ JSON.stringify({ commandeId: $json.body.data.commande.id, deja: $json.body.data.deja, statut: $json.body.data.commande.statut, raison: 'service non disponible pour le moment' }) }}", "={{ $json.statusCode }}"),
    repondre("Répondre : commande refusée", "={{ JSON.stringify({ erreur: $json.statusCode >= 500 || !$json.statusCode ? 'Erreur interne : réessayer plus tard.' : ($json.body?.error ?? 'refus') }) }}", "={{ $json.statusCode >= 500 || !$json.statusCode ? 502 : $json.statusCode }}"),
    http("Lire la commande", "GET", "/api/commandes/{{ $('Config').first().json.commandeId }}"),
    repondre("Répondre : suivi", "={{ JSON.stringify($json.statusCode < 300 ? (({ commande: c, evenements }) => ({ commandeId: c.id, statut: c.statut, service: c.service, test: c.test, creeLe: c.creeLe, majLe: c.majLe, manager: c.resultatManager ? { decision: c.resultatManager.decision, manquants: c.resultatManager.manquants } : null, production: c.resultatProduction ? { renduDisponible: Boolean(c.resultatProduction.video), tentatives: c.resultatProduction.tentatives, erreurs: c.resultatProduction.erreurs.map((e) => e.code), controle: c.resultatProduction.controle ? { decision: c.resultatProduction.controle.decision, echecs: c.resultatProduction.controle.echecs } : null, validationRequise: c.resultatProduction.validationEnAttente ? c.resultatProduction.validationEnAttente.type : null, livree: Boolean(c.resultatProduction.livraison) } : null, evenements: evenements.map((e) => e.type) }))($json.body.data) : { erreur: $json.statusCode === 404 ? 'commande introuvable' : $json.statusCode >= 500 || !$json.statusCode ? 'Erreur interne : réessayer plus tard.' : ($json.body?.error ?? 'refus') }) }}", "={{ $json.statusCode >= 500 || !$json.statusCode ? 502 : $json.statusCode }}"),
  ];
  W.push(workflow(IDS.commandes, "DOTENDI 08 — ORCHESTRATOR (commandes)", "Orchestrateur central : réception d'une commande, validation et enregistrement par DOTENDI, routage vers le manager du service, lancement de la mission de pilotage ; suivi du statut et du résultat du manager.", n, [
    ["Commande reçue (POST /webhook/dotendi/commande)", 0, "Entrée : commande"], ["Suivi demandé (POST /webhook/dotendi/commande-statut)", 0, "Entrée : suivi"],
    ["Entrée : commande", 0, "Config"], ["Entrée : suivi", 0, "Config"], ["Config", 0, "Type d'entrée"],
    ["Type d'entrée", 0, "Enregistrer la commande"], ["Enregistrer la commande", 0, "Commande acceptée ?"],
    ["Commande acceptée ?", 0, "Transmise à un manager ?"], ["Commande acceptée ?", 1, "Répondre : commande refusée"],
    ["Transmise à un manager ?", 0, "Répondre : commande transmise"], ["Répondre : commande transmise", 0, "Préparer l'orchestration"], ["Préparer l'orchestration", 0, "Quel manager ?"], ["Quel manager ?", 0, "Appeler le manager Motion Design (09)"], ["Quel manager ?", 1, "Autre service : orchestrateur générique (02)"],
    ["Transmise à un manager ?", 1, "Répondre : commande sans manager"],
    ["Type d'entrée", 1, "Lire la commande"], ["Lire la commande", 0, "Répondre : suivi"],
  ]));
}

// 09 — Manager Motion Design : coordonne la chaîne d'une commande Motion Design. Demande au noyau ce qui est prêt
// (avancer), confie chaque étape à son unité par le workflow 10 en ATTENDANT le compte-rendu, puis se relance.
// Le noyau garde l'état et les règles (portes, baux, tentatives) : ce workflow ne décide rien.
{
  seq = 0;
  const n = [
    trigger(),
    config(),
    code("Garde-fou de profondeur", `const p = Number($json.profondeur ?? 0);\nif (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(String($json.missionId))) throw new Error('missionId invalide : ' + $json.missionId);\nif (p > ${PROFONDEUR_MAX}) throw new Error('Boucle suspecte : profondeur ' + p + ' pour ' + $json.missionId);\nreturn [{ json: { missionId: $json.missionId, profondeur: p } }];`),
    http("Avancer la mission (noyau)", "POST", "/api/missions/{{ $json.missionId }}/avancer"),
    code("Répartir les actions", "const r = $json;\nif (r.statusCode >= 300) throw new Error('avancer : ' + r.statusCode + ' ' + JSON.stringify(r.body).slice(0, 300));\nconst ctx = $('Garde-fou de profondeur').first().json;\nconst actions = r.body.data.actions;\nif (!actions.length) return [{ json: { type: 'attente', missionId: ctx.missionId, statut: r.body.data.mission.statut } }];\nreturn actions.map((a) => ({ json: { ...a, missionId: ctx.missionId, profondeur: ctx.profondeur + 1 } }));"),
    switchType("Type d'action", ["executer_etape", "demander_validation", "cloturer", "attente"]),
    switchSur("Quelle étape ?", "etapeId", [["manager", "manager"], ["motion-design", "production"], ["controle-motion", "controle"]]),
    execWf("1. Analyse et plan → manager mg-motion-design", IDS.worker, true),
    execWf("2. Production → worker cr-motion-design", IDS.worker, true),
    execWf("3. Contrôle technique et créatif → cr-controle-creatif", IDS.worker, true),
    execWf("Autre étape → son unité", IDS.worker, true),
    code("Compte-rendu de l'étape", "// Étape non réservée (déjà prise, ressource « rendu » occupée) : pas de relance immédiate, pour ne pas boucler.\n// Le porteur de l'étape relance à sa fin ; sinon la surveillance (06) reprend la mission.\nconst out = [];\nfor (const it of $input.all()) if (it.json.reservee) out.push({ json: { missionId: it.json.missionId, profondeur: Number(it.json.profondeur ?? 0) + 1, source: 'manager:' + it.json.etapeId } });\nreturn out.slice(0, 1);"),
    execWf("Suite (manager)", IDS.managerMotion, false),
    execWf("4. Validation humaine → notification (04)", IDS.validation, true),
    execWf("5. Clôture et archivage (05)", IDS.cloture, true),
    noop("Attente (décision humaine ou étape en cours)"),
  ];
  W.push(workflow(IDS.managerMotion, "DOTENDI 09 — Manager Motion Design", "Chaîne d'une commande Motion Design : analyse et plan (manager), production (worker cr-motion-design), contrôle (cr-controle-creatif), validation humaine, clôture. Chaque étape passe par le workflow 10 et son compte-rendu est attendu.", n, [
    ["Déclencheur (sous-workflow)", 0, "Config"], ["Config", 0, "Garde-fou de profondeur"], ["Garde-fou de profondeur", 0, "Avancer la mission (noyau)"],
    ["Avancer la mission (noyau)", 0, "Répartir les actions"], ["Répartir les actions", 0, "Type d'action"],
    ["Type d'action", 0, "Quelle étape ?"], ["Type d'action", 1, "4. Validation humaine → notification (04)"], ["Type d'action", 2, "5. Clôture et archivage (05)"], ["Type d'action", 3, "Attente (décision humaine ou étape en cours)"],
    ["Quelle étape ?", 0, "1. Analyse et plan → manager mg-motion-design"], ["Quelle étape ?", 1, "2. Production → worker cr-motion-design"], ["Quelle étape ?", 2, "3. Contrôle technique et créatif → cr-controle-creatif"], ["Quelle étape ?", 3, "Autre étape → son unité"],
    ["1. Analyse et plan → manager mg-motion-design", 0, "Compte-rendu de l'étape"], ["2. Production → worker cr-motion-design", 0, "Compte-rendu de l'étape"], ["3. Contrôle technique et créatif → cr-controle-creatif", 0, "Compte-rendu de l'étape"], ["Autre étape → son unité", 0, "Compte-rendu de l'étape"],
    ["Compte-rendu de l'étape", 0, "Suite (manager)"],
  ]));
}

// 10 — Exécution par un worker : bail → unité (manager ou worker) → dépôt du résultat vérifié, ou échec signalé.
// Rend un compte-rendu à l'appelant (09), qui l'attend ; ne relance rien lui-même.
{
  seq = 0;
  const cr = (nom, expr) => code(nom, `const t = $('Déclencheur (sous-workflow)').first().json;\n${expr}`);
  const n = [
    trigger(),
    config(),
    http("Réserver l'étape (bail)", "POST", "/api/missions/{{ $json.missionId }}/etapes/{{ $json.etapeId }}/reserver"),
    egal("Réservée ?", "={{ $json.statusCode }}", 200, "number"),
    http("Appeler l'unité (manager ou worker)", "POST", "/api/cerveaux/{{ $json.body.data.tache.cerveau }}/executer", "={{ JSON.stringify({ tache: $json.body.data.tache, executeur: $json.body.data.executeur }) }}", 960000, { onError: "continueRegularOutput" }),
    egal("L'unité a répondu ?", "={{ $json.statusCode }}", 200, "number"),
    http("Déposer le résultat (vérifié par le noyau)", "POST", "/api/missions/{{ $('Déclencheur (sous-workflow)').first().json.missionId }}/etapes/{{ $('Déclencheur (sous-workflow)').first().json.etapeId }}/resultat", "={{ JSON.stringify($json.body.data) }}"),
    http("Signaler l'échec", "POST", "/api/missions/{{ $('Déclencheur (sous-workflow)').first().json.missionId }}/etapes/{{ $('Déclencheur (sous-workflow)').first().json.etapeId }}/echec", "={{ JSON.stringify({ jeton: $('Réserver l\\'étape (bail)').first().json.body.data.tache.jeton, code: $json.statusCode === 0 || !$json.statusCode ? 'E_DELAI' : 'E_CERVEAU_INDISPONIBLE', message: 'Unité injoignable ou en erreur HTTP ' + ($json.statusCode ?? '?') + ' : ' + JSON.stringify($json.body ?? $json.error ?? '').slice(0, 300) }) }}"),
    cr("Compte-rendu : résultat déposé", "const r = $('Appeler l\\'unité (manager ou worker)').first().json.body?.data ?? {};\nreturn [{ json: { missionId: t.missionId, etapeId: t.etapeId, cerveau: t.cerveau, profondeur: t.profondeur, reservee: true, depot: $json.statusCode, statutResultat: r.statut ?? null, simule: r.simule ?? null, erreurs: r.erreurs ?? [], dureeMs: r.cout?.dureeMs ?? null, refusDepot: $json.statusCode >= 300 ? JSON.stringify($json.body).slice(0, 300) : null } }];"),
    cr("Compte-rendu : échec signalé", "return [{ json: { missionId: t.missionId, etapeId: t.etapeId, cerveau: t.cerveau, profondeur: t.profondeur, reservee: true, depot: $json.statusCode, statutResultat: 'echec', erreurs: [{ code: 'E_INJOIGNABLE', message: 'unité injoignable' }] } }];"),
    cr("Compte-rendu : non réservée (aucune double exécution)", "return [{ json: { missionId: t.missionId, etapeId: t.etapeId, cerveau: t.cerveau, reservee: false, statutHttp: $json.statusCode, raison: String($json.body?.error ?? '').slice(0, 300) } }];"),
  ];
  W.push(workflow(IDS.worker, "DOTENDI 10 — Exécution par un worker", "Réserve une étape (bail exclusif ; refus 409 si déjà prise ou si la ressource « rendu » est occupée), appelle son unité (manager ou worker), dépose le résultat (vérifié par le noyau) ou signale l'échec, et rend un compte-rendu à l'appelant.", n, [
    ["Déclencheur (sous-workflow)", 0, "Config"], ["Config", 0, "Réserver l'étape (bail)"], ["Réserver l'étape (bail)", 0, "Réservée ?"],
    ["Réservée ?", 0, "Appeler l'unité (manager ou worker)"], ["Réservée ?", 1, "Compte-rendu : non réservée (aucune double exécution)"],
    ["Appeler l'unité (manager ou worker)", 0, "L'unité a répondu ?"], ["L'unité a répondu ?", 0, "Déposer le résultat (vérifié par le noyau)"], ["L'unité a répondu ?", 1, "Signaler l'échec"],
    ["Déposer le résultat (vérifié par le noyau)", 0, "Compte-rendu : résultat déposé"], ["Signaler l'échec", 0, "Compte-rendu : échec signalé"],
  ]));
}

mkdirSync(DIR, { recursive: true });
W.forEach((w, i) => writeFileSync(path.join(DIR, `${String(i + 1).padStart(2, "0")}-${w.id}.json`), `${JSON.stringify(w, null, 1)}\n`));
console.log(`${W.length} workflows → ${DIR} (DOTENDI : ${URL_DOTENDI})`);
