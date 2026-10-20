/* global process, console */
// Archivage EXACT des prompts originaux de la Motion Library (aucune reformulation).
// Usage : node scripts/archive-motion-prompts.mjs <fichier-des-prompts> [--ecrire]
// Format du fichier (UTF-8) : chaque prompt commence par une ligne seule « === REF 01 === » … « === REF 10 === ».
// Sans --ecrire : contrôle seulement (références trouvées, tailles, empreintes). Avec --ecrire : copie chaque texte
// tel quel (octet pour octet, dans un bloc délimité) dans docs/motion-library/sources/ref-XX.md, avec son SHA-256.
// Refuse d'écraser un prompt déjà archivé. Le statut dans src/motion/references.ts reste à passer à "archivee"
// à la main, après relecture.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [input, flag] = process.argv.slice(2);
const DIR = process.env.MOTION_SOURCES_DIR ?? path.join(process.cwd(), "docs", "motion-library", "sources");
if (!input || !existsSync(input)) {
  console.error("Fichier des prompts introuvable. Usage : node scripts/archive-motion-prompts.mjs <fichier> [--ecrire]");
  process.exit(1);
}
const raw = readFileSync(input, "utf8").replace(new RegExp(`^${String.fromCharCode(0xfeff)}`), ""); // marque d'ordre des octets (BOM)
const marker = /^=== REF (\d{2}) ===[ \t]*\r?\n/gm;
const marks = [...raw.matchAll(marker)];
if (!marks.length) {
  console.error("Aucune ligne « === REF NN === » trouvée.");
  process.exit(1);
}
const prompts = new Map();
marks.forEach((m, i) => {
  const start = m.index + m[0].length;
  const end = i + 1 < marks.length ? marks[i + 1].index : raw.length;
  // Seule la fin de ligne qui précède le marqueur suivant est retirée ; le texte n'est pas modifié.
  const text = raw.slice(start, end).replace(/\r?\n$/, "");
  if (prompts.has(m[1])) throw new Error(`REF ${m[1]} présente deux fois.`);
  prompts.set(m[1], text);
});
const missing = Array.from({ length: 10 }, (_, i) => String(i + 1).padStart(2, "0")).filter((n) => !prompts.has(n));
for (const [n, text] of [...prompts].sort()) {
  const sha = createHash("sha256").update(text, "utf8").digest("hex");
  console.log(`REF ${n} : ${text.length} caractères, SHA-256 ${sha}${text.trim() ? "" : " — VIDE"}`);
}
if (missing.length) console.log(`Références absentes du fichier : ${missing.join(", ")}`);
if (flag !== "--ecrire") {
  console.log("Contrôle seulement : rien n'a été écrit (ajoutez --ecrire).");
  process.exit(0);
}
for (const [n, text] of [...prompts].sort()) {
  if (!text.trim()) throw new Error(`REF ${n} vide : rien n'est écrit.`);
  const file = path.join(DIR, `ref-${n}.md`);
  const current = readFileSync(file, "utf8");
  if (current.includes("<!-- PROMPT ORIGINAL : début -->")) throw new Error(`REF ${n} déjà archivée : non écrasée.`);
  const sha = createHash("sha256").update(text, "utf8").digest("hex");
  // Délimiteur choisi pour ne jamais apparaître dans le texte (bloc de code dont la clôture est plus longue).
  const fence = "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((x) => x[0].length + 1)));
  const block = `<!-- PROMPT ORIGINAL : début -->\nSHA-256 du texte : ${sha}\n\n${fence}text\n${text}\n${fence}\n<!-- PROMPT ORIGINAL : fin -->\n`;
  const updated = current
    .replace(/\*\*Statut : SOURCE MANQUANTE\.\*\*[^\n]*\n[^\n]*\n/, `**Statut : prompt original archivé le ${new Date().toISOString().slice(0, 10)}** (copie exacte, empreinte ci-dessous).\n`)
    .replace(/## Prompt original\n\n[\s\S]*$/, `## Prompt original\n\n${block}`);
  writeFileSync(file, updated, "utf8");
  console.log(`REF ${n} archivée → ${file}`);
}
