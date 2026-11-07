// Test d'intégration RÉEL du socle de l'orchestrateur central : commande de test → n8n 08 (ORCHESTRATOR) → API DOTENDI
// (validation, identifiant, enregistrement, routage) → n8n 02/03 → manager mg-motion-design → résultat enregistré →
// suivi par n8n 08. Aucun rendu, aucune dépense. Données de test identifiables : client « test-socle », test: true.
// Prérequis : DOTENDI (npm run editor, port 3000) et l'instance n8n de test (port 5690) avec les workflows 01–08.
// Usage : node --no-warnings scripts/commandes-e2e.ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { racineCommandes } from "../src/commandes/service.ts";
import { racineMissions } from "../src/missions/service.ts";

const N8N = process.env.N8N_URL ?? "http://127.0.0.1:5690";
const DOTENDI = process.env.DOTENDI_URL ?? "http://127.0.0.1:3000";
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const verifs: { id: string; ok: boolean; detail: string }[] = [];
const verifier = (id: string, ok: boolean, detail: string) => {
  verifs.push({ id, ok, detail });
  console.log(`${ok ? "OK  " : "ÉCHEC"} ${id} — ${detail}`);
};
const SECRETS = JSON.parse(readFileSync(path.join("workspace", "orchestration", "n8n-test", "secrets-webhooks.json"), "utf8")) as { entete: string; commande: string; statut: string };
/** En-tête d'authentification des webhooks du 08 (secret lu hors Git, jamais affiché). */
const authWebhook = (url: string): Record<string, string> => (url.endsWith("/webhook/dotendi/commande") ? { [SECRETS.entete]: SECRETS.commande } : url.endsWith("/webhook/dotendi/commande-statut") ? { [SECRETS.entete]: SECRETS.statut } : {});
const post = async (url: string, corps: unknown, entetes: Record<string, string> = {}) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...authWebhook(url), ...entetes }, body: JSON.stringify(corps) });
  return { status: r.status, json: (await r.json().catch(() => null)) as Record<string, unknown> | null };
};
const suivi = (commandeId: string) => post(`${N8N}/webhook/dotendi/commande-statut`, { commandeId });
const attendreStatut = async (commandeId: string, attendus: string[], delaiMs = 60_000) => {
  const fin = Date.now() + delaiMs;
  let dernier: Record<string, unknown> | null = null;
  while (Date.now() < fin) {
    dernier = (await suivi(commandeId)).json;
    if (attendus.includes(String(dernier?.statut))) return dernier;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return dernier;
};
const commande = (extra: Record<string, unknown> = {}) => ({
  contrat: "dotendi.commande/1", client: { id: "test-socle", nom: "Client de test du socle" }, service: "motion-design",
  objectif: `[TEST SOCLE ${RUN}] Annonce d'un jus de bissap`, brief: "Commande de test : annonce courte d'un nouveau jus de bissap pour une page Facebook.",
  parametres: { styleId: "motion-neon-glow", texte: "Nouveau bissap", sousTexte: "Dès lundi", format: "vertical", dureeSec: 6 },
  cleIdempotence: `test-socle-${RUN}-nominal`, test: true, origine: "e2e-n8n", ...extra,
});

const debut = Date.now();
for (const [nom, url] of [["DOTENDI", `${DOTENDI}/api/cerveaux`], ["n8n", `${N8N}/healthz`]]) {
  const r = await fetch(url).catch(() => null);
  if (!r) throw new Error(`${nom} injoignable (${url})`);
}

// 1–4. Réception, validation, identifiant, enregistrement, transmission au manager.
const a = await post(`${N8N}/webhook/dotendi/commande`, commande());
const cmd = a.json as { commandeId: string; statut: string; missionId: string; manager: string; deja: boolean } | null;
verifier("reception-n8n", a.status === 201 && cmd?.statut === "transmise", `HTTP ${a.status}, statut ${cmd?.statut}, manager ${cmd?.manager}`);
verifier("identifiant-unique", /^cmd-\d{8}-test-socle-[0-9a-f]{6}$/.test(cmd?.commandeId ?? ""), String(cmd?.commandeId));
verifier("mission-creee", Boolean(cmd?.missionId), String(cmd?.missionId));

// 5–7. Retour structuré du manager, enregistrement, statut final (lus par n8n 08 « suivi »).
const fin = await attendreStatut(cmd!.commandeId, ["planifiee", "a_completer", "refusee_par_manager", "bloquee"]);
const rm = fin?.resultatManager as { decision: string; distribution: { worker: string }[]; verifications: { id: string; ok: boolean }[]; simule: boolean; estimation: { renduSec: number | null; base: number } } | null;
verifier("statut-final", fin?.statut === "planifiee", `statut ${fin?.statut}`);
verifier("retour-manager", rm?.decision === "pret" && rm.distribution[0]?.worker === "cr-motion-design", `décision ${rm?.decision}, distribution ${rm?.distribution.map((x) => x.worker).join(",")}`);
verifier("verifications-manager", Boolean(rm?.verifications.length && rm.verifications.every((x) => x.ok)), (rm?.verifications ?? []).map((x) => `${x.ok ? "ok" : "KO"} ${x.id}`).join(", "));
verifier("non-simule", rm?.simule === false, `simule = ${rm?.simule}`);
// Historique : création, puis changements de statut observés (un état intermédiaire « chez_le_manager » peut être vu
// pendant l'exécution du manager), puis résultat enregistré une seule fois.
const hist = readFileSync(path.join(racineCommandes(), cmd!.commandeId, "evenements.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { type: string; details: { de?: string; vers?: string } });
const chaine = hist.filter((x) => x.type === "statut_change").map((x) => `${x.details.de}→${x.details.vers}`);
const chaineOk = chaine.length >= 1 && chaine.at(-1)!.endsWith("→planifiee") && chaine.every((x, k) => k === 0 ? x.startsWith("transmise→") : x.startsWith(`${chaine[k - 1].split("→")[1]}→`));
verifier("historique-commande", JSON.stringify(hist.slice(0, 3).map((x) => x.type)) === JSON.stringify(["commande_validee", "service_determine", "transmise_au_manager"]) && chaineOk && hist.filter((x) => x.type === "resultat_manager_enregistre").length === 1 && hist.at(-1)!.type === "resultat_manager_enregistre", `${hist.slice(0, 3).map((x) => x.type).join(" → ")} → ${chaine.join(", ")} → résultat enregistré`);

// Contrôle sur disque, indépendant de n8n : commande, mission, tentative, fichiers de tâche et de résultat, acteur n8n.
const c = JSON.parse(readFileSync(path.join(racineCommandes(), cmd!.commandeId, "commande.json"), "utf8"));
const m = JSON.parse(readFileSync(path.join(racineMissions(), cmd!.missionId, "mission.json"), "utf8"));
const e = m.etapes.find((x: { id: string }) => x.id === "manager");
const t1 = path.join(racineMissions(), cmd!.missionId, "etapes", "manager", "t1");
verifier("disque-commande", c.statut === "planifiee" && c.resultatManager?.decision === "pret" && c.test === true, `commande.json : ${c.statut}, test=${c.test}`);
verifier("disque-mission", m.statut === "planifiee" && e?.statut === "terminee" && e?.tentatives === 1 && m.parametres.commandeId === c.id, `mission ${m.statut}, étape manager ${e?.statut} en ${e?.tentatives} tentative(s)`);
verifier("disque-tache-resultat", existsSync(path.join(t1, "tache.json")) && existsSync(path.join(t1, "resultat.json")), t1);
const ev = readFileSync(path.join(racineMissions(), cmd!.missionId, "evenements.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
verifier("execution-par-n8n", ev.some((x: { type: string; acteur: string }) => x.acteur === "n8n" && /reserv/.test(x.type)), ev.map((x: { type: string; acteur: string }) => `${x.type}/${x.acteur}`).join(" "));

// Idempotence : le même envoi rend la même commande et la même mission, sans second traitement.
const b = await post(`${N8N}/webhook/dotendi/commande`, commande());
verifier("idempotence", b.status === 200 && b.json?.deja === true && b.json?.commandeId === cmd!.commandeId && b.json?.missionId === cmd!.missionId, `HTTP ${b.status}, deja=${b.json?.deja}`);

// Refus : commande invalide → 400 renvoyé par n8n, consignée dans refus.jsonl, aucune commande créée.
const refusAvant = existsSync(path.join(racineCommandes(), "refus.jsonl")) ? readFileSync(path.join(racineCommandes(), "refus.jsonl"), "utf8").split("\n").filter(Boolean).length : 0;
const r = await post(`${N8N}/webhook/dotendi/commande`, { contrat: "dotendi.commande/1", service: "motion-design", test: true });
const refusApres = readFileSync(path.join(racineCommandes(), "refus.jsonl"), "utf8").split("\n").filter(Boolean).length;
verifier("refus-commande-invalide", r.status === 400 && /client|objectif|brief/.test(String(r.json?.erreur)) && refusApres === refusAvant + 1, `HTTP ${r.status} : ${String(r.json?.erreur).slice(0, 120)}`);

// Service sans manager construit : enregistrée, « service indisponible », aucune mission.
const s = await post(`${N8N}/webhook/dotendi/commande`, commande({ service: "montage-video", cleIdempotence: `test-socle-${RUN}-montage` }));
verifier("service-indisponible", s.status === 201 && s.json?.statut === "service_indisponible" && !s.json?.missionId, `HTTP ${s.status}, statut ${s.json?.statut}`);

// Commande incomplète : le manager signale ce qui manque, sans rien distribuer.
const i = await post(`${N8N}/webhook/dotendi/commande`, commande({ cleIdempotence: `test-socle-${RUN}-incomplete`, parametres: { styleId: "motion-neon-glow", format: "vertical", dureeSec: 6 } }));
const iFin = await attendreStatut(String(i.json?.commandeId), ["a_completer", "planifiee", "bloquee"]);
verifier("commande-incomplete", iFin?.statut === "a_completer" && (iFin.resultatManager as { distribution: unknown[] }).distribution.length === 0, `statut ${iFin?.statut}`);

// Suivi d'une commande inconnue, et accès direct sans clé.
const inconnue = await suivi("cmd-inexistante");
verifier("suivi-inconnu", inconnue.status === 404, `HTTP ${inconnue.status}`);
const sansCle = await post(`${DOTENDI}/api/commandes`, commande());
verifier("api-sans-cle", sansCle.status === 401, `HTTP ${sansCle.status}`);

const reussis = verifs.filter((v) => v.ok).length;
const rapport = { le: new Date().toISOString(), run: RUN, dureeSec: Math.round((Date.now() - debut) / 1000), reussis, total: verifs.length, commandeId: cmd?.commandeId, missionId: cmd?.missionId, verifs };
mkdirSync(path.join("workspace", "orchestration"), { recursive: true });
const f = path.join("workspace", "orchestration", `rapport-commandes-${RUN}.json`);
writeFileSync(f, JSON.stringify(rapport, null, 1));
console.log(`\n${reussis}/${verifs.length} vérifications en ${rapport.dureeSec} s → ${f}`);
if (reussis !== verifs.length) process.exitCode = 1;
