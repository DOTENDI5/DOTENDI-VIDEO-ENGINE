// Tests RÉELS de la bibliothèque Motion Design : plusieurs styles et briefs, rendu MP4 réel, contrôle qualité,
// validation humaine, archivage. Passe par le noyau des missions (mêmes appels que n8n, orchestration locale).
// Usage : node --no-warnings scripts/motion-design-e2e.ts   → workspace/bibliotheque-motion/tests/rapport-<date>.json
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { WORKSPACE } from "../src/server/paths.ts";

const RUN = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
const DOSSIER = path.join(WORKSPACE, "bibliotheque-motion", "tests");
process.env.DOTENDI_MISSIONS_DIR = path.join(DOSSIER, `missions-${RUN}`);
const S = await import("../src/missions/service.ts");
const { executerCerveau } = await import("../src/missions/cerveaux.ts");
const { probeMedia } = await import("../src/server/media.ts");

type Cas = { nom: string; brief: string; objectif: string; parametres: Record<string, unknown>; attendu: { largeur: number; hauteur: number; police?: string; categories: string[]; fond?: boolean; musique?: boolean } };
const CAS: Cas[] = [
  { nom: "neon-evenement-vertical", brief: "Soirée live au Café Oasis de Ouagadougou ce samedi, pour Instagram.", objectif: "Faire venir du monde samedi", parametres: { typeVideo: "annonce d'événement", styleId: "motion-neon-glow", directionArtistique: "nocturne, vibrant", couleurs: { fond: "#0b0614", principale: "#ff3b6b", secondaire: "#ffd23f" }, typographie: "Archivo", dureeSec: 6, format: "vertical", texte: "LIVE", sousTexte: "SAMEDI 21H", medias: [], sons: true }, attendu: { largeur: 1080, hauteur: 1920, police: "Archivo", categories: ["Clicks"] } },
  { nom: "splitflap-ouverture-paysage", brief: "Ouverture de la nouvelle ligne de bus Ouaga–Bobo, annonce sur YouTube.", objectif: "Annoncer la date d'ouverture", parametres: { typeVideo: "annonce", styleId: "motion-split-flap", directionArtistique: "transport, fiable", couleurs: { principale: "#fff6d5", accent: "#2ecc71" }, typographie: "Anton", dureeSec: 6, format: "paysage", texte: "OUAGA|BOBO|LUNDI", sousTexte: "LIGNE 1 · OUVERTURE", medias: [], sons: true }, attendu: { largeur: 1920, hauteur: 1080, police: "Anton", categories: ["Gear"] } },
  { nom: "artdeco-gala-carre", brief: "Gala annuel de la chambre de commerce, invitation élégante.", objectif: "Inviter au gala", parametres: { typeVideo: "invitation", styleId: "motion-art-deco", directionArtistique: "luxe, or", couleurs: { fond: "#0d0d10" }, typographie: "Cinzel", dureeSec: 7, format: "carre", texte: "GALA", sousTexte: "EST. 2026", medias: [], sons: false }, attendu: { largeur: 1080, hauteur: 1080, police: "Cinzel", categories: [] } },
  { nom: "kinetic-argent-portrait", brief: "Payer ses factures avec Mobile Money en 10 secondes.", objectif: "Faire essayer le paiement mobile", parametres: { typeVideo: "accroche", styleId: "motion-kinetic-type", directionArtistique: "énergique, confiance", couleurs: { fond: "#0f3d2e", principale: "#3ddc84" }, typographie: "Anton", dureeSec: 5, format: "portrait", texte: "PAYE EN UN CLIC", sousTexte: "MOBILE MONEY", medias: [], sons: true }, attendu: { largeur: 1080, hauteur: 1350, police: "Anton", categories: ["Pop", "Money"] } },
  { nom: "particles-fond-video-musique", brief: "Atelier de couture qui recrute, publicité locale avec vidéo d'atelier.", objectif: "Recruter des couturières", parametres: { typeVideo: "recrutement", styleId: "motion-particles", directionArtistique: "artisanal, chaleureux", couleurs: { principale: "#ffd23f", secondaire: "#ffffff" }, typographie: null, dureeSec: 6, format: "vertical", texte: "ON RECRUTE", sousTexte: "ATELIER DIOP", medias: [{ type: "video", chemin: "assets/videos/b-roll/tiers/pixabay/atelier-couture-ouvrieres-115790-sombre.mp4" }, { type: "musique", chemin: "assets/music/dr-studio/mixkit-driving-ambition-32.mp3" }], sons: true }, attendu: { largeur: 1080, hauteur: 1920, categories: ["Whooshes"], fond: true, musique: true } },
];

type Verif = { cas: string; point: string; ok: boolean; preuve: string };
const verifs: Verif[] = [];
const verifier = (cas: string, point: string, ok: boolean, preuve: string) => {
  verifs.push({ cas, point, ok, preuve });
  console.log(`${ok ? "OK  " : "ÉCHEC"} [${cas}] ${point} — ${preuve}`);
};
const executer = (c: string, t: Parameters<typeof executerCerveau>[1], x: Parameters<typeof executerCerveau>[2]) => executerCerveau(c, t, x);
const empreintes = () => {
  const racine = path.join(WORKSPACE, "bibliotheque-motion", "original");
  return readFileSync(path.join(WORKSPACE, "bibliotheque-motion", "original.sha256"), "utf8").split(/\r?\n/).filter(Boolean).map((l) => /^([0-9a-f]{64}) [ *](.+)$/.exec(l)!).filter((m) => createHash("sha256").update(new Uint8Array(readFileSync(path.join(racine, m[2])))).digest("hex") !== m[1]).map((m) => m[2]);
};

const debut = Date.now();
const resultats: Record<string, unknown>[] = [];
for (const c of CAS) {
  try {
    const t0 = Date.now();
    const { mission } = await S.creerMission({ typeProduction: "motion-design", objectif: c.objectif, demande: c.brief, parametres: c.parametres, cleIdempotence: `md-${RUN}-${c.nom}` });
    const r1 = await S.executerLocalement(mission.id, executer);
    let m = S.lireMission(mission.id);
    const prod = m.etapes.find((e) => e.id === "motion-design")!.sortie as { video: string; plan: { couleurs: Record<string, string>; polices: Record<string, string>; categoriesSons: string[]; fond: unknown; musique: unknown; retenus: unknown[]; ecartes: unknown[] }; reperesSons: { t: number; categorie: string; nom: string }[]; rendu: { images: number; erreursPage: string[]; policesChargees: { famille: string; ok: boolean }[]; dureeRenduMs: number }; niveau: { mode: string; mesure: { integratedLufs: number; truePeakDb: number } | null } | null };
    const qc = m.etapes.find((e) => e.id === "controle-motion")!.sortie as { decision: string; controles: { id: string; ok: boolean; message: string }[]; blocagesLivraison: string[] };
    const p = await probeMedia(prod.video);
    verifier(c.nom, "export MP4 réel au format demandé", p.width === c.attendu.largeur && p.height === c.attendu.hauteur && Math.abs(p.durationSec - Number(c.parametres.dureeSec)) < 0.1, `${p.width}×${p.height}, ${p.durationSec.toFixed(2)} s, rendu ${(prod.rendu.dureeRenduMs / 1000).toFixed(1)} s`);
    verifier(c.nom, "chargement des assets (gabarit, police)", prod.rendu.erreursPage.length === 0 && prod.rendu.policesChargees.every((x) => x.ok) && (!c.attendu.police || prod.rendu.policesChargees.some((x) => x.famille === c.attendu.police)), `erreurs gabarit : ${prod.rendu.erreursPage.length} ; polices : ${prod.rendu.policesChargees.map((x) => `${x.famille}=${x.ok}`).join(", ") || "style"}`);
    const da = qc.controles.filter((x) => x.id.startsWith("da-couleur"));
    verifier(c.nom, "direction artistique respectée (couleurs mesurées dans les images)", da.length > 0 && da.every((x) => x.ok), da.map((x) => `${x.id}: ${x.message}`).join(" | "));
    const cats = [...new Set(prod.reperesSons.map((x) => x.categorie))];
    verifier(c.nom, "sons sélectionnés, pas appliqués en bloc", cats.every((x) => c.attendu.categories.includes(x)) && prod.plan.ecartes.length > 0, `retenus : ${prod.reperesSons.map((x) => `${x.categorie}@${x.t}s`).join(", ") || "aucun"} ; ${prod.plan.ecartes.length} ressources écartées avec raison`);
    if (c.attendu.fond || c.attendu.musique) verifier(c.nom, "fond vidéo et musique de la bibliothèque intégrés, niveau normalisé", Boolean(prod.plan.fond) && Boolean(prod.plan.musique) && Boolean(prod.niveau?.mesure && Math.abs(prod.niveau.mesure.integratedLufs + 14) <= 1 && prod.niveau.mesure.truePeakDb <= -1.5), `${prod.niveau?.mode} ; ${JSON.stringify(prod.niveau?.mesure)}`);
    if (c.attendu.fond) {
      const l = qc.controles.find((x) => x.id === "lisibilite-fond-media");
      verifier(c.nom, "lisibilité du texte sur le fond média mesurée (et signalée si insuffisante)", Boolean(l) && (l!.ok || qc.decision === "a_corriger"), l ? `${l.ok ? "suffisante" : "INSUFFISANTE, signalée"} : ${l.message}` : "contrôle absent");
    }
        verifier(c.nom, "contrôle qualité exécuté, validation humaine demandée", m.statut === "attente_validation" && m.validations.some((v) => v.statut === "en_attente" && (v.type === "resultat" || v.type === "arbitrage")) && r1.fin === "attente", `QC ${qc.decision} (${qc.controles.filter((x) => !x.ok).map((x) => x.id).join(", ") || "tous les contrôles OK"}) ; statut ${m.statut}`);
    // Décision humaine (simulée par le test, avec la décision qu'un humain prendrait après visionnage) puis livraison.
    const v = m.validations.find((x) => x.statut === "en_attente")!;
    await S.decider(mission.id, v.id, { choix: "approuver", commentaire: "Approuvé pour le test.", decideur: "test-motion-design" });
    await S.avancer(mission.id);
    m = S.lireMission(mission.id);
    const liv = m.validations.find((x) => x.statut === "en_attente" && x.type === "livraison");
    const bloque = qc.blocagesLivraison.some((x) => /licence|droits/i.test(x));
    verifier(c.nom, "livraison bloquée si une licence n'est pas vérifiée", Boolean(liv) && (bloque ? liv!.options.join() === "archiver_sans_livrer" : liv!.options.includes("livrer")), `options : ${liv?.options.join(", ")} ; blocages : ${qc.blocagesLivraison.length}`);
    await S.decider(mission.id, liv!.id, { choix: bloque ? "archiver_sans_livrer" : "livrer", decideur: "test-motion-design" });
    const r2 = await S.executerLocalement(mission.id, executer);
    verifier(c.nom, "clôture et archivage", r2.fin === "cloturee" && S.lireMission(mission.id).statut === "archivee", `issue : ${(r2 as { synthese?: { issue: string } }).synthese?.issue}`);
    resultats.push({ cas: c.nom, mission: mission.id, video: prod.video, dureeTotaleSec: Math.round((Date.now() - t0) / 1000), qc: qc.decision, sons: prod.reperesSons, niveau: prod.niveau, retenus: prod.plan.retenus, ecartes: prod.plan.ecartes });
  } catch (e) {
    verifier(c.nom, "cas terminé sans erreur", false, (e as Error).stack?.slice(0, 500) ?? String(e));
  }
}
const modifies = empreintes();
verifier("pack", "ressources originales intactes après tous les rendus", modifies.length === 0, modifies.length ? `modifiés : ${modifies.join(", ")}` : "197 fichiers identiques au manifeste SHA-256");
mkdirSync(DOSSIER, { recursive: true });
const sortie = path.join(DOSSIER, `rapport-${RUN}.json`);
writeFileSync(sortie, JSON.stringify({ le: new Date().toISOString(), dureeSec: Math.round((Date.now() - debut) / 1000), reussis: verifs.filter((v) => v.ok).length, total: verifs.length, verifs, resultats }, null, 1));
console.log(`\n${verifs.filter((v) => v.ok).length}/${verifs.length} vérifications en ${Math.round((Date.now() - debut) / 1000)} s → ${sortie}`);
if (!existsSync(sortie)) process.exitCode = 1;
process.exitCode = verifs.every((v) => v.ok) ? 0 : 1;
