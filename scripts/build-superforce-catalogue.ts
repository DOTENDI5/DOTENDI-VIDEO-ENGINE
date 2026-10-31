// Régénère le catalogue Superforce : node --no-warnings scripts/build-superforce-catalogue.ts
// Entrées : public/assets/sfx-roles.json (npm run catalog puis scripts/build-sfx-roles.ts) et
// public/assets/superforce-sources.json (origine + empreinte de chaque son copié). Sortie : public/assets/superforce-catalogue.json.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { SoundRoleCatalog } from "../src/library/sfx-roles.ts";
import { type SuperforceCatalogue, type SuperforceEntry, validateSuperforce } from "../src/library/superforce.ts";
import { existsSync } from "node:fs";

const root = path.resolve(import.meta.dirname, "..");
const pub = path.join(root, "public");
const roles = JSON.parse(readFileSync(path.join(pub, "assets", "sfx-roles.json"), "utf8")) as SoundRoleCatalog;
const sources = JSON.parse(readFileSync(path.join(pub, "assets", "superforce-sources.json"), "utf8")) as { fichier: string; pack: string; chemin_bibliotheque: string; sha256: string }[];
const src = new Map(sources.map((s) => [s.fichier, s]));

const SFX_LICENCE = { status: "non-confirmee" as const, note: "Aucun texte de licence dans le pack ; page officielle non lue. Usage commercial à confirmer avant publication client." };
const ROLE_USAGE: Record<string, string> = {
  "whoosh-court": "Souffle court sur un changement de plan ou l'entrée d'un insert.",
  "whoosh-long": "Souffle plus ample : retour à la facecam, sortie d'une scène plein écran.",
  zoom: "Accompagne une poussée de zoom rapide (entrée ≤ 0,5 s).",
  impact: "Accent grave sur une punchline (zoom punchline ou flash).",
  accent: "Seconde voix d'impact pour varier les accents.",
  pop: "Apparition d'un élément de scène ou d'une page de sous-titre.",
  revelation: "Révélation du logo ou d'un chiffre-clé.",
  riser: "Montée de tension qui aboutit sur la révélation de la carte finale.",
};
const familyOf = (name: string) => (name.match(/-(whoosh|woosh|riser|impact|pop|click|gear|data|accent|buzz|shutter)/)?.[1] ?? "sfx").replace("woosh", "whoosh");

const entries: SuperforceEntry[] = [];
const isSf = (p: string) => p.includes("/superforce/");
for (const e of roles.entries.filter((x) => isSf(x.path))) {
  const o = src.get(e.name);
  if (!o) throw new Error(`origine inconnue : ${e.name}`);
  entries.push({
    id: `sfx-${e.name}`,
    kind: "sfx",
    name: e.name,
    path: e.path,
    where: "depot",
    engine: "charge-par-le-moteur",
    tags: [o.pack === "ee" ? "earnedits" : "superforce", familyOf(e.name), ...e.roles, "licence-a-confirmer"],
    usage: ROLE_USAGE[e.roles[0]] ?? "Effet sonore classé par rôle.",
    constraints: [
      e.maxSec ? `joué ${e.maxSec} s au plus` : "joué en entier",
      `gain catalogue ${e.gainDb >= 0 ? "+" : ""}${e.gainDb} dB (crête ramenée à ${roles.targetPeakDb} dBFS)`,
      `transitoire à ${e.hitSec} s`,
      "son non écouté : rôle déduit du nom et des mesures",
    ],
    licence: SFX_LICENCE,
    roles: e.roles,
    origin: { libraryPath: o.chemin_bibliotheque, sha256: o.sha256 },
  });
}
for (const x of roles.excluded.filter((x) => isSf(x.path))) {
  const name = path.basename(x.path);
  const o = src.get(name);
  if (!o) throw new Error(`origine inconnue : ${name}`);
  entries.push({
    id: `sfx-${name}`,
    kind: "sfx",
    name,
    path: x.path,
    where: "depot",
    engine: "reference",
    tags: [o.pack === "ee" ? "earnedits" : "superforce", familyOf(name), "exclu-du-choix-automatique"],
    usage: "Son conservé dans la bibliothèque mais jamais choisi automatiquement ; usage manuel possible.",
    constraints: [`exclu : ${x.reason}`],
    licence: SFX_LICENCE,
    roles: [],
    origin: { libraryPath: o.chemin_bibliotheque, sha256: o.sha256 },
  });
}

const MVD = { status: "licence-mono-utilisateur" as const, note: "Motion Video Director : usage privé, livrables clients autorisés ; partage, publication, revente et dépôt public interdits." };
const style = (id: string, tier: "A-indispensables" | "B-utiles", tags: string[], usage: string, constraints: string[]): SuperforceEntry => ({
  id: `style-${id}`,
  kind: "style-motion",
  name: `motion-${id}`,
  path: `02-styles-motion/${tier}/motion-${id}`,
  where: "bibliotheque",
  engine: "reference",
  tags: ["motion-design", ...tags],
  usage,
  constraints: ["modèle HTML + render.py (Playwright) : NON chargé par Remotion ; à porter en composition Remotion pour servir au rendu", ...constraints],
  licence: MVD,
});
entries.push(
  style("art-deco", "A-indispensables", ["luxe", "or", "titre", "ornement"], "Révélation de titre or sur noir : cadre, arches, rayons ; proche de l'identité bleu nuit + jaune.", ["fond noir #0b0a08 par défaut : à remplacer par le bleu nuit #0A1F44 et l'or #E8C547"]),
  style("kinetic-type", "A-indispensables", ["typographie", "mots-cles", "rythme"], "Typographie cinétique pour mots-clés et phrases fortes.", ["vérifier les polices : celles du dépôt sont prioritaires"]),
  style("split-flap", "A-indispensables", ["chiffres", "compteur", "tableau"], "Compteur à palettes pour un chiffre-clé ou une date.", ["à ne jamais utiliser pour du texte long"]),
  style("gradient-mesh", "A-indispensables", ["fond", "degrade", "arriere-plan"], "Fond dégradé animé derrière une scène ou un titre.", ["palette à forcer sur bleu nuit / jaune"]),
  style("particles", "A-indispensables", ["fond", "ambiance", "arriere-plan"], "Particules d'ambiance légères derrière un titre.", ["à garder discret : ne doit pas concurrencer le texte"]),
  style("glassmorphism", "A-indispensables", ["carte", "interface", "flou"], "Cartes translucides pour interfaces, chiffres, citations.", ["lisibilité du texte à vérifier sur fond clair"]),
  style("blueprint", "B-utiles", ["technique", "schema"], "Style plan technique pour explications méthodiques.", ["identité à adapter"]),
  style("isometric", "B-utiles", ["schema", "3d", "produit"], "Illustrations isométriques pour process ou architecture.", ["identité à adapter"]),
  style("wireframe-3d", "B-utiles", ["3d", "tech"], "Maillage 3D filaire pour sujets technologiques.", ["identité à adapter"]),
  style("neon-glow", "B-utiles", ["neon", "nuit"], "Néon lumineux pour sujets nocturnes ou tech.", ["éloigné de l'identité sobre : usage ponctuel"]),
  style("holographic", "B-utiles", ["tech", "futur"], "Reflets holographiques pour sujets innovation.", ["éloigné de l'identité sobre : usage ponctuel"]),
  style("liquid-morph", "B-utiles", ["fond", "organique"], "Formes liquides qui se transforment.", ["identité à adapter"]),
  style("halftone", "B-utiles", ["texture", "editorial"], "Trame de points pour un rendu éditorial.", ["identité à adapter"]),
  style("bauhaus", "B-utiles", ["geometrie", "editorial"], "Compositions géométriques primaires.", ["identité à adapter"]),
  style("neo-brutalism", "B-utiles", ["contraste", "affiche"], "Blocs contrastés, ombres dures.", ["éloigné de l'identité premium : usage ponctuel"]),
);
entries.push(
  { id: "skill-motion-video-director", kind: "skill", name: "motion-video-director", path: "01-skills/motion-video-director", where: "bibliotheque", engine: "reference", tags: ["skill", "motion-design", "methode"], usage: "Méthode de direction motion design (recettes, design visuel, sons) lue par Claude ; référence pour décider quand et comment animer.", constraints: ["guide Claude : le moteur ne l'exécute pas", "ses scripts de rendu dépendent de Playwright : non installé volontairement"], licence: MVD },
  { id: "guide-agents-ia", kind: "guide", name: "guides-agents-ia", path: "03-ressources-techniques/guides-agents-ia", where: "bibliotheque", engine: "reference", tags: ["agents", "prompts", "checklist"], usage: "Trois checklists de prompts pour agents de code : utiles pour écrire des consignes, étrangères au montage.", constraints: ["la bibliothèque de prompts n'expose que 2 exemples sur les 60 annoncés"], licence: { status: "non-confirmee", note: "Licence non précisée." } },
);

const cat: SuperforceCatalogue = {
  version: 1,
  generatedAt: new Date().toISOString(),
  note: "Ressources Superforce retenues le 27/10/2026. « charge-par-le-moteur » = lue au rendu ; « reference » = guide pour Claude ou l'utilisateur, pas exécutée par le moteur.",
  licences: {
    "motion-video-director": { status: "licence-mono-utilisateur", summary: MVD.note },
    "sons-superforce-et-earnedits": { status: "non-confirmee", summary: SFX_LICENCE.note },
  },
  entries,
};
const problems = validateSuperforce(cat, (e) => existsSync(path.join(pub, ...e.path.split("/"))));
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
writeFileSync(path.join(pub, "assets", "superforce-catalogue.json"), JSON.stringify(cat, null, 2) + "\n", "utf8");
const by = (k: string) => entries.filter((e) => e.kind === k).length;
console.log(`Catalogue Superforce : ${entries.length} entrées (sfx ${by("sfx")} dont ${entries.filter((e) => e.engine === "charge-par-le-moteur").length} chargées par le moteur, styles ${by("style-motion")}, skill ${by("skill")}, guides ${by("guide")})`);
