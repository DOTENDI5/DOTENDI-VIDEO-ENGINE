// Cerveaux : unités indépendantes décrites par une carte (creatif/cerveaux/<id>.json) et exécutées par un moteur
// interchangeable. Un cerveau reçoit une Tache et rend un Resultat ; il ne lit ni n'écrit l'état de la mission.
// Moteurs : « deterministe » (code testé : rendu, contrôles), « claude-cli » (texte créatif, désactivé tant que
// DOTENDI_LLM ne vaut pas « claude-cli »), et « fixture » (rejeu d'un scénario enregistré, toujours marqué simulé).
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { chargerBibliotheque, fichesPourAgent, type Acces } from "../creatif/bibliotheque.ts";
import { controleContraste, controleDebitVoixOff, controleDuree, controleMotsParLigne, controleSansPrix, type ControleQC } from "../creatif/qc.ts";
import type { Script } from "../creatif/schemas.ts";
import { presetById } from "../motion/library.ts";
import type { MotionParams } from "../motion/schema.ts";
import { formatSize } from "../motion/schema.ts";
import { defaultSettings } from "../editor/presets.ts";
import { measureLoudness, verifyExport } from "../server/media.ts";
import { runPresetExport } from "../server/motion-export.ts";
import { chargerStyles } from "../motion-pack/catalogue.ts";
import { lireEntreeMotionDesign, produire, type ResultatMotionDesign } from "../motion-pack/cerveau.ts";
import { controlerMotionDesign } from "../motion-pack/controle.ts";
import { analyserCommandeMotion, WORKER_MOTION, type EntreeManager } from "../managers/motion-design.ts";
import { ROOT, UserError } from "../server/paths.ts";
import { CONTRAT_RESULTAT, SORTIES, TacheSchema, type CerveauAvecSortie, type Resultat, type Tache } from "./contrats.ts";

export const CarteSchema = z.object({
  id: z.string(),
  nom: z.string(),
  fonction: z.string(),
  mission: z.string(),
  statut: z.enum(["disponible", "partiel", "indisponible"]),
  raisonStatut: z.string(),
  moteur: z.enum(["deterministe", "claude-cli", "aucun"]),
  modes: z.array(z.string()),
  entree: z.array(z.string()),
  sortie: z.string(),
  competences: z.array(z.string()),
  ressourcesDocumentaires: z.array(z.string()),
  regles: z.array(z.string()),
  interdictions: z.array(z.string()),
  criteresQualite: z.array(z.string()),
  transmettreQuand: z.array(z.string()),
  validationHumaine: z.array(z.string()),
  delaiSec: z.number().int().min(10).max(3600),
  ressource: z.string().nullable(),
});
export type Carte = z.infer<typeof CarteSchema>;

export const dossierCartes = () => process.env.DOTENDI_CERVEAUX_DIR ?? path.join(ROOT, "creatif", "cerveaux");

export const cartesCerveaux = (): Carte[] =>
  readdirSync(dossierCartes()).filter((f) => f.endsWith(".json")).map((f) => {
    const r = CarteSchema.safeParse(JSON.parse(readFileSync(path.join(dossierCartes(), f), "utf8")));
    if (!r.success) throw new Error(`Carte de cerveau invalide (${f}) : ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`);
    return r.data;
  });

export const carteCerveau = (id: string): Carte => {
  const c = cartesCerveaux().find((x) => x.id === id);
  if (!c) throw new UserError(`Cerveau inconnu : ${id}`, 404);
  return c;
};

// ---------- Enveloppe de résultat ----------
type Brut = Pick<Resultat, "statut" | "sortie"> & Partial<Pick<Resultat, "faits" | "hypotheses" | "recommandations" | "erreurs" | "actionsSensibles">> & { appelsLlm?: number; coutUsd?: number | null; renduSec?: number };

const envelopper = (t: Tache, b: Brut, debut: number, simule: boolean): Resultat => ({
  contrat: CONTRAT_RESULTAT, missionId: t.missionId, etapeId: t.etapeId, cerveau: t.cerveau, tentative: t.tentative, jeton: t.jeton,
  statut: b.statut, sortie: b.sortie, faits: b.faits ?? [], hypotheses: b.hypotheses ?? [], recommandations: b.recommandations ?? [],
  erreurs: b.erreurs ?? [], actionsSensibles: b.actionsSensibles ?? [], simule,
  cout: { dureeMs: Date.now() - debut, appelsLlm: b.appelsLlm ?? 0, coutUsd: b.coutUsd ?? null, renduSec: b.renduSec ?? 0 },
});
const echec = (code: string, message: string): Brut => ({ statut: "echec", sortie: null, erreurs: [{ code, message }] });

// ---------- Moteurs déterministes ----------
const textesScript = (s: Script) => [s.hook, ...s.repliques.map((r) => r.texte), s.cta];

const controleScript = (e: Record<string, unknown>): Brut => {
  const s = e.script as Script;
  const bornes = presetById("recette-etapes")!.durationSec;
  const controles: ControleQC[] = [
    controleSansPrix(textesScript(s)),
    controleMotsParLigne(s.repliques.map((r) => r.texte), 7),
    controleDuree(s.dureeCibleSec, { min: bornes[0], max: bornes[1] }),
    { id: "cta-present", ok: Boolean(s.cta.trim()), message: s.cta.trim() ? `CTA : « ${s.cta} »` : "Aucun appel à l'action." },
  ];
  if (s.repliques.some((r) => r.voixOff)) controles.push(controleDebitVoixOff(s));
  const ko = controles.filter((c) => !c.ok);
  return {
    statut: "ok",
    sortie: { mode: "script", controles, notes: null, decision: ko.length ? "a_corriger" : "conforme", corrections: ko.map((c) => ({ cible: "scenario", demande: c.message })), blocagesLivraison: [] },
    faits: controles.map((c) => `${c.ok ? "ok" : "échec"} ${c.id} : ${c.message}`),
    hypotheses: ["Aucune note créative : ce contrôle est déterministe (pas d'évaluateur créatif), le jugement reste humain."],
  };
};

/** Contrôle de la vidéo : mesures REFAITES indépendamment du cerveau de production (on ne croit pas son rapport). */
const controleVideo = async (e: Record<string, unknown>): Promise<Brut> => {
  const p = e.params as MotionParams;
  const video = String(e.video ?? "");
  if (!existsSync(video)) return echec("E_ENTREE_INVALIDE", `Vidéo introuvable : ${video}`);
  const { width, height } = formatSize(p.format);
  const a = defaultSettings().audio;
  const check = await verifyExport(video, { width, height, durationSec: p.durationSec, fps: p.fps, expectAudio: Boolean(p.music) });
  const sonie = p.music ? await measureLoudness(video) : null;
  const controles: ControleQC[] = [
    { id: "format", ok: check.ok, message: check.ok ? `${check.width}×${check.height}, ${check.durationSec.toFixed(2)} s, ${check.videoCodec}/${check.audioCodec ?? "sans son"}` : check.problems.join(" ") },
    controleContraste(p.palette.text, p.palette.background),
    controleSansPrix([...Object.values(p.texts), ...p.items, p.brand]),
  ];
  if (p.music) {
    controles.push({ id: "sonie", ok: sonie !== null && Math.abs(sonie.integratedLufs - a.targetLufs) <= 1, message: sonie ? `${sonie.integratedLufs} LUFS (objectif ${a.targetLufs} ±1)` : "mesure impossible" });
    controles.push({ id: "crete", ok: sonie !== null && sonie.truePeakDb <= a.truePeakDb, message: sonie ? `${sonie.truePeakDb} dBTP (maximum ${a.truePeakDb})` : "mesure impossible" });
  }
  const ko = controles.filter((c) => !c.ok);
  const cible = (id: string) => (id === "contraste" || id === "sans-prix" ? "direction-motion" : "production");
  const blocages = (e.livraison as { raisons?: string[] } | undefined)?.raisons ?? [];
  return {
    statut: "ok",
    sortie: { mode: "video", controles, notes: null, decision: ko.length ? "a_corriger" : "conforme", corrections: ko.map((c) => ({ cible: cible(c.id), demande: `${c.id} : ${c.message}` })), blocagesLivraison: blocages },
    faits: controles.map((c) => `${c.ok ? "ok" : "échec"} ${c.id} : ${c.message}`),
    hypotheses: ["Notes créatives non attribuées : aucun évaluateur créatif automatique ; visionnage et écoute humains requis."],
    recommandations: blocages.length ? [`Livraison bloquée : ${blocages.join(" ; ")}`] : [],
  };
};

const production = async (t: Tache): Promise<Brut> => {
  const logs: string[] = [];
  const rapport = await runPresetExport(t.entree.params, { signal: new AbortController().signal, progress: () => {}, log: async (m) => void logs.push(m) }, t.espace);
  if (!rapport) return echec("E_EXECUTION", "Rendu annulé.");
  return {
    statut: "ok",
    sortie: { video: rapport.output, rapportExport: `${rapport.output}.controle.json`, livraison: rapport.livraison },
    faits: [`MP4 exporté : ${rapport.output}`, ...(rapport.loudness ? [`sonie ${rapport.loudness.integratedLufs} LUFS, crête ${rapport.loudness.truePeakDb} dBTP`] : []), ...rapport.problems.map((x) => `problème : ${x}`)],
    renduSec: rapport.elapsedMs / 1000,
  };
};

/** Cerveau Motion Design : plan justifié puis rendu réel ; « besoin humain » si le style ou le texte manquent. */
const motionDesign = async (t: Tache): Promise<Brut> => {
  const e = lireEntreeMotionDesign(t.entree);
  if ("problemes" in e) return echec("E_ENTREE_INVALIDE", e.problemes.join(" "));
  // Une correction humaine ou du contrôle qualité est transmise telle quelle : elle ne change pas les réglages seule.
  try {
    const r = await produire(e.entree, t.espace, `${t.missionId}:${t.tentative}`);
    return {
      statut: "ok",
      sortie: r as unknown as Record<string, unknown>,
      faits: [`MP4 rendu : ${r.video} (${r.rendu.images} images, ${(r.rendu.dureeRenduMs / 1000).toFixed(1)} s de rendu)`, ...r.plan.retenus.map((x) => `retenu — ${x.element} : ${x.valeur} (${x.raison})`), ...r.reperesSons.map((x) => `son ${x.categorie} « ${x.nom} » à ${x.t} s (${x.raison})`)],
      hypotheses: [...r.plan.reglesDotendi.map((x) => `règle DOTENDI (hors pack) : ${x}`), ...(r.reperesSons.length ? ["Sons choisis par catégorie et calés sur le mouvement : non écoutés."] : [])],
      recommandations: [...r.plan.avertissements, ...r.plan.ecartes.map((x) => `écarté — ${x.element} : ${x.raison}`), ...(t.corrections.length ? [`Corrections reçues (à appliquer en modifiant la demande) : ${t.corrections.join(" | ")}`] : [])],
      renduSec: r.rendu.dureeRenduMs / 1000,
    };
  } catch (err) {
    if ((err as { besoinHumain?: boolean }).besoinHumain) return { statut: "besoin_humain", sortie: null, recommandations: [(err as Error).message] };
    throw err;
  }
};

const controleMotion = async (t: Tache): Promise<Brut> => {
  const e = lireEntreeMotionDesign(t.entree.demande);
  if ("problemes" in e) return echec("E_ENTREE_INVALIDE", e.problemes.join(" "));
  const prod = t.entree.production as unknown as ResultatMotionDesign;
  if (!prod?.video || !existsSync(prod.video)) return echec("E_ENTREE_INVALIDE", "Vidéo de l'étape motion design introuvable.");
  const fiche = chargerStyles().find((x) => x.id === prod.plan.styleId);
  if (!fiche) return echec("E_ENTREE_INVALIDE", `Style ${prod.plan.styleId} absent de la bibliothèque.`);
  const q = await controlerMotionDesign(e.entree, prod, fiche);
  return { statut: "ok", sortie: q, faits: q.controles.map((c) => `${c.ok ? "ok" : "échec"} ${c.id} : ${c.message}`), hypotheses: ["Aucune note créative automatique : le jugement esthétique reste humain."], recommandations: q.blocagesLivraison.map((x) => `Livraison bloquée : ${x}`) };
};

const managerMotion = async (t: Tache): Promise<Brut> => {
  const a = analyserCommandeMotion(t.entree as unknown as EntreeManager, carteCerveau(WORKER_MOTION));
  return {
    statut: "ok", sortie: a,
    faits: a.verifications.map((x) => `${x.ok ? "ok" : "échec"} ${x.id} : ${x.message}`),
    hypotheses: a.estimation.renduSec === null ? [] : [`Durée de rendu estimée ≈ ${a.estimation.renduSec} s (${a.estimation.methode}).`],
    recommandations: a.decision === "pret" ? ["Commande distribuable : ouvrir la production motion-design après approbation."] : a.manquants.map((x) => `À fournir : ${x}`),
  };
};

const DETERMINISTES: Record<string, (t: Tache) => Promise<Brut>> = {
  "mg-motion-design": managerMotion,
  "cr-production": production,
  "cr-motion-design": motionDesign,
  "cr-controle-creatif": async (t) => (t.mode === "video" ? controleVideo(t.entree) : t.mode === "motion-design" ? controleMotion(t) : controleScript(t.entree)),
};

// ---------- Moteur « fixture » (rejeu) ----------
/**
 * Rejoue une sortie enregistrée : `<source>/<etape>.t<tentative>.json`, sinon `<etape>.corr<n>.json` (n = nombre de
 * corrections reçues), sinon `<etape>.json`. Un fichier peut aussi décrire un échec ({ "__echec": code }), une sortie
 * volontairement incomplète, ou un délai ({ "__attenteMs": n }) pour les tests de panne. L'identifiant de mission est
 * reporté dans le brief et le script rejoués (seule adaptation). Sans fichier pour l'étape : null (moteur réel).
 */
const fixture = async (t: Tache, source: string): Promise<Brut | null> => {
  const noms = [`${t.etapeId}.t${t.tentative}.json`, `${t.etapeId}.corr${t.corrections.length}.json`, `${t.etapeId}.json`];
  const f = noms.map((n) => path.join(source, n)).find((x) => existsSync(x));
  if (!f) return null;
  const x = JSON.parse(readFileSync(f, "utf8")) as Record<string, unknown>;
  if (typeof x.__attenteMs === "number") await new Promise((r) => setTimeout(r, x.__attenteMs as number));
  if (typeof x.__echec === "string") return echec(x.__echec, String(x.message ?? "échec rejoué"));
  const sortie = JSON.parse(JSON.stringify(x.sortie ?? x)) as Record<string, unknown>;
  for (const k of ["brief", "script"]) if (sortie[k] && typeof sortie[k] === "object") (sortie[k] as { dossierId: string }).dossierId = t.missionId;
  return { statut: "ok", sortie, faits: [`Sortie rejouée depuis ${path.basename(f)} (simulation, aucun cerveau réel)`], hypotheses: (x.hypotheses as string[]) ?? [] };
};

// ---------- Moteur « claude-cli » ----------
/** Consigne complète du cerveau : carte, règles, fiches autorisées de la bibliothèque, entrée et format de sortie. */
export const consigneCerveau = (carte: Carte, t: Tache) => {
  const acces = JSON.parse(readFileSync(path.join(ROOT, "creatif", "acces.json"), "utf8")) as Acces;
  const biblio = chargerBibliotheque(path.join(ROOT, "creatif", "bibliotheque"));
  const r = fichesPourAgent(biblio.fiches, acces, carte.id);
  const fiches = "fiches" in r ? r.fiches.slice(0, 12).map((f) => `### ${f.titre} (${f.statut})\n${f.corps.slice(0, 1200)}`).join("\n\n") : "(aucune fiche autorisée)";
  return [
    `Tu es ${carte.nom} (${carte.id}) de DR STUDIO. Fonction : ${carte.fonction}. Mission : ${carte.mission}`,
    `Règles :\n- ${carte.regles.join("\n- ")}`,
    `Interdictions :\n- ${carte.interdictions.join("\n- ")}`,
    `Critères de qualité :\n- ${carte.criteresQualite.join("\n- ")}`,
    `Fiches de la bibliothèque autorisées :\n${fiches}`,
    `Tâche (mode ${t.mode ?? "standard"}, tentative ${t.tentative}) — entrée :\n${JSON.stringify(t.entree, null, 1)}`,
    t.corrections.length ? `Corrections à appliquer :\n- ${t.corrections.join("\n- ")}` : "",
    `Réponds UNIQUEMENT par un objet JSON : { "sortie": <format ${carte.sortie}>, "faits": [], "hypotheses": [], "recommandations": [], "actionsSensibles": [] }. Format de "sortie" (schéma JSON) : ${JSON.stringify(z.toJSONSchema(SORTIES[carte.id as CerveauAvecSortie] ?? z.object({})))}. Sépare les faits observés des hypothèses. Si l'entrée ne permet pas de travailler, réponds { "besoinHumain": "<question>" }.`,
  ].filter(Boolean).join("\n\n");
};

const extraireJson = (texte: string) => {
  const bloc = /```(?:json)?\s*([\s\S]*?)```/.exec(texte)?.[1] ?? texte;
  const debut = bloc.indexOf("{");
  const fin = bloc.lastIndexOf("}");
  return JSON.parse(bloc.slice(debut, fin + 1)) as Record<string, unknown>;
};

const claudeCli = (carte: Carte, t: Tache): Promise<Brut> => {
  if (process.env.DOTENDI_LLM !== "claude-cli") return Promise.resolve(echec("E_CERVEAU_INDISPONIBLE", `Moteur LLM non autorisé : définir DOTENDI_LLM=claude-cli pour exécuter ${carte.id} (consomme le quota Claude).`));
  const bin = process.env.DOTENDI_CLAUDE_BIN ?? "claude";
  const args = ["-p", "--output-format", "json", "--disallowedTools", "Bash", "Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch", ...(process.env.DOTENDI_LLM_MODELE ? ["--model", process.env.DOTENDI_LLM_MODELE] : [])];
  return new Promise((resolve) => {
    const child = spawn(bin, args, { cwd: ROOT, shell: process.platform === "win32" && !bin.endsWith(".exe"), stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    const minuteur = setTimeout(() => child.kill(), carte.delaiSec * 1000);
    child.stdout.on("data", (d: Buffer) => (out += d.toString("utf8")));
    child.stderr.on("data", (d: Buffer) => (err += d.toString("utf8")));
    child.on("error", (e) => (clearTimeout(minuteur), resolve(echec("E_CERVEAU_INDISPONIBLE", `claude introuvable : ${e.message}`))));
    child.on("close", (code) => {
      clearTimeout(minuteur);
      try {
        const env = JSON.parse(out) as { result?: string; is_error?: boolean; total_cost_usd?: number };
        if (code !== 0 || env.is_error || typeof env.result !== "string") return resolve({ ...echec("E_EXECUTION", `claude a échoué (code ${code}) : ${(env.result ?? err).slice(0, 500)}`), coutUsd: env.total_cost_usd ?? null, appelsLlm: 1 });
        const j = extraireJson(env.result);
        const base = { appelsLlm: 1, coutUsd: env.total_cost_usd ?? null };
        if (typeof j.besoinHumain === "string") return resolve({ ...base, statut: "besoin_humain", sortie: null, recommandations: [j.besoinHumain] });
        resolve({ ...base, statut: "ok", sortie: (j.sortie ?? null) as Record<string, unknown> | null, faits: (j.faits as string[]) ?? [], hypotheses: (j.hypotheses as string[]) ?? [], recommandations: (j.recommandations as string[]) ?? [], actionsSensibles: (j.actionsSensibles as Resultat["actionsSensibles"]) ?? [] });
      } catch (e) {
        resolve({ ...echec("E_SORTIE_INVALIDE", `Réponse illisible : ${(e as Error).message}. Début : ${out.slice(0, 300)}`), appelsLlm: 1 });
      }
    });
    child.stdin.end(consigneCerveau(carte, t));
  });
};

// ---------- Point d'entrée ----------
/** Exécute un cerveau sur une tâche. Ne touche jamais à l'état de la mission : le résultat est rendu à l'appelant. */
export const executerCerveau = async (cerveauId: string, raw: unknown, executeur: { type: "fixture"; source: string } | null = null): Promise<Resultat> => {
  const debut = Date.now();
  const p = TacheSchema.safeParse(raw);
  if (!p.success) throw new UserError(`Tâche invalide : ${p.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`, 400);
  const t = p.data;
  if (t.cerveau !== cerveauId) throw new UserError(`Tâche destinée à ${t.cerveau}, pas à ${cerveauId}.`, 400);
  const carte = carteCerveau(cerveauId);
  if (executeur) {
    // Rejeu limité aux dossiers du projet (scénarios de test) : aucun fichier extérieur n'est lu.
    if (executeur.type !== "fixture" || !path.resolve(executeur.source).startsWith(path.resolve(ROOT))) throw new UserError("Exécuteur de remplacement refusé : rejeu « fixture » d'un dossier du projet seulement.", 400);
    const rejoue = await fixture(t, executeur.source);
    // Aucune sortie enregistrée pour cette étape : le moteur réel du cerveau s'exécute (résultat non simulé).
    if (rejoue) return envelopper(t, rejoue, debut, true);
  }
  if (carte.statut === "indisponible" || carte.moteur === "aucun") return envelopper(t, echec("E_CERVEAU_INDISPONIBLE", `${carte.id} indisponible : ${carte.raisonStatut}`), debut, false);
  try {
    const brut = carte.moteur === "deterministe" ? await DETERMINISTES[carte.id](t) : await claudeCli(carte, t);
    return envelopper(t, brut, debut, false);
  } catch (e) {
    return envelopper(t, echec("E_EXECUTION", (e as Error).message), debut, false);
  }
};
