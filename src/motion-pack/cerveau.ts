// Cerveau « Motion Design » (cr-motion-design) : unité indépendante. Entrée : brief, objectif, type de vidéo, style,
// direction artistique, couleurs, typographie, durée, format, médias. Sortie : un plan d'animation JUSTIFIÉ (ce qui est
// retenu ET ce qui est écarté) puis un MP4 réellement rendu. Aucune ressource n'est appliquée par défaut : chaque son,
// couleur, police ou média doit avoir une raison, sinon il est écarté et la raison est consignée.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { contrastRatio } from "../editor/color.ts";
import { defaultSettings } from "../editor/presets.ts";
import { MOTION_FONTS, type MotionFont } from "../motion/schema.ts";
import { limitPeaks, measureLoudness, normalizeWithCeiling, type LoudnessReport } from "../server/media.ts";
import { PUBLIC_DIR, ROOT } from "../server/paths.ts";
import { runProcess } from "../server/proc.ts";
import { toolPaths } from "../server/tools.ts";
import { choisirMusique } from "../library/musique.ts";
import type { AssetEntry } from "../library/types.ts";
import { chargerEffets, chargerStyles, type CleCouleur, type EffetSonore, type FamillePolice, type FicheStyle } from "./catalogue.ts";
import { instantsForts, rendreStyle, type RapportRendu } from "./rendu.ts";

export const FORMATS_MD = { vertical: [1080, 1920], portrait: [1080, 1350], carre: [1080, 1080], paysage: [1920, 1080] } as const;
export type FormatMD = keyof typeof FORMATS_MD;

export type EntreeMotionDesign = {
  brief: string;
  objectif: string;
  typeVideo: string;
  styleId: string | null;
  directionArtistique: string;
  couleurs: { fond?: string; principale?: string; secondaire?: string; accent?: string; quatrieme?: string };
  typographie: MotionFont | null;
  dureeSec: number;
  format: FormatMD;
  texte: string;
  sousTexte: string;
  medias: { type: "video" | "image" | "musique"; chemin: string }[];
  sons: boolean;
};

type Retenu = { element: string; valeur: string; raison: string };
export type PlanMotionDesign = {
  styleId: string;
  styleNom: string;
  largeur: number;
  hauteur: number;
  fps: number;
  dureeSec: number;
  texte: string;
  sousTexte: string;
  couleurs: Partial<Record<CleCouleur, string>>;
  polices: Partial<Record<FamillePolice, MotionFont>>;
  fond: { type: "video" | "image"; chemin: string } | null;
  musique: { chemin: string; volume: number } | null;
  categoriesSons: string[];
  maxSons: number;
  retenus: Retenu[];
  ecartes: Retenu[];
  avertissements: string[];
  /** Règles appliquées qui ne viennent PAS du pack (prudence DOTENDI), pour qu'elles restent identifiables. */
  reglesDotendi: string[];
};

const HEX = /^#?[0-9a-fA-F]{6}$/;
const hex = (c: string) => `#${c.replace("#", "").toLowerCase()}`;
const luminance = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
/** Le chemin d'un média doit rester dans le projet (bibliothèque, productions) : aucun fichier extérieur. */
const dansLeProjet = (p: string) => path.resolve(p).startsWith(path.resolve(ROOT));
const resoudre = (p: string) => (path.isAbsolute(p) ? p : p.startsWith("assets/") ? path.join(PUBLIC_DIR, p) : path.join(ROOT, p));

const MOTS_FINANCE = /\b(argent|prix|paiement|payer|banque|finance|money|mobile money|épargne|salaire|vente|cash)\b/i;

/** Recommandation de styles quand aucun n'est choisi : correspondance de mots du brief avec « Good for » et la description. */
export const recommanderStyles = (e: Pick<EntreeMotionDesign, "brief" | "objectif" | "typeVideo">, fiches: FicheStyle[]) => {
  const mots = new Set(`${e.brief} ${e.objectif} ${e.typeVideo}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((m) => m.length > 3));
  return fiches.map((f) => ({ id: f.id, nom: f.nom, score: [...`${f.description} ${f.bonPour.join(" ")}`.toLowerCase().split(/[^a-z0-9]+/)].filter((m) => mots.has(m)).length })).sort((a, b) => b.score - a.score).slice(0, 3);
};

/** Plan d'animation. Lève une erreur « besoin humain » si une donnée indispensable manque (jamais inventée). */
export const planifier = (e: EntreeMotionDesign, fiches = chargerStyles()): PlanMotionDesign => {
  if (!e.styleId) throw Object.assign(new Error(`Style non choisi. Suggestions d'après le brief (à confirmer) : ${recommanderStyles(e, fiches).map((x) => `${x.nom} (${x.id})`).join(", ")}.`), { besoinHumain: true });
  const f = fiches.find((x) => x.id === e.styleId);
  if (!f) throw new Error(`Style inconnu : ${e.styleId}`);
  if (!e.texte?.trim()) throw Object.assign(new Error("Texte principal absent : le cerveau ne rédige pas le texte à l'écran (à fournir dans le brief)."), { besoinHumain: true });
  if (!(e.format in FORMATS_MD)) throw new Error(`Format inconnu : ${e.format}`);
  const [largeur, hauteur] = FORMATS_MD[e.format];
  const retenus: Retenu[] = [{ element: "style", valeur: f.nom, raison: `choisi dans la demande ; le pack le destine à : ${f.bonPour.join(", ")}` }];
  const ecartes: Retenu[] = [];
  const avertissements: string[] = [];
  const reglesDotendi: string[] = [];

  // Durée : le pack précise que les temps sont « surtout proportionnels » (plus long = plus lent).
  const duree = Math.round(Math.min(60, Math.max(2, Number(e.dureeSec) || f.defauts.dureeSec)) * 10) / 10;
  const ratio = duree / f.defauts.dureeSec;
  reglesDotendi.push("Durée conseillée entre 0,5 et 2 fois la durée par défaut du style (au-delà, mouvement jugé trop rapide ou trop lent).");
  if (ratio < 0.5 || ratio > 2) avertissements.push(`Durée ${duree} s pour un style conçu pour ${f.defauts.dureeSec} s : rythme ${ratio < 0.5 ? "très accéléré" : "très ralenti"}.`);
  retenus.push({ element: "durée", valeur: `${duree} s`, raison: `demandée (défaut du style : ${f.defauts.dureeSec} s)` });

  // Texte : longueur conseillée par le pack, séparateur de lignes s'il existe.
  const texte = e.texte.trim();
  if (f.longueurTexte) {
    const n = f.longueurTexte.unite === "mots" ? texte.split(/\s+/).length : texte.replace(/[|\s]/g, "").length;
    if (n < f.longueurTexte.min || n > f.longueurTexte.max) avertissements.push(`Texte « ${texte} » : ${n} ${f.longueurTexte.unite} pour ${f.longueurTexte.min}-${f.longueurTexte.max} conseillés par le pack (« ${f.roles.split(";")[0]} »).`);
  }
  if (f.textesFixes.length) avertissements.push(`Ce gabarit affiche aussi des textes fixes en anglais, non modifiables sans le changer : ${f.textesFixes.map((t) => `« ${t} »`).join(", ")}.`);
  if (/\|/.test(texte) && !f.separateurLignes) avertissements.push("Le séparateur « | » n'est pas prévu par ce style : il s'affichera tel quel.");
  if (f.eviter.some((x) => /long sentences/i.test(x)) && texte.split(/\s+/).length > 6) avertissements.push(`Le pack déconseille les phrases longues pour ${f.nom}.`);

  // Couleurs : la direction artistique remplace les couleurs du style UNIQUEMENT pour les rôles fournis.
  const source: [keyof EntreeMotionDesign["couleurs"], CleCouleur][] = [["fond", "bg"], ["principale", "c1"], ["secondaire", "c2"], ["accent", "c3"], ["quatrieme", "c4"]];
  const couleurs: Partial<Record<CleCouleur, string>> = {};
  for (const [role, cle] of source) {
    const v = e.couleurs?.[role];
    if (!v) continue;
    if (!HEX.test(v)) throw new Error(`Couleur « ${role} » invalide : ${v}`);
    if (!f.cles.includes(cle)) {
      ecartes.push({ element: `couleur ${role}`, valeur: hex(v), raison: `le style n'a pas de couleur ${cle}` });
      continue;
    }
    couleurs[cle] = hex(v);
    retenus.push({ element: `couleur ${cle} (${role})`, valeur: hex(v), raison: `direction artistique ; rôle dans le style : ${f.roles.split("Colours:")[1]?.trim() ?? cle}` });
  }
  const finale = { ...f.defauts.couleurs, ...couleurs };
  if (finale.bg && finale.c1) {
    const r = contrastRatio(finale.c1, finale.bg) ?? 0;
    reglesDotendi.push("Contraste couleur principale / fond ≥ 3:1 (éléments graphiques, WCAG).");
    if (r < 3) avertissements.push(`Contraste principale/fond ${r.toFixed(2)}:1 (< 3:1) : risque de lisibilité.`);
  }
  if (finale.bg && f.eviter.some((x) => /light background/i.test(x)) && luminance(finale.bg) > 0.4) avertissements.push(`Fond clair (${finale.bg}) : le pack déconseille les fonds clairs pour ${f.nom}.`);

  // Typographie : appliquée à l'emploi « sans » (et « serif » si le style en dessine) ; jamais au mono décoratif.
  const polices: Partial<Record<FamillePolice, MotionFont>> = {};
  if (e.typographie) {
    if (!MOTION_FONTS.includes(e.typographie)) throw new Error(`Police non disponible localement : ${e.typographie}`);
    polices.sans = e.typographie;
    if (f.polices.includes("serif")) polices.serif = e.typographie;
    retenus.push({ element: "typographie", valeur: e.typographie, raison: `remplace ${f.polices.includes("serif") ? "Inter et Playfair Display" : "Inter"} dans le gabarit` });
    if (f.polices.includes("mono")) ecartes.push({ element: "typographie (emploi mono)", valeur: e.typographie, raison: "ce style dessine aussi en chasse fixe : conservée (aucune police mono locale)" });
    if (f.eviter.some((x) => /thin fonts/i.test(x)) && /Condensed/.test(e.typographie)) avertissements.push(`Le pack déconseille les polices fines pour ${f.nom}.`);
  } else retenus.push({ element: "typographie", valeur: "polices du style (Inter / repli système)", raison: "aucune typographie demandée" });

  // Médias : le gabarit n'accepte aucun média ; seul usage réel = fond vidéo/image sous le style rendu en transparence.
  let fond: PlanMotionDesign["fond"] = null;
  let musique: PlanMotionDesign["musique"] = null;
  for (const m of e.medias ?? []) {
    const chemin = m.chemin === "auto" ? "auto" : resoudre(m.chemin);
    if (chemin !== "auto" && (!dansLeProjet(chemin) || !existsSync(chemin))) {
      ecartes.push({ element: `média ${m.type}`, valeur: m.chemin, raison: "fichier introuvable ou hors du projet" });
      continue;
    }
    if ((m.type === "video" || m.type === "image") && !fond) {
      fond = { type: m.type, chemin };
      retenus.push({ element: "fond média", valeur: m.chemin, raison: "style rendu en transparence (option --alpha du pack) puis superposé" });
      if (!f.contrat.some((x) => /transparent|overlay/i.test(x))) avertissements.push(`${f.nom} est conçu avec son propre fond : vérifier la lisibilité sur le média.`);
    } else if (m.type === "musique" && !musique && m.chemin === "auto") {
      const catalogue = existsSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json")) ? (JSON.parse(readFileSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json"), "utf8")) as { assets: AssetEntry[] }).assets : [];
      const c = choisirMusique(catalogue, { dureeSec: duree, graine: `${e.brief}|${e.objectif}`, mots: `${e.brief} ${e.objectif} ${e.directionArtistique} ${e.typeVideo}` });
      if (!c) ecartes.push({ element: "musique automatique", valeur: "auto", raison: "aucun morceau utilisable (droits vérifiés ou autorisés par le propriétaire) dans la bibliothèque" });
      else {
        musique = { chemin: path.join(PUBLIC_DIR, c.morceau.path), volume: 0.35 };
        retenus.push({ element: "musique (choix automatique)", valeur: c.morceau.path, raison: c.raison });
      }
    } else if (m.type === "musique" && !musique) {
      if (!/[\\/]assets[\\/]music[\\/]/.test(chemin)) ecartes.push({ element: "musique", valeur: m.chemin, raison: "musique hors de la bibliothèque assets/music" });
      else {
        musique = { chemin, volume: 0.35 };
        retenus.push({ element: "musique", valeur: m.chemin, raison: "fournie dans la demande ; volume 0,35 sous les sons" });
      }
    } else ecartes.push({ element: `média ${m.type}`, valeur: m.chemin, raison: "un seul fond et une seule musique sont utilisés" });
  }

  // Sons : seulement les catégories liées aux mouvements du style ; « Money » seulement si le brief parle d'argent.
  const finance = MOTS_FINANCE.test(`${e.brief} ${e.objectif}`);
  let categoriesSons: string[] = [];
  if (!e.sons) ecartes.push({ element: "effets sonores", valeur: "tous", raison: "non demandés" });
  else {
    categoriesSons = f.sfxSuggeres.map((s) => s.categorie);
    for (const s of f.sfxSuggeres) retenus.push({ element: `catégorie de sons ${s.categorie}`, valeur: s.categorie, raison: `mouvement du style : ${s.raison} (suggestion DOTENDI, non écoutée)` });
    if (finance && !categoriesSons.includes("Money")) {
      categoriesSons.push("Money");
      retenus.push({ element: "catégorie de sons Money", valeur: "Money", raison: "le brief parle d'argent" });
    } else if (!finance) ecartes.push({ element: "catégorie de sons Money", valeur: "Money", raison: "le brief ne parle pas d'argent" });
    for (const c of ["Camera Shutters", "Clicks", "Data Collect", "Gear", "Pop", "Risers", "Whooshes"].filter((c) => !categoriesSons.includes(c))) ecartes.push({ element: `catégorie de sons ${c}`, valeur: c, raison: "aucun mouvement correspondant dans ce style" });
  }
  const maxSons = Math.max(1, Math.min(4, Math.floor(duree / 1.5)));
  reglesDotendi.push("Au plus un son toutes les 1,5 s et 4 sons par animation, calés sur les pics de mouvement MESURÉS (pas sur des temps supposés).");
  return { styleId: f.id, styleNom: f.nom, largeur, hauteur, fps: 30, dureeSec: duree, texte, sousTexte: (e.sousTexte ?? "").trim(), couleurs, polices, fond, musique, categoriesSons, maxSons, retenus, ecartes, avertissements, reglesDotendi };
};

/** Choix d'un fichier par catégorie : stable pour une même mission, varié d'une mission à l'autre. */
const choisirEffet = (effets: EffetSonore[], categorie: string, graine: string, rang: number) => {
  const c = effets.filter((x) => x.categorie === categorie);
  if (!c.length) return null;
  const h = parseInt(createHash("sha1").update(`${graine}:${categorie}:${rang}`).digest("hex").slice(0, 8), 16);
  return c[h % c.length];
};

export type RepereSon = { t: number; fichier: string; sha1?: string; categorie: string; nom: string; doublonDotendi: string | null; raison: string };

/** Mixage : sons placés aux instants mesurés (adelay), musique éventuelle, puis niveau : −14 LUFS avec musique, plafond de crête sinon. */
const mixer = async (video: string, sortie: string, reperes: RepereSon[], musique: PlanMotionDesign["musique"], dureeSec: number) => {
  const a = defaultSettings().audio;
  const entrees = ["-i", video, ...(musique ? ["-i", musique.chemin] : []), ...reperes.flatMap((r) => ["-i", r.fichier])];
  const filtres: string[] = [];
  const etiquettes: string[] = [];
  if (musique) {
    filtres.push(`[1:a]atrim=0:${dureeSec},asetpts=PTS-STARTPTS,volume=${musique.volume},afade=t=out:st=${Math.max(0, dureeSec - 1)}:d=1,aresample=48000[m]`);
    etiquettes.push("[m]");
  }
  reperes.forEach((r, i) => {
    const ms = Math.round(r.t * 1000);
    // Sous une musique, sons à 0,5 : à 0,8 leurs crêtes imposaient le plafond et la sonie retombait à -15,4 LUFS (mesuré le 01/11).
    filtres.push(`[${i + (musique ? 2 : 1)}:a]aresample=48000,volume=${musique ? 0.5 : 0.8},adelay=${ms}|${ms}[s${i}]`);
    etiquettes.push(`[s${i}]`);
  });
  filtres.push(`${etiquettes.join("")}amix=inputs=${etiquettes.length}:normalize=0:dropout_transition=0,apad,atrim=0:${dureeSec}[a]`);
  // Fichier intermédiaire Matroska (audio PCM) : pas de piste de code temporel ajoutée, contrairement au .mov.
  const mov = sortie.replace(/\.mp4$/, "-mix-brut.mkv");
  const r = await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...entrees, "-filter_complex", filtres.join(";"), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "pcm_s16le", mov], {});
  if (r.code !== 0) throw new Error(`Mixage impossible : ${r.stderr.slice(-400)}`);
  let niveau: { mode: string; mesure: LoudnessReport | null };
  if (musique) {
    const n = await normalizeWithCeiling(mov, sortie, a.targetLufs, a.truePeakDb);
    niveau = { mode: `normalisation ${a.targetLufs} LUFS / ${a.truePeakDb} dBTP`, mesure: n.done ? n.loudness : null };
  } else {
    // Sons seuls (silence entre eux) : une normalisation à −14 LUFS les amplifierait fortement ; on plafonne la crête.
    await limitPeaks(mov, sortie, a.truePeakDb);
    niveau = { mode: `plafond de crête ${a.truePeakDb} dBTP (sons seuls, pas de normalisation de sonie)`, mesure: await measureLoudness(sortie) };
  }
  rmSync(mov, { force: true });
  return niveau;
};

export type ResultatMotionDesign = { video: string; plan: PlanMotionDesign; reperesSons: RepereSon[]; rendu: Omit<RapportRendu, "energie"> & { energieMax: number; imagesEnMouvement: number }; niveau: { mode: string; mesure: LoudnessReport | null } | null };

/** Exécution complète : plan → rendu réel → sons calés sur les pics de mouvement mesurés → mixage. */
export const produire = async (e: EntreeMotionDesign, espace: string, graine: string, signal?: AbortSignal): Promise<ResultatMotionDesign> => {
  const plan = planifier(e);
  const fiche = chargerStyles().find((x) => x.id === plan.styleId)!;
  mkdirSync(espace, { recursive: true });
  const muet = path.join(espace, `${plan.styleId}-image.mp4`);
  const rendu = await rendreStyle({ style: fiche, largeur: plan.largeur, hauteur: plan.hauteur, fps: plan.fps, dureeSec: plan.dureeSec, texte: plan.texte, sousTexte: plan.sousTexte, couleurs: plan.couleurs, polices: plan.polices, fond: plan.fond, sortie: muet, signal });
  if (rendu.policesChargees.some((p) => !p.ok)) throw new Error(`Police non chargée : ${rendu.policesChargees.filter((p) => !p.ok).map((p) => p.famille).join(", ")}`);
  const reperes: RepereSon[] = [];
  if (plan.categoriesSons.length) {
    const effets = chargerEffets(existsSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json")) ? JSON.parse(readFileSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json"), "utf8")) : null);
    instantsForts(rendu.energie, plan.fps, plan.maxSons).forEach((p, i) => {
      // Catégories alternées dans l'ordre du style ; le premier pic reçoit la catégorie la plus caractéristique.
      const categorie = plan.categoriesSons[i % plan.categoriesSons.length];
      const x = choisirEffet(effets, categorie, graine, i);
      if (x) reperes.push({ t: Math.round(p.t * 100) / 100, fichier: x.chemin, sha1: x.sha1, categorie, nom: x.nom, doublonDotendi: x.doublonDotendi, raison: `pic de mouvement mesuré à ${p.t.toFixed(2)} s (énergie ${p.energie})` });
    });
  }
  const finale = path.join(espace, `${plan.styleId}.mp4`);
  let niveau: ResultatMotionDesign["niveau"] = null;
  if (reperes.length || plan.musique) niveau = await mixer(muet, finale, reperes, plan.musique, plan.dureeSec);
  else await runProcess(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", muet, "-c", "copy", finale], {});
  const { energie, ...reste } = rendu;
  return { video: finale, plan, reperesSons: reperes, niveau, rendu: { ...reste, sortie: finale, energieMax: Math.max(...energie), imagesEnMouvement: energie.filter((x) => x > 0.5).length } };
};

/** Lecture stricte de l'entrée du cerveau (tâche n8n, interface ou appel direct) : types vérifiés, rien n'est deviné. */
export const lireEntreeMotionDesign = (raw: unknown): { entree: EntreeMotionDesign } | { problemes: string[] } => {
  const x = (raw ?? {}) as Record<string, unknown>;
  const problemes: string[] = [];
  const texte = (k: string, requis = false) => {
    const v = x[k];
    if (v === undefined || v === null) return requis ? (problemes.push(`« ${k} » manquant.`), "") : "";
    if (typeof v !== "string") return problemes.push(`« ${k} » doit être un texte.`), "";
    return v;
  };
  const brief = texte("brief", true);
  const objectif = texte("objectif", true);
  const format = texte("format", true) as FormatMD;
  if (format && !(format in FORMATS_MD)) problemes.push(`format inconnu : ${format} (${Object.keys(FORMATS_MD).join(", ")}).`);
  const duree = Number(x.dureeSec);
  if (!Number.isFinite(duree) || duree <= 0) problemes.push("« dureeSec » doit être un nombre positif.");
  const couleurs = (typeof x.couleurs === "object" && x.couleurs !== null ? x.couleurs : {}) as EntreeMotionDesign["couleurs"];
  const medias = Array.isArray(x.medias) ? (x.medias as EntreeMotionDesign["medias"]).filter((m) => m && ["video", "image", "musique"].includes(m.type) && typeof m.chemin === "string") : [];
  if (Array.isArray(x.medias) && medias.length !== x.medias.length) problemes.push("médias : type (video, image, musique) et chemin attendus.");
  const typo = x.typographie ?? null;
  if (typo !== null && !MOTION_FONTS.includes(typo as MotionFont)) problemes.push(`typographie non disponible : ${String(typo)} (${MOTION_FONTS.join(", ")}).`);
  if (problemes.length) return { problemes };
  return { entree: { brief, objectif, typeVideo: texte("typeVideo"), styleId: (x.styleId as string) || null, directionArtistique: texte("directionArtistique"), couleurs, typographie: typo as MotionFont | null, dureeSec: duree, format, texte: texte("texte"), sousTexte: texte("sousTexte"), medias, sons: x.sons !== false } };
};
