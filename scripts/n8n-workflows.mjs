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
export const IDS = { reception: "DtdReception0001", orchestrer: "DtdOrchestrer001", etape: "DtdExecEtape0001", validation: "DtdValidation001", cloture: "DtdCloture000001", surveillance: "DtdSurveillanc01", erreurs: "DtdErreurs000001" };
const CRED = { httpHeaderAuth: { id: "DtdCleOrch000001", name: "DOTENDI orchestrateur" } };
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
const webhook = (name, p, responseMode = "responseNode") => node(name, "n8n-nodes-base.webhook", 2, { httpMethod: "POST", path: p, responseMode, options: {} }, { webhookId: `dotendi-${p.replace(/\//g, "-")}` });
const repondre = (name, expr, statusExpr = 200) => node(name, "n8n-nodes-base.respondToWebhook", 1.1, { respondWith: "json", responseBody: expr, options: { responseCode: statusExpr } });
const egal = (name, left, right, type = "string") => node(name, "n8n-nodes-base.if", 2.2, {
  conditions: { options: { caseSensitive: true, leftValue: "", typeValidation: "loose", version: 2 }, conditions: [{ id: `${name}-c`, leftValue: left, rightValue: right, operator: { type, operation: "equals" } }], combinator: "and" }, options: {},
});
const switchType = (name, valeurs) => node(name, "n8n-nodes-base.switch", 3.2, {
  rules: { values: valeurs.map((v) => ({ conditions: { options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 }, conditions: [{ leftValue: "={{ $json.type }}", rightValue: v, operator: { type: "string", operation: "equals" } }], combinator: "and" }, renameOutput: true, outputKey: v })) },
  options: { fallbackOutput: "none" },
});
const noop = (name) => node(name, "n8n-nodes-base.noOp", 1, {});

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

mkdirSync(DIR, { recursive: true });
W.forEach((w, i) => writeFileSync(path.join(DIR, `${String(i + 1).padStart(2, "0")}-${w.id}.json`), `${JSON.stringify(w, null, 1)}\n`));
console.log(`${W.length} workflows → ${DIR} (DOTENDI : ${URL_DOTENDI})`);
