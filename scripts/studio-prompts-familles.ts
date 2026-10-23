// Familles réelles des 22 prompts Prompt Motion, calculées sur leur TEXTE (jamais sur leur titre ni leur numéro).
//   node --no-warnings scripts/studio-prompts-familles.ts
// Lit l'archive docs/motion-library/sources/document-prompt-motion/ (non modifiée) : vérifie les empreintes du
// manifeste, regroupe les corps identiques, puis les variantes d'un même gabarit (lignes communes), et affiche pour
// chaque prompt les lignes qui lui sont propres — la seule preuve de ce qui le distingue des autres.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ARCHIVE = "docs/motion-library/sources/document-prompt-motion";
/** Part minimale de lignes communes pour considérer deux prompts comme variantes d'un même gabarit. */
export const TEMPLATE_SIMILARITY = 0.6;

export type PromptSource = { n: number; file: string; title: string; body: string; lines: string[]; integrity: boolean };
export type Family = { members: number[]; identical: number[][]; ownLines: Record<number, string[]> };

const sha256 = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex");

/** Corps du prompt : texte sans le titre du document qui le précède (le titre n'est pas une preuve du contenu). */
export const promptBody = (raw: string, title: string) => {
  const text = raw.replace(/\r\n?/g, "\n").trim();
  const rest = text.startsWith(title) ? text.slice(title.length) : text.slice(Math.max(0, text.indexOf("<")));
  return rest.trim();
};

export const readPrompts = (root: string): PromptSource[] => {
  const dir = path.join(root, ARCHIVE);
  const manifest = JSON.parse(readFileSync(path.join(dir, "manifeste.json"), "utf8")) as { prompts: { ordre: number; fichier: string; titreDansLeDocument: string; sha256: string }[] };
  return manifest.prompts.map((p) => {
    const buf = readFileSync(path.join(dir, p.fichier));
    const body = promptBody(buf.toString("utf8"), p.titreDansLeDocument);
    const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
    // Empreinte des OCTETS du fichier, comme dans le manifeste.
    return { n: p.ordre, file: p.fichier, title: p.titreDansLeDocument, body, lines, integrity: sha256(new Uint8Array(buf)) === p.sha256 };
  });
};

/** Part des lignes de `a` et `b` qui sont communes (rapportée au plus long des deux). */
export const lineSimilarity = (a: string[], b: string[]) => {
  const sb = new Set(b);
  const common = new Set(a.filter((l) => sb.has(l))).size;
  return common / Math.max(a.length, b.length, 1);
};

export const groupFamilies = (prompts: PromptSource[], threshold = TEMPLATE_SIMILARITY): Family[] => {
  const parent = new Map(prompts.map((p) => [p.n, p.n]));
  const find = (x: number): number => (parent.get(x) === x ? x : find(parent.get(x)!));
  for (const a of prompts) for (const b of prompts) if (a.n < b.n && lineSimilarity(a.lines, b.lines) >= threshold) parent.set(find(b.n), find(a.n));
  const byRoot = new Map<number, PromptSource[]>();
  for (const p of prompts) byRoot.set(find(p.n), [...(byRoot.get(find(p.n)) ?? []), p]);
  return [...byRoot.values()].map((ps) => {
    const byBody = new Map<string, number[]>();
    for (const p of ps) byBody.set(sha256(p.body), [...(byBody.get(sha256(p.body)) ?? []), p.n]);
    // Lignes communes à TOUS les membres ; le reste est propre à chaque prompt.
    const common = ps.length > 1 ? new Set(ps[0].lines.filter((l) => ps.every((q) => q.lines.includes(l)))) : new Set<string>();
    return {
      members: ps.map((p) => p.n),
      identical: [...byBody.values()].filter((g) => g.length > 1),
      ownLines: Object.fromEntries(ps.map((p) => [p.n, ps.length > 1 ? p.lines.filter((l) => !common.has(l)) : []])),
    };
  });
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const prompts = readPrompts(path.resolve(import.meta.dirname, ".."));
  const bad = prompts.filter((p) => !p.integrity);
  console.log(`${prompts.length} prompts lus dans ${ARCHIVE} ; empreintes du manifeste : ${bad.length ? `DIFFÉRENTES pour ${bad.map((p) => p.n).join(", ")}` : "toutes conformes"}`);
  const fams = groupFamilies(prompts);
  console.log(`${fams.length} familles (corps identiques, ou ≥ ${TEMPLATE_SIMILARITY * 100} % de lignes communes) :\n`);
  for (const f of fams) {
    const head = prompts.find((p) => p.n === f.members[0])!;
    const dir = head.body.match(/<direction>\s*\n?([^\n]*)/)?.[1] ?? head.lines[0];
    console.log(`Famille ${f.members.map((n) => `pm-${String(n).padStart(2, "0")}`).join(", ")}`);
    console.log(`  Début de <direction> (pm-${String(head.n).padStart(2, "0")}) : ${dir.slice(0, 160)}`);
    for (const g of f.identical) console.log(`  Corps IDENTIQUES : ${g.map((n) => `pm-${String(n).padStart(2, "0")}`).join(" = ")}`);
    // Un groupe de corps identiques n'est affiché qu'une fois (ses lignes propres sont les mêmes).
    const shown = new Set<number>();
    for (const n of f.members) {
      if (shown.has(n)) continue;
      const group = f.identical.find((g) => g.includes(n)) ?? [n];
      group.forEach((x) => shown.add(x));
      const own = f.ownLines[n];
      if (own.length) console.log(`  ${group.map((x) => `pm-${String(x).padStart(2, "0")}`).join(" = ")} — lignes propres : ${own.map((l) => `« ${l.slice(0, 110)}${l.length > 110 ? "…" : ""} »`).join(" | ")}`);
    }
    console.log("");
  }
}
