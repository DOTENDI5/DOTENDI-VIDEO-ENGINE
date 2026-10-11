// Actualise le catalogue de la bibliothèque : npm run catalog
// Analyse les fichiers de public/assets/ (nouveaux ou modifiés), applique asset-metadata.json,
// écrit public/assets/asset-catalog.json et affiche le rapport (absents, doublons, formats, manques).
import path from "node:path";
import { buildCatalog } from "../src/library/catalog-build.ts";

const root = path.resolve(import.meta.dirname, "..");
const catalog = await buildCatalog({
  publicDir: path.join(root, "public"),
  cacheDir: path.join(root, "public", "assets", ".cache", "vignettes"),
  systemFontsDir: process.platform === "win32" ? "C:\\Windows\\Fonts" : null,
  onProgress: (done, total, file) => process.stdout.write(`\r[${done + 1}/${total}] ${file.slice(-70).padEnd(70)}`),
});
const r = catalog.report;
console.log(`\n\nCatalogue écrit : public/assets/asset-catalog.json (${catalog.assets.length} ressources)`);
console.log("Par type :", Object.entries(r.counts).map(([k, v]) => `${k} ${v}`).join(", "));
const section = (title: string, lines: string[]) => {
  console.log(`\n${title} (${lines.length})`);
  for (const l of lines.slice(0, 30)) console.log(`  - ${l}`);
};
section("Fichiers décrits dans asset-metadata.json mais ABSENTS", r.missingFiles);
section("Fichiers ignorés", r.unsupported.map((u) => `${u.path} : ${u.reason}`));
section("Doublons (même contenu)", r.duplicates.map((d) => d.paths.join("  =  ")));
section("Erreurs d'analyse", r.errors.map((e) => `${e.path} : ${e.error}`));
section("Métadonnées incomplètes", r.incomplete.map((i) => `${i.path} : ${i.missing.join(", ")}`));
