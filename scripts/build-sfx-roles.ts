// Régénère le catalogue des rôles sonores : node --no-warnings scripts/build-sfx-roles.ts
// Entrée : public/assets/asset-catalog.json (npm run catalog). Sortie : public/assets/sfx-roles.json (lu par le moteur).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type CatalogSfxInput, buildSoundRoles } from "../src/library/sfx-roles.ts";

const root = path.resolve(import.meta.dirname, "..");
const catalog = JSON.parse(readFileSync(path.join(root, "public", "assets", "asset-catalog.json"), "utf8")) as { assets: (CatalogSfxInput & { type: string })[] };
const roles = buildSoundRoles(catalog.assets.filter((a) => a.type === "sfx"));
const out = path.join(root, "public", "assets", "sfx-roles.json");
writeFileSync(out, JSON.stringify(roles, null, 2) + "\n", "utf8");
console.log(`Rôles sonores écrits : ${out}`);
console.log(`${roles.entries.length} sons classés, ${roles.excluded.length} exclus, ${roles.unclassified.length} non classés`);
for (const e of roles.entries) console.log(`  ${e.roles.join("+").padEnd(13)} ${e.name.padEnd(56)} gain ${String(e.gainDb).padStart(5)} dB  pic à ${e.hitSec} s${e.maxSec ? `  joué ${e.maxSec} s` : ""}`);
for (const x of roles.excluded) console.log(`  EXCLU         ${path.basename(x.path).padEnd(56)} ${x.reason}`);
for (const u of roles.unclassified) console.log(`  NON CLASSÉ    ${u}`);
