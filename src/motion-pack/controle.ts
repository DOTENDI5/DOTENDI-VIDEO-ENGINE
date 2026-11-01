// Contrôle qualité d'une animation Motion Design : refait les mesures sur le fichier exporté (ne croit pas le producteur).
// Brief, cohérence visuelle (couleurs demandées PRÉSENTES dans les images), lisibilité, rythme, technique, ressources.
// Ne valide jamais : au mieux « conforme » ; la décision de livraison est humaine.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { contrastRatio } from "../editor/color.ts";
import { defaultSettings } from "../editor/presets.ts";
import { droitsAudio } from "../library/musique.ts";
import type { AssetEntry } from "../library/types.ts";
import { measureLoudness, verifyExport } from "../server/media.ts";
import { PUBLIC_DIR } from "../server/paths.ts";
import { toolPaths } from "../server/tools.ts";
import { racinePack, type FicheStyle } from "./catalogue.ts";
import { FORMATS_MD, type EntreeMotionDesign, type ResultatMotionDesign } from "./cerveau.ts";

type Controle = { id: string; ok: boolean; message: string };
/** Échantillons réduits à 384 px sur le grand côté (les éléments fins, tubes ou voyants, restent mesurables). */
const GRAND = 384;

/** Une image réduite (RGB brut) à l'instant t, lue en binaire sur la sortie de FFmpeg. */
const image = (video: string, t: number) =>
  new Promise<Uint8Array>((resolve, reject) => {
    const c = spawn(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", video, "-frames:v", "1", "-vf", `scale='if(gt(iw,ih),${GRAND},-2)':'if(gt(iw,ih),-2,${GRAND})'`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { windowsHide: true });
    const morceaux: Uint8Array[] = [];
    c.stdout.on("data", (d: Uint8Array) => morceaux.push(d));
    c.on("error", reject);
    c.on("close", (code) => (code === 0 ? resolve(new Uint8Array(Buffer.concat(morceaux))) : reject(new Error(`échantillon à ${t} s impossible (FFmpeg ${code})`))));
  });
const echantillons = async (video: string, temps: number[]) => Promise.all(temps.map((t) => image(video, t)));

const hsv = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max / 255 };
};

/**
 * Part des pixels de la couleur demandée sur l'image échantillon où elle est LA PLUS présente (une couleur d'accent
 * n'apparaît qu'à certains moments). Couleur saturée : même TEINTE (±18°), saturée et assez lumineuse, car les tubes,
 * lueurs et particules mélangent la couleur au fond. Couleur neutre (blanc, gris, noir) : distance RGB ≤ 60.
 */
export const presenceCouleur = (images: Uint8Array[], hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  const cible = hsv(r, g, b);
  const saturee = cible.s >= 0.25 && cible.v >= 0.2;
  let meilleure = 0;
  for (const px of images) {
    let proches = 0;
    for (let i = 0; i + 2 < px.length; i += 3) {
      if (saturee) {
        const p = hsv(px[i], px[i + 1], px[i + 2]);
        const ecart = Math.min(Math.abs(p.h - cible.h), 360 - Math.abs(p.h - cible.h));
        if (ecart <= 18 && p.s >= 0.3 && p.v >= 0.25) proches++;
      } else if (Math.abs(px[i] - r) + Math.abs(px[i + 1] - g) + Math.abs(px[i + 2] - b) <= 60) proches++;
    }
    meilleure = Math.max(meilleure, px.length ? proches / (px.length / 3) : 0);
  }
  return meilleure;
};

/** Image brute RGB d'un fichier à l'instant t, avec un filtre de mise à l'échelle donné. */
const lireImage = (fichier: string, t: number | null, filtre: string) =>
  new Promise<Uint8Array>((resolve, reject) => {
    const c = spawn(toolPaths().ffmpeg, ["-hide_banner", "-loglevel", "error", ...(t === null ? [] : ["-ss", String(t)]), "-i", fichier, "-frames:v", "1", "-vf", filtre, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { windowsHide: true });
    const m: Uint8Array[] = [];
    c.stdout.on("data", (d: Uint8Array) => m.push(d));
    c.on("error", reject);
    c.on("close", (code) => (code === 0 ? resolve(new Uint8Array(Buffer.concat(m))) : reject(new Error(`image de ${fichier} à ${t} s impossible`))));
  });

const luminanceRgb = (r: number, g: number, b: number) => {
  const c = [r, g, b].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/**
 * Lisibilité sur un fond média, mesurée PIXEL PAR PIXEL : là où le style dessine (image finale ≠ média recadré de la même
 * façon), contraste entre le pixel dessiné et le pixel du média dessous. Une moyenne du média ne suffit pas : un texte
 * clair peut tomber sur la seule zone claire d'une vidéo sombre (constaté le 01/11 avec « ON RECRUTE »).
 */
export const contrasteSurMedia = async (video: string, media: string, image: boolean, largeur: number, hauteur: number, temps: number[]) => {
  const w = Math.round(largeur / 4);
  const h = Math.round(hauteur / 4);
  const contrastes: number[] = [];
  for (const t of temps) {
    const fin = await lireImage(video, t, `scale=${w}:${h}`);
    const fond = await lireImage(media, image ? null : t, `scale=${largeur}:${hauteur}:force_original_aspect_ratio=increase,crop=${largeur}:${hauteur},scale=${w}:${h}`);
    for (let i = 0; i + 2 < Math.min(fin.length, fond.length); i += 3) {
      if (Math.abs(fin[i] - fond[i]) + Math.abs(fin[i + 1] - fond[i + 1]) + Math.abs(fin[i + 2] - fond[i + 2]) < 90) continue;
      const a = luminanceRgb(fin[i], fin[i + 1], fin[i + 2]);
      const b = luminanceRgb(fond[i], fond[i + 1], fond[i + 2]);
      contrastes.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    }
  }
  contrastes.sort((x, y) => x - y);
  return { pixelsDessines: contrastes.length, mediane: contrastes.length ? contrastes[Math.floor(contrastes.length / 2)] : 0, partSous3: contrastes.length ? contrastes.filter((x) => x < 3).length / contrastes.length : 1 };
};

/** Empreinte attendue d'un fichier du pack (manifeste écrit à la copie) : prouve que le gabarit n'a pas été modifié. */
const empreinteManifeste = (fichier: string) => {
  const manifeste = path.join(path.dirname(racinePack()), "original.sha256");
  if (!existsSync(manifeste)) return null;
  const rel = `./${path.relative(racinePack(), fichier).split(path.sep).join("/")}`;
  // Format sha256sum : « empreinte  ./chemin » ou, en mode binaire (Git Bash sous Windows), « empreinte *./chemin ».
  return readFileSync(manifeste, "utf8").split(/\r?\n/).map((l) => /^([0-9a-f]{64}) [ *](.+)$/.exec(l)).find((m) => m?.[2] === rel)?.[1] ?? null;
};

export const controlerMotionDesign = async (demande: EntreeMotionDesign, prod: ResultatMotionDesign, fiche: FicheStyle) => {
  const p = prod.plan;
  const [largeur, hauteur] = FORMATS_MD[demande.format];
  const a = defaultSettings().audio;
  const controles: Controle[] = [];
  const blocages: string[] = [];

  // Brief : style, texte et réglages demandés effectivement utilisés.
  controles.push({ id: "brief-style", ok: p.styleId === demande.styleId, message: `style rendu ${p.styleId} (demandé ${demande.styleId})` });
  controles.push({ id: "brief-texte", ok: p.texte === demande.texte.trim() && p.sousTexte === (demande.sousTexte ?? "").trim(), message: `texte « ${p.texte} » / « ${p.sousTexte} »` });

  // Technique : fichier vérifié par ffprobe, durée et format, sonie si son.
  const check = await verifyExport(prod.video, { width: largeur, height: hauteur, durationSec: p.dureeSec, fps: p.fps, expectAudio: prod.reperesSons.length > 0 || Boolean(p.musique) });
  controles.push({ id: "technique-fichier", ok: check.ok, message: check.ok ? `${check.width}×${check.height}, ${check.durationSec.toFixed(2)} s, ${check.videoCodec}/${check.audioCodec ?? "sans son"}` : check.problems.join(" ") });
  controles.push({ id: "technique-gabarit", ok: prod.rendu.erreursPage.length === 0, message: prod.rendu.erreursPage.length ? `erreurs du gabarit : ${prod.rendu.erreursPage.join(" | ")}` : "gabarit chargé sans erreur" });
  if (prod.rendu.policesChargees.length) controles.push({ id: "technique-police", ok: prod.rendu.policesChargees.every((x) => x.ok), message: prod.rendu.policesChargees.map((x) => `${x.famille} → ${x.nomDansLeGabarit} : ${x.ok ? "chargée" : "ÉCHEC"}`).join(" ; ") });
  if (check.audioCodec) {
    const s = await measureLoudness(prod.video);
    controles.push({ id: "technique-crete", ok: s !== null && s.truePeakDb <= a.truePeakDb + 0.05, message: s ? `crête ${s.truePeakDb} dBTP (maximum ${a.truePeakDb}), sonie ${s.integratedLufs} LUFS` : "mesure impossible" });
  }

  // Cohérence visuelle : les couleurs de la direction artistique doivent être présentes dans les images exportées.
  const images = await echantillons(prod.video, [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map((x) => Math.round(x * p.dureeSec * 100) / 100));
  for (const [cle, hex] of Object.entries(p.couleurs)) {
    if (!hex) continue;
    if (cle === "bg" && p.fond) continue; // fond remplacé par le média
    const part = presenceCouleur(images, hex);
    const seuil = cle === "bg" ? 0.05 : 0.001;
    controles.push({ id: `da-couleur-${cle}`, ok: part >= seuil, message: `${hex} présent sur ${(part * 100).toFixed(2)} % des pixels de l'image où il est le plus visible (8 images, minimum ${seuil * 100} %)` });
  }

  // Lisibilité sur un fond média : la meilleure couleur du style doit contraster (≥ 3:1) avec la couleur moyenne du média.
  if (p.fond) {
    const m = await contrasteSurMedia(prod.video, p.fond.chemin, p.fond.type === "image", largeur, hauteur, [0.3, 0.5, 0.7].map((x) => Math.round(x * p.dureeSec * 100) / 100));
    controles.push({ id: "lisibilite-fond-media", ok: m.pixelsDessines > 0 && m.mediane >= 3, message: `contraste médian ${m.mediane.toFixed(2)}:1 entre ce que dessine le style et le média dessous (minimum 3:1) ; ${Math.round(m.partSous3 * 100)} % des ${m.pixelsDessines} pixels dessinés sous 3:1` });
  }

  // Lisibilité : règles du pack (longueur, contraste) relevées par le cerveau.
  const lisibilite = p.avertissements.filter((x) => /Texte|Contraste|phrases longues|Fond clair|polices fines|séparateur/.test(x));
  controles.push({ id: "lisibilite", ok: lisibilite.length === 0, message: lisibilite.length ? lisibilite.join(" ") : "texte dans les limites du pack, contraste suffisant" });
  const fin = { ...fiche.defauts.couleurs, ...p.couleurs };
  if (fin.bg && fin.c1) controles.push({ id: "lisibilite-contraste", ok: (contrastRatio(fin.c1, fin.bg) ?? 0) >= 3, message: `principale/fond ${(contrastRatio(fin.c1, fin.bg) ?? 0).toFixed(2)}:1 (minimum 3:1)` });

  // Rythme : animation réellement en mouvement, sons espacés et en nombre limité.
  const partMouvement = prod.rendu.imagesEnMouvement / prod.rendu.images;
  controles.push({ id: "rythme-mouvement", ok: partMouvement >= 0.2, message: `${Math.round(partMouvement * 100)} % des images en mouvement` });
  const t = prod.reperesSons.map((x) => x.t);
  const serre = t.some((x, i) => i > 0 && x - t[i - 1] < 1.5);
  controles.push({ id: "rythme-sons", ok: t.length <= p.maxSons && !serre, message: `${t.length} son(s) (maximum ${p.maxSons}) aux instants ${t.join(", ") || "-"} s` });
  if (p.avertissements.some((x) => /rythme/.test(x))) controles.push({ id: "rythme-duree", ok: false, message: p.avertissements.find((x) => /rythme/.test(x))! });

  // Ressources : gabarit identique au pack, sons présents, licences.
  const attendue = empreinteManifeste(fiche.fichiers.template);
  const reelle = createHash("sha256").update(new Uint8Array(readFileSync(fiche.fichiers.template))).digest("hex");
  controles.push({ id: "ressources-gabarit", ok: attendue === reelle, message: attendue === reelle ? "gabarit identique au pack d'origine (SHA-256)" : "gabarit différent du manifeste ou manifeste absent" });
  const manquants = prod.reperesSons.filter((x) => !existsSync(x.fichier));
  controles.push({ id: "ressources-sons", ok: !manquants.length, message: manquants.length ? `sons introuvables : ${manquants.map((x) => x.nom).join(", ")}` : `${prod.reperesSons.length} son(s) présents` });
  const catalogue = existsSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json")) ? (JSON.parse(readFileSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json"), "utf8")) as { assets: AssetEntry[] }).assets : [];
  if (prod.reperesSons.length) {
    // Droits de chaque son : fiche du catalogue DOTENDI (son identique déjà présent) ou déclaration enregistrée pour les
    // sons du pack absents du catalogue. Une déclaration du propriétaire n'est pas une vérification juridique.
    const fichierPack = path.join(path.dirname(racinePack()), "autorisations-sfx.json");
    const pack = existsSync(fichierPack) ? (JSON.parse(readFileSync(fichierPack, "utf8")) as Record<string, { autorisationProprietaire: AssetEntry["autorisationProprietaire"] }>) : {};
    const sansLicence: AssetEntry["license"] = { status: "inconnue", name: null, source: null, url: null, restrictions: null };
    const droits = prod.reperesSons.map((r) => ({ r, d: droitsAudio(r.doublonDotendi ? catalogue.find((a) => a.path === r.doublonDotendi) : r.sha1 && pack[r.sha1] ? { license: sansLicence, verified: false, autorisationProprietaire: pack[r.sha1].autorisationProprietaire } : undefined) }));
    const refuses = droits.filter((x) => !x.d.utilisable);
    controles.push({ id: "ressources-sons-droits", ok: !refuses.length, message: refuses.length ? `sans autorisation : ${refuses.map((x) => x.r.nom).join(", ")}` : `${droits.length} son(s) : ${[...new Set(droits.map((x) => x.d.libelle))].join(" ; ")}` });
    if (refuses.length) blocages.push(`Effets sonores sans licence vérifiée ni autorisation du propriétaire : ${refuses.map((x) => x.r.nom).join(", ")}.`);
  }
  if (p.musique) {
    // Droits de la musique : licence vérifiée, ou autorisation du propriétaire (pas une vérification juridique), sinon blocage.
    const rel = path.relative(PUBLIC_DIR, p.musique.chemin).split(path.sep).join("/");
    const d = droitsAudio(catalogue.find((a) => a.path === rel));
    controles.push({ id: "ressources-musique", ok: d.utilisable, message: `« ${path.basename(p.musique.chemin)} » : ${d.libelle}${d.note ? ` (${d.note})` : ""}` });
    if (!d.utilisable) blocages.push(`Musique « ${path.basename(p.musique.chemin)} » : droits non vérifiés et non autorisés par le propriétaire.`);
  }
  blocages.push("Visionnage et écoute humains requis avant toute livraison client.");

  const ko = controles.filter((c) => !c.ok);
  return {
    mode: "motion-design" as const,
    controles,
    notes: null,
    decision: ko.length ? ("a_corriger" as const) : ("conforme" as const),
    corrections: ko.map((c) => ({ cible: "motion-design", demande: `${c.id} : ${c.message}` })),
    blocagesLivraison: blocages,
  };
};
