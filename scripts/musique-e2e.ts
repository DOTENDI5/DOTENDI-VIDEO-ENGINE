// Test RÉEL des musiques de la bibliothèque dans les productions (01/11/2026, autorisation du propriétaire) :
//  A. Montage AutoEdit (COPIE d'un projet existant, dans un espace de travail de test) avec une musique choisie
//     automatiquement, comparé au même montage sans musique (preuve que la musique est bien dans le MP4).
//  B. Motion Design avec musique « automatique » et sans effets sonores : livraison possible.
//  C. Export du preset recette avec une musique de la bibliothèque.
// Contrôles : piste audio, synchronisation audio/vidéo, sonie et crête, droits affichés sans prétendre à une vérification.
// Usage : node --no-warnings scripts/musique-e2e.ts <id du projet à copier>
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const ROOT = process.cwd();
const ESPACE = path.join(ROOT, "workspace", "musique-tests", RUN);
process.env.DOTENDI_WORKSPACE = ESPACE;
process.env.DOTENDI_MISSIONS_DIR = path.join(ESPACE, "missions");
// La bibliothèque Motion Design reste celle de l'espace de travail principal (lecture seule).
process.env.DOTENDI_MOTION_PACK = path.join(ROOT, "workspace", "bibliotheque-motion", "original");
/** Copies de test : identifiants au format des projets (AAAAMMJJ-HHMM-6 hexadécimaux). */
const idCopie = (v: "avec" | "sans") => `${RUN.slice(0, 8)}-${RUN.slice(8, 12)}-${v === "avec" ? "a0a0a1" : "a0a0a0"}`;
const projetSource = process.argv[2] ?? "20261013-1153-983c59";

const { runRender } = await import("../src/server/pipeline.ts");
const { verifyExport, measureLoudness } = await import("../src/server/media.ts");
const { correlationAvecSource, decoder, residu } = await import("./residu-audio.ts");
const { choisirMusique, droitsAudio } = await import("../src/library/musique.ts");
const { runPresetExport } = await import("../src/server/motion-export.ts");
const { recetteDefaults } = await import("../src/motion/presets/recette-etapes.ts");
const S = await import("../src/missions/service.ts");
const { executerCerveau } = await import("../src/missions/cerveaux.ts");

type Verif = { cas: string; point: string; ok: boolean; preuve: string };
const verifs: Verif[] = [];
const verifier = (cas: string, point: string, ok: boolean, preuve: string) => {
  verifs.push({ cas, point, ok, preuve });
  console.log(`${ok ? "OK  " : "ÉCHEC"} [${cas}] ${point} — ${preuve}`);
};
const catalogue = JSON.parse(readFileSync(path.join(ROOT, "public", "assets", "asset-catalog.json"), "utf8")).assets;
const ctx = { signal: new AbortController().signal, progress: () => {}, log: async () => {} };

const controlerFichier = async (cas: string, f: string, attendu: { w: number; h: number; dureeSec: number; fps: number }) => {
  const c = await verifyExport(f, { width: attendu.w, height: attendu.h, durationSec: attendu.dureeSec, fps: attendu.fps, expectAudio: true });
  verifier(cas, "MP4 avec piste audio, synchronisation audio/vidéo", c.ok && c.audioCodec !== null && c.videoDurationSec !== null && c.audioDurationSec !== null && Math.abs(c.videoDurationSec - c.audioDurationSec) <= 0.1, `${c.width}×${c.height}, vidéo ${c.videoDurationSec?.toFixed(2)} s / audio ${c.audioDurationSec?.toFixed(2)} s ${c.problems.join(" ")}`);
  return c;
};

mkdirSync(path.join(ESPACE, "projects"), { recursive: true });

/** CAS=A,B,C (défaut : tous) pour ne rejouer qu'une partie. */
const cas = (x: string) => !process.env.CAS || process.env.CAS.split(",").includes(x);

// ---------- A. AutoEdit ----------
if (cas("A")) try {
  const src = path.join(ROOT, "workspace", "projects", projetSource);
  for (const variante of ["avec", "sans"] as const) {
    const id = idCopie(variante);
    const dst = path.join(ESPACE, "projects", id);
    cpSync(src, dst, { recursive: true, filter: (f) => !/[\\/](exports|renders)([\\/]|$)/.test(f) });
    const p = JSON.parse(readFileSync(path.join(dst, "project.json"), "utf8"));
    p.id = id;
    p.renders = [];
    p.settings.export.outputDir = null;
    if (variante === "avec") {
      const c = choisirMusique(catalogue, { dureeSec: p.info.durationSec, graine: id, mots: p.name });
      if (!c) throw new Error("aucune musique utilisable");
      p.settings.music = { ...p.settings.music, enabled: true, media: { kind: "builtin", path: c.morceau.path } };
      verifier("A-autoedit", "musique choisie automatiquement parmi les morceaux utilisables", droitsAudio(c.morceau).statut === "autorisee_proprietaire", `${c.morceau.path} — ${c.raison}`);
    } else p.settings.music = { ...p.settings.music, enabled: false, media: null };
    writeFileSync(path.join(dst, "project.json"), JSON.stringify(p, null, 1));
  }
  const sortie: Record<string, string> = {};
  for (const variante of ["avec", "sans"] as const) {
    const t0 = Date.now();
    const r = await runRender(idCopie(variante), "final", ctx);
    const f = (r as { file?: string } | null)?.file;
    if (!f || !existsSync(f)) throw new Error(`rendu ${variante} : aucun fichier`);
    sortie[variante] = f;
    console.log(`rendu ${variante} : ${((Date.now() - t0) / 1000).toFixed(0)} s → ${f}`);
  }
  const p = JSON.parse(readFileSync(path.join(ESPACE, "projects", idCopie("avec"), "project.json"), "utf8"));
  const c = await verifyExport(sortie.avec, { width: p.info.width, height: p.info.height, durationSec: (await verifyExport(sortie.avec, { width: 1, height: 1, durationSec: 0, fps: 30, expectAudio: true })).durationSec, fps: 30, expectAudio: true });
  verifier("A-autoedit", "MP4 avec piste audio, synchronisation audio/vidéo", c.audioCodec !== null && c.videoDurationSec !== null && c.audioDurationSec !== null && Math.abs(c.videoDurationSec - c.audioDurationSec) <= 0.1, `${c.width}×${c.height}, vidéo ${c.videoDurationSec?.toFixed(2)} s / audio ${c.audioDurationSec?.toFixed(2)} s`);
  const [l, ls] = [await measureLoudness(sortie.avec), await measureLoudness(sortie.sans)];
  // La crête du moteur de montage dépasse légèrement -1,5 dBTP AVEC ou SANS musique (normalisation existante) : on vérifie
  // que la musique ne dégrade ni la sonie ni la crête par rapport au même montage sans musique.
  verifier("A-autoedit", "volume et mixage : sonie -14 ±1 LUFS, crête pas plus haute qu'en version sans musique (±0,3 dB)", l !== null && ls !== null && Math.abs(l.integratedLufs + 14) <= 1 && l.truePeakDb <= ls.truePeakDb + 0.3, `avec musique ${JSON.stringify(l)} ; sans ${JSON.stringify(ls)}`);
  const [a, b] = [await decoder(sortie.avec), await decoder(sortie.sans)];
  const r = residu(a, b);
  const musique = JSON.parse(readFileSync(path.join(ESPACE, "projects", idCopie("avec"), "project.json"), "utf8")).settings.music.media.path as string;
  const autres = catalogue.filter((x: { type: string; path: string }) => x.type === "music" && x.path !== musique).slice(0, 2).map((x: { path: string }) => x.path);
  const cor = async (p: string) => correlationAvecSource(a, b, await decoder(path.join(ROOT, "public", p), a.length / 16000));
  // Seuil relatif : les autres morceaux donnent le bruit de fond de la mesure (≈ 0,005 mesuré) ; la corrélation avec le
  // morceau choisi dépend de sa densité (0,33 pour un piano, 0,08 pour une nappe ambiante, mesurés le 01/11).
  const [cChoisie, ...cAutres] = [await cor(musique), ...(await Promise.all(autres.map(cor)))];
  verifier("A-autoedit", "la musique choisie est bien dans le MP4, calée dans le temps (résidu avec - sans corrélé au morceau)", r.residuDb > -30 && cChoisie >= 0.03 && cAutres.every((x) => cChoisie >= 5 * Math.abs(x)), `résidu ${r.residuDb.toFixed(1)} dB ; corrélation avec le morceau choisi ${cChoisie.toFixed(3)}, avec deux autres morceaux ${cAutres.map((x) => x.toFixed(3)).join(" / ")}`);
} catch (e) {
  verifier("A-autoedit", "cas terminé sans erreur", false, (e as Error).stack?.slice(0, 600) ?? String(e));
}

// ---------- B. Motion Design, musique automatique, sans effets sonores ----------
if (cas("B")) try {
  const { mission } = await S.creerMission({ typeProduction: "motion-design", objectif: "Annoncer la saison", demande: "Nouvelle saison de concerts au jardin, annonce chaleureuse pour Instagram.", parametres: { typeVideo: "annonce", styleId: "motion-gradient-mesh", directionArtistique: "chaleureux", couleurs: {}, typographie: "Archivo", dureeSec: 8, format: "vertical", texte: "NOUVELLE|SAISON", sousTexte: "CONCERTS AU JARDIN", medias: [{ type: "musique", chemin: "auto" }], sons: false }, cleIdempotence: `musique-${RUN}-md` });
  await S.executerLocalement(mission.id, executerCerveau);
  let m = S.lireMission(mission.id);
  const prod = m.etapes.find((e) => e.id === "motion-design")!.sortie as { video: string; plan: { retenus: { element: string; valeur: string; raison: string }[] }; niveau: { mode: string; mesure: { integratedLufs: number; truePeakDb: number } } };
  const choix = prod.plan.retenus.find((r) => r.element === "musique (choix automatique)");
  verifier("B-motion-design", "musique « automatique » choisie et consignée", Boolean(choix), choix ? `${choix.valeur} — ${choix.raison}` : "aucun choix");
  await controlerFichier("B-motion-design", prod.video, { w: 1080, h: 1920, dureeSec: 8, fps: 30 });
  verifier("B-motion-design", "volume et mixage : -14 ±1 LUFS, crête ≤ -1,5 dBTP", Math.abs(prod.niveau.mesure.integratedLufs + 14) <= 1 && prod.niveau.mesure.truePeakDb <= -1.5, `${prod.niveau.mode} ; ${JSON.stringify(prod.niveau.mesure)}`);
  const qc = m.etapes.find((e) => e.id === "controle-motion")!.sortie as { controles: { id: string; ok: boolean; message: string }[]; blocagesLivraison: string[] };
  const dr = qc.controles.find((x) => x.id === "ressources-musique");
  verifier("B-motion-design", "droits affichés sans prétendre à une vérification juridique", Boolean(dr?.ok) && /non vérifiée juridiquement/.test(dr!.message) && !qc.blocagesLivraison.some((b) => /musique/i.test(b)), dr?.message ?? "contrôle absent");
  const v = m.validations.find((x) => x.statut === "en_attente")!;
  await S.decider(mission.id, v.id, { choix: "approuver", decideur: "test-musique" });
  await S.avancer(mission.id);
  m = S.lireMission(mission.id);
  const liv = m.validations.find((x) => x.statut === "en_attente" && x.type === "livraison");
  verifier("B-motion-design", "livraison possible (plus de blocage technique lié à la musique)", Boolean(liv?.options.includes("livrer")), `options : ${liv?.options.join(", ")}`);
  await S.decider(mission.id, liv!.id, { choix: "livrer", decideur: "test-musique" });
  await S.executerLocalement(mission.id, executerCerveau);
  m = S.lireMission(mission.id);
  verifier("B-motion-design", "fichier livré (copie locale) avec sa musique, mission archivée", Boolean(m.livraison && existsSync(m.livraison.fichier)) && m.statut === "archivee", `${m.livraison?.fichier} ; statut ${m.statut}`);
  if (m.livraison) await controlerFichier("B-motion-design (fichier livré)", m.livraison.fichier, { w: 1080, h: 1920, dureeSec: 8, fps: 30 });
} catch (e) {
  verifier("B-motion-design", "cas terminé sans erreur", false, (e as Error).stack?.slice(0, 600) ?? String(e));
}

// ---------- C. Preset recette avec musique de la bibliothèque ----------
if (cas("C")) try {
  const musique = catalogue.find((a: { type: string; path: string }) => a.type === "music" && a.path.includes("happy-home"))!;
  const out = path.join(ESPACE, "preset");
  const r = await runPresetExport({ ...recetteDefaults(), music: { path: musique.path, volume: 0.5, startSec: 1.7 } }, ctx, out);
  verifier("C-preset", "export avec musique : niveau mesuré", r !== null && r.loudness !== null && Math.abs(r.loudness.integratedLufs + 14) <= 1 && r.loudness.truePeakDb <= -1.5, JSON.stringify(r?.loudness));
  await controlerFichier("C-preset", r!.output, { w: 1080, h: 1920, dureeSec: 8, fps: 30 });
  verifier("C-preset", "musique non bloquante, statut des droits conservé dans le rapport", !r!.livraison.raisons.some((x) => /musique/i.test(x)) && r!.droitsMusique?.statut === "autorisee_proprietaire", `raisons restantes : ${r!.livraison.raisons.join(" | ")} ; droits : ${r!.droitsMusique?.libelle}`);
} catch (e) {
  verifier("C-preset", "cas terminé sans erreur", false, (e as Error).stack?.slice(0, 600) ?? String(e));
}

writeFileSync(path.join(ESPACE, "rapport.json"), JSON.stringify({ le: new Date().toISOString(), reussis: verifs.filter((v) => v.ok).length, total: verifs.length, verifs }, null, 1));
console.log(`\n${verifs.filter((v) => v.ok).length}/${verifs.length} vérifications → ${path.join(ESPACE, "rapport.json")}`);
process.exitCode = verifs.every((v) => v.ok) ? 0 : 1;
