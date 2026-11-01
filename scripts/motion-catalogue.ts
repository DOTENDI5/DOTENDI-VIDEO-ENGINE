// Génère la bibliothèque Motion Design documentée À PARTIR DU PACK (workspace/bibliotheque-motion, hors Git, licence
// mono-utilisateur) : catalogue.json (fiches structurées, effets sonores, démonstrations) et une fiche Markdown par style.
// Usage : npm run motion:catalogue
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chargerEffets, chargerStyles, demonstrations, racinePack } from "../src/motion-pack/catalogue.ts";
import { FICHIERS_POLICES, FAMILLE_DU_GABARIT } from "../src/motion-pack/rendu.ts";

const sortie = path.dirname(racinePack());
const styles = chargerStyles();
const effets = chargerEffets(JSON.parse(readFileSync("public/assets/asset-catalog.json", "utf8")));
const demos = demonstrations();
writeFileSync(path.join(sortie, "catalogue.json"), JSON.stringify({ genereLe: new Date().toISOString(), pack: "Motion Video Director 3.5.2 (20 styles + effets sonores)", licence: "mono-utilisateur, sans diffusion (LICENSE.md du pack) ; effets sonores : licence inconnue", styles, effets, demonstrations: demos }, null, 1));

const dossierFiches = path.join(sortie, "fiches");
mkdirSync(dossierFiches, { recursive: true });
const parCategorie = (c: string) => effets.filter((e) => e.categorie === c).map((e) => `« ${e.nom} »${e.doublonDotendi ? ` (= ${e.doublonDotendi})` : " (nouveau)"}`).join(", ");
for (const f of styles) {
  const md = [
    `# ${String(f.numero).padStart(2, "0")} — ${f.nom} (\`${f.id}\`)`,
    "",
    `> Fiche générée depuis les fichiers du pack (SKILL.md, template.html, README). Les lignes « DOTENDI » sont des ajouts DOTENDI, pas des capacités du pack.`,
    "",
    `**Ce que fait le style :** ${f.fabrique}. ${f.description}`,
    "",
    "## Fichiers",
    ...Object.entries(f.fichiers).map(([k, p]) => `- ${k} : \`${path.relative(sortie, p)}\` (SHA-256 ${f.empreintes[k].slice(0, 12)}…)`),
    "",
    "## Caractéristiques (contrat de style du pack)",
    ...f.contrat.map((x) => `- ${x}`),
    "",
    "## Animations",
    ...f.mouvement.map((x) => `- ${x}`),
    "",
    "## Paramètres configurables",
    "| Paramètre | Valeur par défaut | Remarque |",
    "|---|---|---|",
    "| largeur × hauteur | 1080 × 1920 | tout format : la mise en page suit le petit côté |",
    `| durée | ${f.defauts.dureeSec} s | temps « surtout proportionnels » (pack) |`,
    `| texte | « ${f.defauts.texte.replace(/\|/g, "\\|")} » | ${f.longueurTexte ? `${f.longueurTexte.min}-${f.longueurTexte.max} ${f.longueurTexte.unite} conseillés` : "sans limite chiffrée"}${f.separateurLignes ? " ; « | » = retour à la ligne" : ""} |`,
    `| sous-texte | « ${f.defauts.sousTexte} » | vide pour le masquer |`,
    ...f.cles.map((k) => `| couleur ${k} | ${f.defauts.couleurs[k]} | |`),
    "| transparence | non | fond vide (rendu .mov / .webm, ou superposition par DOTENDI) |",
    "",
    `Rôles (pack) : ${f.roles}`,
    "",
    "## Textes fixes du gabarit",
    f.textesFixes.length ? `- Écrits en dur (en anglais, non modifiables sans changer le gabarit) : ${f.textesFixes.map((t) => `« ${t} »`).join(", ")}.` : "- Aucun texte fixe détecté : tout le texte visible vient de `text` et `sub`.",
    "",
    "## Typographies",
    `- Gabarit : ${f.polices.map((p) => `${p} (« ${FAMILLE_DU_GABARIT[p]} » puis polices système)`).join(", ")}.`,
    `- DOTENDI : police locale chargée sous ce nom au rendu (${Object.keys(FICHIERS_POLICES).join(", ")}) pour l'emploi sans${f.polices.includes("serif") ? " et serif" : ""}${f.polices.includes("mono") ? " ; l'emploi mono reste celui du gabarit (aucune police mono locale)" : ""}.`,
    "",
    "## Assets",
    "- Aucun fichier image ou vidéo : tout est dessiné en code (canvas), sans dépendance réseau.",
    "- Médias du client : non intégrables dans le gabarit ; possible seulement en fond, sous le style rendu en transparence (DOTENDI).",
    "",
    "## Effets sonores compatibles (suggestion DOTENDI, non écoutée)",
    ...(f.sfxSuggeres.length ? f.sfxSuggeres.map((s) => `- **${s.categorie}** — ${s.raison} : ${parCategorie(s.categorie)}`) : ["- aucun mouvement repéré justifiant un son"]),
    "- Placement : sur les pics de mouvement MESURÉS au rendu, au plus 1 son / 1,5 s et 4 par animation. Licence des sons : inconnue → livraison bloquée.",
    "",
    "## Adaptation à la direction artistique",
    `- Couleurs : ${f.cles.join(", ")} remplaçables une par une (rôles ci-dessus).`,
    "- Typographie : voir plus haut. Texte et sous-texte : fournis par le client (jamais rédigés par le cerveau).",
    ...f.variations.map((x) => `- Variation prévue par le pack : ${x}`),
    "",
    "## Bon pour (pack)",
    ...f.bonPour.map((x) => `- ${x}`),
    "",
    "## À éviter (pack)",
    ...f.eviter.map((x) => `- ${x}`),
    "",
    "## Contraintes techniques",
    `- Rendu image par image (${f.capacites.deterministe ? "déterministe : aléatoire graine fixe" : "NON déterministe"}) dans Chromium ; durée de rendu mesurée à la production.`,
    "- Aucun média intégré, aucune police réseau ; polices système en l'absence de police locale chargée.",
    "",
    "## Preview",
    `- Démonstration du pack (PAS une animation générée) : \`${path.relative(sortie, f.fichiers.preview)}\`.`,
    "",
  ].join("\n");
  writeFileSync(path.join(dossierFiches, `${f.id}.md`), md);
}
console.log(`${styles.length} fiches, ${effets.length} effets (${effets.filter((e) => e.doublonDotendi).length} déjà dans DOTENDI), ${demos.length} démonstrations → ${sortie}`);
