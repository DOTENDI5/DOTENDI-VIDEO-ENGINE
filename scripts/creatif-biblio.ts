// Consultation contrôlée de la bibliothèque créative : npm run creatif:biblio -- --agent <nom> [--categorie <cat>]
// Vérification complète (fiches, acces.json, grilles QC) : npm run creatif:biblio -- --verifier
// Refus par défaut : un agent absent de creatif/acces.json, ou une catégorie qu'il n'a pas, ne reçoit rien (code 2).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { type Acces, chargerBibliotheque, fichesPourAgent, validateAcces } from "../src/creatif/bibliotheque.ts";
import { type Grille, validateGrille } from "../src/creatif/qc.ts";

const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "creatif");
const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const { fiches, problemes } = chargerBibliotheque(path.join(dir, "bibliotheque"));
const acces = JSON.parse(readFileSync(path.join(dir, "acces.json"), "utf8")) as Acces;

if (args.includes("--verifier")) {
  const tous = [...problemes, ...validateAcces(acces).map((p) => `acces.json : ${p}`)];
  for (const f of readdirSync(path.join(dir, "grilles")).filter((x) => x.endsWith(".json"))) {
    const g = JSON.parse(readFileSync(path.join(dir, "grilles", f), "utf8")) as Grille;
    tous.push(...validateGrille(g).map((p) => `grilles/${f} : ${p}`));
  }
  const parStatut = Object.entries(Object.groupBy(fiches, (f) => f.statut)).map(([s, l]) => `${s} ${l?.length ?? 0}`).join(", ");
  console.log(`${fiches.length} fiches (${parStatut}), ${Object.keys(acces.agents).length} agents dans acces.json.`);
  for (const p of tous) console.log(`  - ${p}`);
  console.log(tous.length ? `${tous.length} problème(s).` : "Aucun problème.");
  process.exit(tous.length ? 1 : 0);
}

const agent = arg("--agent");
if (!agent) {
  console.error("Usage : --agent <nom> [--categorie <cat>]  |  --verifier");
  process.exit(2);
}
if (problemes.length) console.error(`Attention : ${problemes.length} fiche(s) invalide(s) écartée(s) (lancer --verifier).`);
const r = fichesPourAgent(fiches, acces, agent, { categorie: arg("--categorie") });
if ("erreur" in r) {
  console.error(`E_ACCES : ${r.erreur}`);
  process.exit(2);
}
for (const f of r.fiches) console.log(`${f.statut.padEnd(9)} ${f.categorie}/${f.id} — ${f.titre}  (creatif/bibliotheque/${f.chemin.replace(/\\/g, "/")})`);
console.log(`${r.fiches.length} fiche(s) pour ${agent}.`);
