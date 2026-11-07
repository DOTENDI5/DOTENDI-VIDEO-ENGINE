// Aperçus GIF des 20 styles Motion Design, RENDUS PAR LE MOTEUR RÉEL (rendreStyle : gabarit du style, canvas, FFmpeg),
// puis convertis en GIF muets, courts et optimisés (palette dédiée par style). Un fichier par style.
// Ce sont des APERÇUS du style (texte d'exemple, résolution réduite), pas des vidéos livrées.
// Usage : node --no-warnings scripts/apercus-gif-styles.ts [dossierSortieGif] [idStyle…]
import { spawnSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chargerStyles } from "../src/motion-pack/catalogue.ts";
import { rendreStyle } from "../src/motion-pack/rendu.ts";
import { toolPaths } from "../src/server/tools.ts";

const sortieGif = path.resolve(process.argv[2] || path.join("..", "business-studio-dotendi-tm", "public", "apercus", "motion-design"));
const filtre = new Set(process.argv.slice(3));
const FPS_GIF = 10, COULEURS = 64, DUREE_MAX = 6;
const travail = path.resolve("workspace", "apercus-styles");
mkdirSync(sortieGif, { recursive: true });
mkdirSync(travail, { recursive: true });
const { ffmpeg, ffprobe } = toolPaths();

const LARGEUR = 540, HAUTEUR = 960, FPS = 24; // rendu ; le GIF est réduit à 240×426, 10 i/s, 6 s maximum
const manifeste: Record<string, unknown>[] = [];
for (const style of chargerStyles().sort((a, b) => a.numero - b.numero)) {
  if (filtre.size && !filtre.has(style.id)) continue;
  const mp4 = path.join(travail, `${style.id}.mp4`);
  const gif = path.join(sortieGif, `${style.id}.gif`);
  const debut = Date.now();
  try {
    const r = await rendreStyle({ style, largeur: LARGEUR, hauteur: HAUTEUR, fps: FPS, dureeSec: Math.min(style.defauts.dureeSec || 6, 6), texte: "HINAYA MOTION DESIGN", sousTexte: "Aperçu du style", couleurs: {}, polices: {}, fond: null, sortie: mp4 });
    const dureeGif = Math.min(r.dureeSec, DUREE_MAX);
    const filtreGif = `fps=${FPS_GIF},scale=240:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${COULEURS}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
    const f = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-t", String(dureeGif), "-i", mp4, "-an", "-filter_complex", filtreGif, "-loop", "0", gif], { encoding: "utf8" });
    if (f.status !== 0) throw new Error(`GIF : ${f.stderr.slice(-300)}`);
    const p = spawnSync(ffprobe, ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=width,height,nb_read_frames", "-of", "json", gif], { encoding: "utf8" });
    const s = (JSON.parse(p.stdout) as { streams: { width: number; height: number; nb_read_frames: string }[] }).streams[0];
    const energieMoy = r.energie.reduce((x, y) => x + y, 0) / Math.max(1, r.energie.length);
    const ligne = { id: style.id, numero: style.numero, nom: style.nom, fichier: `${style.id}.gif`, largeur: s.width, hauteur: s.height, images: Number(s.nb_read_frames), dureeSec: dureeGif, octets: statSync(gif).size, mouvementMoyen: Math.round(energieMoy * 100) / 100, erreursPage: r.erreursPage.length, renduMs: Date.now() - debut };
    manifeste.push(ligne);
    console.log(`OK  ${String(style.numero).padStart(2)} ${style.id.padEnd(22)} ${s.width}×${s.height} ${ligne.images} images ${(ligne.octets / 1024).toFixed(0)} Ko mouvement ${ligne.mouvementMoyen}`);
  } catch (e) {
    manifeste.push({ id: style.id, numero: style.numero, nom: style.nom, erreur: (e as Error).message.slice(0, 300) });
    console.log(`ÉCHEC ${style.id} : ${(e as Error).message.slice(0, 200)}`);
  }
}
writeFileSync(path.join(sortieGif, "manifeste.json"), JSON.stringify({ genere: new Date().toISOString(), source: "moteur de rendu Motion Design (rendreStyle), texte d'exemple, sans son", styles: manifeste }, null, 1));
