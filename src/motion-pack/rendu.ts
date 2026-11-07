// Rendu d'un style du pack, image par image, avec le Chromium déjà fourni par Remotion (aucune installation) : même
// principe que le render.py du pack (window.renderFrame(t) puis capture du canvas), sans modifier le gabarit.
// Le gabarit est ouvert tel quel depuis la copie du pack ; ses paramètres passent par l'adresse, comme prévu par l'auteur.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Writable } from "node:stream";
import { pathToFileURL } from "node:url";
import type { MotionFont } from "../motion/schema.ts";
import { PUBLIC_DIR } from "../server/paths.ts";
import { toolPaths } from "../server/tools.ts";
import type { CleCouleur, FamillePolice, FicheStyle } from "./catalogue.ts";

/**
 * Écrit dans l'entrée standard d'un processus en respectant « drain », mais échoue dès que le processus est terminé :
 * sans cela, un FFmpeg arrêté au démarrage laisse le rendu attendre « drain » pour toujours (constaté le 05/11).
 */
export const ecrireDansProcessus = async (stdin: Writable, donnees: Buffer | Uint8Array, fin: Promise<number>, message: () => string) => {
  let termine = false;
  const arret = fin.then(() => { termine = true; });
  if (stdin.destroyed) throw new Error(message());
  if (stdin.write(donnees)) return;
  await Promise.race([new Promise((res) => stdin.once("drain", res)), arret]);
  if (termine) throw new Error(message());
};

/** Fichiers des polices locales (OFL) : mêmes fichiers que la Motion Library existante. */
export const FICHIERS_POLICES: Record<MotionFont, [string, number][]> = {
  Archivo: [["Archivo/Archivo-Regular.ttf", 400], ["Archivo/Archivo-SemiBold.ttf", 600], ["Archivo/Archivo-Bold.ttf", 700], ["Archivo/Archivo-ExtraBold.ttf", 800], ["Archivo/Archivo-Black.ttf", 900]],
  "Archivo Condensed": [["Archivo/Archivo_Condensed-Medium.ttf", 500], ["Archivo/Archivo_Condensed-Bold.ttf", 700]],
  Anton: [["Anton/Anton-Regular.ttf", 400]],
  "Playfair Display": [["Playfair.ttf", 400]],
  Cinzel: [["Cinzel/Cinzel-Regular.ttf", 400], ["Cinzel/Cinzel-SemiBold.ttf", 600], ["Cinzel/Cinzel-Bold.ttf", 700]],
};
/** Première famille demandée par le harnais commun des gabarits pour chaque emploi (SANS / MONO / SERIF). */
export const FAMILLE_DU_GABARIT: Record<FamillePolice, string> = { sans: "Inter", mono: "JetBrains Mono", serif: "Playfair Display" };

export type DemandeRendu = {
  style: FicheStyle;
  largeur: number;
  hauteur: number;
  fps: number;
  dureeSec: number;
  texte: string;
  sousTexte: string;
  couleurs: Partial<Record<CleCouleur, string>>;
  polices: Partial<Record<FamillePolice, MotionFont>>;
  /** Fond média : le style est rendu en transparence puis superposé (capacité --alpha du pack). */
  fond: { type: "video" | "image"; chemin: string } | null;
  sortie: string;
  signal?: AbortSignal;
};

export type RapportRendu = {
  sortie: string;
  images: number;
  dureeSec: number;
  /** Énergie de mouvement par image (différence moyenne avec l'image précédente, 0-255, mesurée sur une réduction). */
  energie: number[];
  policesChargees: { emploi: FamillePolice; famille: MotionFont; nomDansLeGabarit: string; ok: boolean }[];
  erreursPage: string[];
  dureeRenduMs: number;
};

const parametresAdresse = (d: DemandeRendu) => {
  const q = new URLSearchParams({ render: "1", w: String(d.largeur), h: String(d.hauteur), dur: String(d.dureeSec), text: d.texte, sub: d.sousTexte });
  for (const [k, v] of Object.entries(d.couleurs)) if (v) q.set(k, v.replace("#", ""));
  if (d.fond) q.set("alpha", "1");
  return q;
};

/** Commande FFmpeg : images du canvas en entrée standard, fond média éventuel recadré au format, H.264. */
const argsFfmpeg = (d: DemandeRendu, png: boolean) => {
  const base = ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", png ? "png" : "mjpeg", "-framerate", String(d.fps), "-i", "-"];
  const enc = ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(d.fps), "-movflags", "+faststart"];
  if (!d.fond) return [...base, ...enc, d.sortie];
  const fond = d.fond.type === "image" ? ["-loop", "1", "-framerate", String(d.fps), "-i", d.fond.chemin] : ["-stream_loop", "-1", "-i", d.fond.chemin];
  const cadre = `scale=${d.largeur}:${d.hauteur}:force_original_aspect_ratio=increase,crop=${d.largeur}:${d.hauteur},setsar=1,fps=${d.fps}`;
  return [...base, ...fond, "-filter_complex", `[1:v]${cadre}[f];[f][0:v]overlay=0:0:shortest=1,format=yuv420p[v]`, "-map", "[v]", "-an", ...enc, d.sortie];
};

export const rendreStyle = async (d: DemandeRendu): Promise<RapportRendu> => {
  const debut = Date.now();
  // Rendu canvas par le processeur graphique (ANGLE) : mesuré 143 ms par image 1080×1920 au lieu de 704 ms (Néon, 01/11).
  // Chargé à l'exécution par Node : Next.js ne doit pas empaqueter le moteur de rendu (binaires par plateforme).
  const { openBrowser } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "@remotion/renderer")) as typeof import("@remotion/renderer");
  const navigateur = await openBrowser("chrome", { logLevel: "error", chromiumOptions: { gl: "angle" } });
  const erreursPage: string[] = [];
  try {
    const page = await navigateur.newPage({ context: () => null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: (l: { type: string; text: string }) => { if (l.type === "error") erreursPage.push(l.text); }, onLog: () => {} } as never);
    await page.setViewport({ width: Math.min(d.largeur, 1920), height: Math.min(d.hauteur, 1920), deviceScaleFactor: 1 });
    await page.goto({ url: `${pathToFileURL(d.style.fichiers.template).href}?${parametresAdresse(d)}`, timeout: 30000 });
    if ((await page.evaluate("typeof window.renderFrame")) !== "function") throw new Error(`Gabarit ${d.style.id} : renderFrame absent (chargement échoué).`);

    // Typographie : la police locale choisie est chargée SOUS LE NOM attendu par le gabarit (Inter, Playfair…).
    const policesChargees: RapportRendu["policesChargees"] = [];
    for (const [emploi, famille] of Object.entries(d.polices) as [FamillePolice, MotionFont][]) {
      const nom = FAMILLE_DU_GABARIT[emploi];
      const faces = FICHIERS_POLICES[famille].map(([f, poids]) => ({ poids, b64: readFileSync(path.join(PUBLIC_DIR, "assets", "fonts", "dr-studio", f)).toString("base64") }));
      const ok = (await page.evaluate(`(async () => {
        const faces = ${JSON.stringify(faces)};
        for (const f of faces) {
          const bin = Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
          const ff = new FontFace(${JSON.stringify(nom)}, bin.buffer, { weight: String(f.poids) });
          await ff.load(); document.fonts.add(ff);
        }
        await document.fonts.ready;
        return document.fonts.check('700 40px "${nom}"');
      })()`)) as boolean;
      policesChargees.push({ emploi, famille, nomDansLeGabarit: nom, ok });
    }

    const duree = Number(await page.evaluate("window.__dur"));
    const n = Math.round(duree * d.fps);
    const png = Boolean(d.fond);
    const ff = spawn(toolPaths().ffmpeg, argsFfmpeg(d, png), { stdio: ["pipe", "ignore", "pipe"] });
    let errFf = "";
    ff.stderr.on("data", (x: Buffer) => (errFf += x.toString()));
    const fin = new Promise<number>((r) => ff.on("close", (c) => r(c ?? 1)));
    // FFmpeg qui s'arrête tôt (fond média illisible…) : l'écriture échoue au lieu d'attendre indéfiniment « drain ».
    ff.stdin.on("error", () => {});
    const ecrire = (image: Buffer | Uint8Array) => ecrireDansProcessus(ff.stdin, image, fin, () => `FFmpeg s'est arrêté pendant le rendu : ${errFf.slice(-400)}`);
    const energie: number[] = [];
    const capture = `(([t, fmt]) => {
      renderFrame(t);
      const c = document.getElementById('c');
      const p = window.__petit || (window.__petit = Object.assign(document.createElement('canvas'), { width: 64, height: Math.max(1, Math.round(64 * c.height / c.width)) }));
      const x = p.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, p.width, p.height); x.drawImage(c, 0, 0, p.width, p.height);
      const px = x.getImageData(0, 0, p.width, p.height).data; let s = 0;
      if (window.__prec) { for (let i = 0; i < px.length; i += 4) s += Math.abs(px[i] - window.__prec[i]) + Math.abs(px[i + 1] - window.__prec[i + 1]) + Math.abs(px[i + 2] - window.__prec[i + 2]); s /= (px.length / 4) * 3; }
      window.__prec = px;
      return { img: c.toDataURL(fmt, 0.95), e: s };
    })`;
    for (let i = 0; i < n; i++) {
      if (d.signal?.aborted) throw new Error("Rendu annulé.");
      const r = (await page.evaluate(`${capture}([${i / d.fps}, ${JSON.stringify(png ? "image/png" : "image/jpeg")}])`)) as { img: string; e: number };
      energie.push(Math.round(r.e * 100) / 100);
      await ecrire(Buffer.from(r.img.slice(r.img.indexOf(",") + 1), "base64"));
    }
    ff.stdin.end();
    const code = await fin;
    if (code !== 0) throw new Error(`FFmpeg a échoué (code ${code}) : ${errFf.slice(-400)}`);
    return { sortie: d.sortie, images: n, dureeSec: duree, energie, policesChargees, erreursPage, dureeRenduMs: Date.now() - debut };
  } finally {
    await navigateur.close({ silent: true });
  }
};

/** Instants de mouvement marquants (pics d'énergie), espacés d'au moins `ecartSec` : points d'ancrage possibles des sons. */
export const instantsForts = (energie: number[], fps: number, max: number, ecartSec = 1.5) => {
  if (energie.length < 3) return [];
  const tri = [...energie].sort((a, b) => a - b);
  const seuil = Math.max(tri[Math.floor(tri.length * 0.75)], 1.5);
  const pics = energie.map((e, i) => ({ i, e })).filter(({ i, e }) => i > 0 && i < energie.length - 1 && e >= seuil && e >= energie[i - 1] && e >= energie[i + 1]);
  const choisis: { t: number; energie: number }[] = [];
  for (const p of pics.sort((a, b) => b.e - a.e)) {
    // Un son se cale sur le DÉBUT du mouvement : on remonte jusqu'au départ de la montée d'énergie.
    let j = p.i;
    while (j > 0 && energie[j - 1] < energie[j] && energie[j - 1] > seuil * 0.3) j--;
    const t = j / fps;
    if (choisis.every((c) => Math.abs(c.t - t) >= ecartSec)) choisis.push({ t, energie: p.e });
    if (choisis.length >= max) break;
  }
  return choisis.sort((a, b) => a.t - b.t);
};
