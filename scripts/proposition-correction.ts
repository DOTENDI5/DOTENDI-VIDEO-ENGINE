// PROPOSITION de correction d'une commande Motion Design, rendue et contrôlée dans un dossier À PART : la mission, la
// commande et leurs statuts ne sont PAS modifiés (aucune décision n'est prise à la place d'un humain). Sert à montrer
// à l'administrateur l'effet d'une correction avant qu'il décide « corriger » dans l'interface.
// Usage : node --no-warnings scripts/proposition-correction.ts <missionId> '<JSON des paramètres modifiés>'
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chargerStyles } from "../src/motion-pack/catalogue.ts";
import { produire } from "../src/motion-pack/cerveau.ts";
import { controlerMotionDesign } from "../src/motion-pack/controle.ts";

const [missionId, json] = process.argv.slice(2);
const modifs = JSON.parse(json ?? "{}") as Record<string, unknown>;
const racine = path.join("workspace", "missions", missionId, "etapes", "motion-design");
const tache = JSON.parse(readFileSync(path.join(racine, "t1", "tache.json"), "utf8")) as { entree: Record<string, unknown> };
const entree = structuredClone(tache.entree) as Record<string, unknown> & { couleurs?: Record<string, string> };
for (const [k, v] of Object.entries(modifs)) entree[k] = k === "couleurs" ? { ...(entree.couleurs ?? {}), ...(v as object) } : v;
const espace = path.join("workspace", "propositions", missionId, new Date().toISOString().replace(/[:.]/g, "-"));
mkdirSync(espace, { recursive: true });
const prod = await produire(entree as never, espace, `proposition-${missionId}`);
const fiche = chargerStyles().find((s) => s.id === (prod as { plan: { styleId: string } }).plan.styleId)!;
const qc = await controlerMotionDesign(entree as never, prod as never, fiche);
writeFileSync(path.join(espace, "proposition.json"), JSON.stringify({ missionId, modifs, video: (prod as { video: string }).video, qc }, null, 1));
console.log(JSON.stringify({ video: (prod as { video: string }).video, decision: qc.decision, echecs: qc.controles.filter((c: { ok: boolean }) => !c.ok).map((c: { id: string; message: string }) => `${c.id} : ${c.message}`), reussis: qc.controles.filter((c: { ok: boolean }) => c.ok).length }, null, 1));
