// Inventaire des ressources pour le système de production DR STUDIO.
//   node --no-warnings scripts/studio-inventaire.ts
// Lit public/assets/asset-catalog.json (produit par `npm run catalog`, non modifié ici), vérifie la présence des
// fichiers et de quelques outils locaux, et écrit studio/inventaire/INVENTAIRE-RESSOURCES.md (fichier généré).
// Une information absente du catalogue est écrite « inconnue » : rien n'est supposé.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toolPaths } from "../src/server/tools.ts";

type License = { status?: string; name?: string | null; source?: string | null } | string | null | undefined;
export type CatalogAsset = {
  type: string;
  name: string;
  path: string;
  format?: string;
  durationSec?: number | null;
  width?: number | null;
  height?: number | null;
  fps?: number | null;
  license?: License;
  font?: { family?: string; weight?: number; italic?: boolean; missingFrenchChars?: string[] } | null;
  roleHypotheses?: { role: string; confidence: number }[];
};

/** Licence telle que documentée ; « inconnue » si rien n'est documenté. */
export const licenseText = (l: License): string => {
  if (!l) return "inconnue";
  if (typeof l === "string") return l.trim() || "inconnue";
  if (l.status === "documentee" && l.name) return l.name;
  if (l.status === "documentee") return `à vérifier (${(l.source ?? "source non précisée").replace(/\|/g, "/")})`;
  return "inconnue";
};

const cell = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v).replace(/\|/g, "/"));
const sec = (s: number | null | undefined) => (typeof s === "number" ? `${s.toFixed(s < 10 ? 2 : 1)} s` : "—");

const tool = (cmd: string, args: string[]) => {
  try {
    return execFileSync(cmd, args, { encoding: "utf8", timeout: 15000, stdio: ["ignore", "pipe", "pipe"] }).split(/\r?\n/)[0].trim();
  } catch {
    return null;
  }
};

export const buildInventory = ({ root, now = new Date() }: { root: string; now?: Date }) => {
  const catalogPath = path.join(root, "public", "assets", "asset-catalog.json");
  if (!existsSync(catalogPath)) throw new Error("Catalogue absent : lancer d'abord `npm run catalog`.");
  const catalog = JSON.parse(readFileSync(catalogPath, "utf8")) as { generatedAt?: string; assets: CatalogAsset[] };
  const assets = catalog.assets;
  // Les polices système sont cataloguées avec un chemin absolu (C:\Windows\Fonts\…).
  const fileOf = (a: CatalogAsset) => (path.isAbsolute(a.path) ? a.path : path.join(root, "public", a.path));
  const present = (a: CatalogAsset) => existsSync(fileOf(a));
  const of = (type: string) => assets.filter((a) => a.type === type).sort((a, b) => a.path.localeCompare(b.path));
  const L: string[] = [];
  const counts = new Map<string, number>();
  for (const a of assets) counts.set(a.type, (counts.get(a.type) ?? 0) + 1);
  const missingFiles = assets.filter((a) => !present(a));

  L.push("# Inventaire des ressources DR STUDIO", "");
  L.push(`> **Fichier généré** par \`node --no-warnings scripts/studio-inventaire.ts\` le ${now.toISOString().slice(0, 10)} — ne pas modifier à la main.`);
  L.push(`> Source : \`public/assets/asset-catalog.json\` (généré le ${catalog.generatedAt?.slice(0, 10) ?? "date inconnue"} par \`npm run catalog\`).`);
  L.push("> Licence « à vérifier » = provenance déduite du nom du fichier, non confirmée ; « inconnue » = rien de documenté.");
  L.push("> Avant usage commercial, une licence doit être confirmée par l'utilisateur et notée dans `public/assets/asset-metadata.json`.", "");
  L.push("## Résumé", "", "| Type | Nombre | Fichiers absents sur ce PC |", "|---|---|---|");
  for (const [t, n] of [...counts].sort()) L.push(`| ${t} | ${n} | ${assets.filter((a) => a.type === t && !present(a)).length} |`);
  L.push("", "Les dossiers `*/dr-studio/` sont des copies ou liens de `C:\\DR_STUDIO_PUB\\assets` et ne sont **pas versionnés** : sur un autre PC ils seront absents.", "");

  // Polices : une ligne par famille.
  const fams = new Map<string, CatalogAsset[]>();
  for (const a of of("font")) {
    const f = a.font?.family ?? `(famille non lue : ${a.name})`;
    fams.set(f, [...(fams.get(f) ?? []), a]);
  }
  L.push(`## Polices (${fams.size} familles, ${of("font").length} fichiers)`, "", "| Famille | Graisses / styles | Licence | Caractères français manquants | Présentes |", "|---|---|---|---|---|");
  for (const [f, list] of [...fams].sort(([a], [b]) => a.localeCompare(b))) {
    const styles = [...new Set(list.map((a) => (a.font?.weight ? `${a.font.weight}${a.font.italic ? "i" : ""}` : a.format ?? "?")))].sort().join(", ");
    let lic = [...new Set(list.map((a) => licenseText(a.license)))].join(" ; ");
    // Fait constaté (pas une supposition) : un fichier de licence est posé à côté de la police.
    const folder = path.dirname(fileOf(list[0]));
    if (lic === "inconnue" && !path.isAbsolute(list[0].path) && existsSync(path.join(folder, "OFL.txt"))) lic = "inconnue au catalogue — `OFL.txt` présent dans le dossier (à reporter dans asset-metadata.json)";
    const fr = [...new Set(list.flatMap((a) => a.font?.missingFrenchChars ?? []))].join(" ");
    L.push(`| ${cell(f)} | ${styles} | ${cell(lic)} | ${cell(fr) === "—" ? "aucun" : cell(fr)} | ${list.filter(present).length}/${list.length} |`);
  }
  L.push("", "Une police `.woff2` n'a pas de famille lue (le catalogue ne lit que ttf/otf) : utiliser les `.ttf` pour le rendu.", "");

  const table = (title: string, type: string, extra: { head: string; val: (a: CatalogAsset) => string }[]) => {
    const list = of(type);
    L.push(`## ${title} (${list.length})`, "");
    if (!list.length) {
      L.push("Aucune.", "");
      return;
    }
    L.push(`| Fichier | ${extra.map((e) => e.head).join(" | ")} | Licence | Présent |`, `|---|${extra.map(() => "---|").join("")}---|---|`);
    for (const a of list) L.push(`| \`${a.path}\` | ${extra.map((e) => cell(e.val(a))).join(" | ")} | ${cell(licenseText(a.license))} | ${present(a) ? "oui" : "**non**"} |`);
    L.push("");
  };
  const role = (a: CatalogAsset) => {
    const r = [...(a.roleHypotheses ?? [])].sort((x, y) => y.confidence - x.confidence)[0];
    return r ? `${r.role} (hypothèse ${Math.round(r.confidence * 100)} %)` : "—";
  };
  table("Musiques", "music", [{ head: "Durée", val: (a) => sec(a.durationSec) }]);
  table("Effets sonores (SFX)", "sfx", [{ head: "Durée", val: (a) => sec(a.durationSec) }, { head: "Rôle probable", val: role }]);
  // Rôles retenus par le moteur (catalogue des rôles sonores), avec les exclusions et leur raison.
  const rolesPath = path.join(root, "public", "assets", "sfx-roles.json");
  if (existsSync(rolesPath)) {
    const r = JSON.parse(readFileSync(rolesPath, "utf8")) as { entries: { name: string; roles: string[]; gainDb: number; hitSec: number; maxSec: number | null; note: string }[]; excluded: { path: string; reason: string }[] };
    L.push(`## Rôles sonores retenus par le moteur (${r.entries.length} sons, ${r.excluded.length} exclus)`, "", "Source : `public/assets/sfx-roles.json` (`node --no-warnings scripts/build-sfx-roles.ts`). Classement d'après le nom et les mesures : **sons non écoutés**.", "", "| Fichier | Rôle | Gain (dB) | Transitoire (s) | Durée jouée | Usage |", "|---|---|---|---|---|---|");
    for (const e of r.entries) L.push(`| ${cell(e.name)} | ${e.roles.join(", ")} | ${e.gainDb} | ${e.hitSec} | ${e.maxSec ? `${e.maxSec} s` : "entier"} | ${cell(e.note)} |`);
    L.push("", "Exclus :", ...r.excluded.map((x) => `- \`${path.basename(x.path)}\` : ${x.reason}`), "");
  }
  table("B-rolls vidéo", "broll", [{ head: "Durée", val: (a) => sec(a.durationSec) }, { head: "Image", val: (a) => (a.width ? `${a.width}×${a.height} ${a.fps ?? "?"} i/s` : "—") }]);
  table("Images et logos", "image", [{ head: "Format", val: (a) => a.format ?? "—" }]);
  table("LUTs", "lut", [{ head: "Format", val: (a) => a.format ?? "—" }]);
  table("Animations Lottie", "lottie", [{ head: "Durée", val: (a) => sec(a.durationSec) }]);

  // Émojis : aucun asset au catalogue ; seule une police système éventuelle.
  const segoe = "C:\\Windows\\Fonts\\seguiemj.ttf";
  L.push("## Émojis", "");
  L.push(`- Assets d'émojis dans le catalogue : **${assets.filter((a) => /emoji/i.test(a.path)).length}**.`);
  L.push(`- Police système Segoe UI Emoji (\`${segoe}\`) : ${process.platform === "win32" ? (existsSync(segoe) ? "présente" : "absente") : "non vérifiable (pas sous Windows)"}. Rendu couleur dans Remotion et dans le MP4 : **non vérifié**. Licence d'usage dans une vidéo : **non vérifiée**.`);
  L.push("- Le moteur n'affiche pas d'émojis dans les sous-titres (seul l'effet « Émoji animé » existe). Voir `.claude/skills/dr-sous-titres/SKILL.md`.", "");

  // Outils et dépendances.
  let pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = {};
  try {
    pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    /* package.json illisible : versions « inconnue » */
  }
  const dep = (n: string) => pkg.dependencies?.[n] ?? pkg.devDependencies?.[n] ?? "inconnue";
  // Mêmes chemins que le logiciel (src/server/tools.ts), variables d'environnement comprises.
  const tp = toolPaths();
  const whisperDir = path.dirname(tp.whisperModel);
  const models = existsSync(whisperDir) ? readdirSync(whisperDir).filter((f) => /^ggml-.*\.bin$/.test(f)) : [];
  L.push("## Outils et dépendances", "", "| Outil | État constaté |", "|---|---|");
  L.push(`| Node.js | ${process.version} |`);
  L.push(`| Remotion | ${dep("remotion")} (package.json) |`);
  L.push(`| Next.js | ${dep("next")} (package.json) |`);
  L.push(`| FFmpeg | ${cell(tool(tp.ffmpeg, ["-version"]) ?? "non trouvé")} |`);
  L.push(`| whisper.cpp | ${existsSync(tp.whisper) ? `\`${path.basename(tp.whisper)}\` présent` : "exécutable absent"} |`);
  L.push(`| Modèles Whisper | ${models.length ? models.join(", ") : "aucun ggml-*.bin"} (dossier du modèle configuré) |`);
  L.push(`| Modèle de détection du visage | ${existsSync(tp.faceModel) ? `\`${path.basename(tp.faceModel)}\` présent` : "absent"} |`);
  L.push("", "## Fichiers du catalogue absents sur ce PC", "");
  L.push(...(missingFiles.length ? missingFiles.map((a) => `- \`${a.path}\``) : ["Aucun."]), "");
  return { text: L.join("\n"), counts: Object.fromEntries(counts), missing: missingFiles.length };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, "..");
  const out = path.join(root, "studio", "inventaire", "INVENTAIRE-RESSOURCES.md");
  const r = buildInventory({ root });
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, r.text, "utf8");
  console.log(`Inventaire écrit : ${out}`);
  console.log(`Ressources : ${Object.entries(r.counts).map(([k, v]) => `${k} ${v}`).join(", ")} ; fichiers absents : ${r.missing}`);
}
