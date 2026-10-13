/* global console, process */
// Vérifie la configuration multi-agents de DOTENDI (.claude/agents, .claude/skills) :
//   node scripts/check-agents.mjs
// - format des agents (name = nom du fichier, description, outils connus, skills préchargés existants) ;
// - format des skills (frontmatter en 1re ligne, name = dossier, description ≤ 1 536 caractères) ;
// - frontières : chaque fichier source suivi par git appartient à EXACTEMENT un agent
//   (table « Propriété des fichiers » du skill dotendi-commun).
// Code de sortie 1 si un problème est trouvé.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const problems = [];
const ok = [];

/** Frontmatter YAML minimal : `clé: valeur` et listes `  - élément` (suffisant pour nos fichiers). */
const frontmatter = (file) => {
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---", 4);
  if (end < 0) return null;
  const data = {};
  let list = null;
  for (const line of text.slice(4, end).split("\n")) {
    if (/^\s*#/.test(line) || !line.trim()) continue;
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && list) {
      data[list].push(item[1].trim());
      continue;
    }
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    list = kv[2] === "" ? kv[1] : null;
    data[kv[1]] = kv[2] === "" ? [] : kv[2].trim();
  }
  return data;
};

// Outils que ces agents peuvent recevoir (noms officiels de Claude Code).
const KNOWN_TOOLS = new Set(["Read", "Grep", "Glob", "Bash", "Edit", "Write", "WebFetch", "WebSearch", "Skill", "PowerShell"]);

// ---------- Skills ----------
const skillsDir = path.join(ROOT, ".claude", "skills");
const skills = new Map();
for (const dir of readdirSync(skillsDir)) {
  const file = path.join(skillsDir, dir, "SKILL.md");
  if (!existsSync(file)) continue;
  const fm = frontmatter(file);
  if (!fm) {
    problems.push(`skill ${dir} : frontmatter absent ou pas en première ligne`);
    continue;
  }
  if (fm.name && fm.name !== dir) problems.push(`skill ${dir} : name « ${fm.name} » différent du dossier`);
  if (!fm.description) problems.push(`skill ${dir} : description manquante`);
  else if (fm.description.length > 1536) problems.push(`skill ${dir} : description de ${fm.description.length} caractères (> 1 536, tronquée)`);
  skills.set(dir, fm);
}
ok.push(`${skills.size} skills lus (${[...skills.keys()].join(", ")})`);

// ---------- Agents ----------
const agentsDir = path.join(ROOT, ".claude", "agents");
const agents = new Map();
for (const f of readdirSync(agentsDir).filter((n) => n.endsWith(".md"))) {
  const fm = frontmatter(path.join(agentsDir, f));
  const base = f.replace(/\.md$/, "");
  if (!fm) {
    problems.push(`agent ${f} : frontmatter absent`);
    continue;
  }
  if (fm.name !== base) problems.push(`agent ${f} : name « ${fm.name} » différent du nom de fichier`);
  if (!fm.description) problems.push(`agent ${f} : description manquante`);
  const tools = String(fm.tools ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  for (const t of tools) if (!KNOWN_TOOLS.has(t)) problems.push(`agent ${f} : outil inconnu « ${t} »`);
  for (const s of fm.skills ?? []) {
    if (!skills.has(s)) problems.push(`agent ${f} : skill préchargé « ${s} » introuvable dans .claude/skills`);
    else if (/^(true|yes|on|1)$/i.test(String(skills.get(s)["disable-model-invocation"] ?? ""))) problems.push(`agent ${f} : « ${s} » a disable-model-invocation, il ne peut pas être préchargé`);
  }
  // memory ajoute Write et Edit : incompatible avec un agent voulu en lecture seule (aucun outil d'écriture).
  if (fm.memory && tools.length && !tools.includes("Edit") && !tools.includes("Write")) problems.push(`agent ${f} : memory ajoute Write/Edit alors que l'agent est en lecture seule`);
  agents.set(base, { tools, skills: fm.skills ?? [] });
}
ok.push(`${agents.size} agents lus (${[...agents.keys()].join(", ")})`);

// ---------- Frontières : un propriétaire par fichier ----------
const commun = readFileSync(path.join(skillsDir, "dotendi-commun", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
const table = commun.slice(commun.indexOf("## Propriété des fichiers"), commun.indexOf("Tout agent peut LIRE"));
const expand = (pattern) => {
  const m = pattern.match(/^(.*)\{([^}]+)\}(.*)$/);
  return m ? m[2].split(",").flatMap((x) => expand(`${m[1]}${x}${m[3]}`)) : [pattern];
};
const toRegex = (glob) => new RegExp(`^${glob.replace(/[.+^$()|[\]\\]/g, "\\$&").replace(/\*\*/g, "§").replace(/\*/g, "[^/]*").replace(/§/g, ".*")}$`);
const owners = [];
for (const line of table.split("\n")) {
  const row = line.match(/^\|\s*([\w-]+)\s*\|(.*)\|\s*$/);
  if (!row || row[1] === "Agent") continue;
  // Ce qui suit « jamais » est une interdiction, pas une propriété (ex. qualite : « jamais `src/**` »).
  const owns = row[2].split(/jamais/i)[0];
  for (const code of owns.matchAll(/`([^`]+)`/g)) for (const p of expand(code[1])) if (p.includes("/")) owners.push({ agent: row[1], re: toRegex(p) });
}
const tracked = execFileSync("git", ["ls-files", "src/editor", "src/server", "src/remotion/AutoEdit", "src/library", "src/components/editor", "src/components/library"], { cwd: ROOT, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);
let owned = 0;
for (const f of tracked) {
  const who = [...new Set(owners.filter((o) => o.re.test(f)).map((o) => o.agent))];
  if (who.length === 1) owned++;
  else problems.push(who.length ? `frontière : ${f} a plusieurs propriétaires (${who.join(", ")})` : `frontière : ${f} n'a aucun propriétaire`);
}
ok.push(`${owned}/${tracked.length} fichiers source avec exactement un propriétaire`);

for (const l of ok) console.log(`OK  ${l}`);
for (const p of problems) console.log(`ERR ${p}`);
console.log(problems.length ? `\n${problems.length} problème(s).` : "\nConfiguration multi-agents valide.");
process.exit(problems.length ? 1 : 0);
