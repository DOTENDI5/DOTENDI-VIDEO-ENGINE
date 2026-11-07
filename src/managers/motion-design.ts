// Manager Motion Design : reçoit une commande structurée, vérifie qu'elle est productible (données, style, worker,
// capacité), prépare la distribution vers le worker « cr-motion-design » et rend un plan. Il ne rend AUCUNE vidéo et
// n'engage aucune dépense : la vérification réutilise la lecture et la planification du cerveau existant
// (`lireEntreeMotionDesign`, `planifier`), sans rien dupliquer. Lecture seule de l'état global (ressource, historique).
// Il applique la direction artistique du profil client et vérifie les fichiers fournis avant toute distribution.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chargerStyles } from "../motion-pack/catalogue.ts";
import { lireEntreeMotionDesign, planifier } from "../motion-pack/cerveau.ts";
import { racineMissions } from "../missions/service.ts";
import { MOTION_FONTS, type MotionFont } from "../motion/schema.ts";
import { PUBLIC_DIR, ROOT } from "../server/paths.ts";

export const WORKER_MOTION = "cr-motion-design";
/** Capacité de la ressource « rendu » : un rendu à la fois sur la machine (verrou exclusif du noyau), non mesurée au-delà. */
export const PLACES_RENDU = 1;

type Verification = { id: string; ok: boolean; message: string };
type Carte = { statut: string; raisonStatut: string; ressource: string | null };

/** Occupation actuelle d'une ressource exclusive (bail non expiré), lue sans la prendre. */
export const occupationRessource = (nom: string): string | null => {
  const f = path.join(racineMissions(), ".ressources", `${nom}.json`);
  if (!existsSync(f)) return null;
  const x = JSON.parse(readFileSync(f, "utf8")) as { jusqua: string; missionId: string; etapeId: string };
  return Date.parse(x.jusqua) > Date.now() ? `${x.missionId}/${x.etapeId}` : null;
};

/** Durée de rendu moyenne mesurée sur les productions motion design terminées (aucune valeur inventée). */
export const historiqueRendu = () => {
  const racine = racineMissions();
  const mesures: number[] = [];
  if (existsSync(racine)) {
    for (const d of readdirSync(racine, { withFileTypes: true })) {
      const f = path.join(racine, d.name, "mission.json");
      if (!d.isDirectory() || !existsSync(f)) continue;
      const m = JSON.parse(readFileSync(f, "utf8")) as { typeProduction: string; etapes: { id: string; statut: string; simule: boolean; sortie: { rendu?: { dureeRenduMs?: number } } | null }[] };
      if (m.typeProduction !== "motion-design") continue;
      const e = m.etapes.find((x) => x.id === "motion-design" && x.statut === "terminee" && !x.simule);
      const ms = e?.sortie?.rendu?.dureeRenduMs;
      if (typeof ms === "number" && ms > 0) mesures.push(ms / 1000);
    }
  }
  return {
    renduSec: mesures.length ? Math.round((mesures.reduce((a, b) => a + b, 0) / mesures.length) * 10) / 10 : null,
    base: mesures.length,
    methode: mesures.length ? `moyenne des durées de rendu mesurées sur ${mesures.length} production(s) motion design réelle(s), tous styles et formats confondus` : "aucune production mesurée : pas d'estimation",
  };
};

type Profil = { statut?: string; identite?: { palette?: Record<string, string>; polices?: Record<string, string> }; objectif?: { ton?: string } };

/** Profil client du studio (studio/clients/<slug>/profil.json). Le modèle vierge (_MODELE) n'est jamais utilisé. */
export const lireProfilClient = (slug: unknown): { slug: string; profil: Profil } | null => {
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9_-]{1,59}$/.test(slug)) return null;
  const f = path.join(ROOT, "studio", "clients", slug, "profil.json");
  if (!existsSync(f)) return null;
  const profil = JSON.parse(readFileSync(f, "utf8")) as Profil;
  return profil.statut === "modele" ? null : { slug, profil };
};

/**
 * Direction artistique du client appliquée à la commande : uniquement les rôles que la commande ne fixe pas elle-même
 * (la commande prime). Palette du profil → couleurs du worker ; police de titre → typographie si elle existe localement.
 */
export const appliquerProfil = (parametres: Record<string, unknown>, p: Profil) => {
  const appliques: string[] = [];
  const ecartes: string[] = [];
  const couleurs = { ...((parametres.couleurs as Record<string, string> | undefined) ?? {}) };
  const palette = p.identite?.palette ?? {};
  for (const [depuis, vers] of [["fond", "fond"], ["texte", "principale"], ["secondaire", "secondaire"], ["accent", "accent"]] as const) {
    const v = palette[depuis]?.trim();
    if (!v) continue;
    if (couleurs[vers]) ecartes.push(`couleur ${depuis} du profil (${v}) : la commande fixe déjà « ${vers} »`);
    else if (!/^#?[0-9a-fA-F]{6}$/.test(v)) ecartes.push(`couleur ${depuis} du profil invalide : ${v}`);
    else {
      couleurs[vers] = v.startsWith("#") ? v : `#${v}`;
      appliques.push(`couleur ${vers} = ${couleurs[vers]} (palette « ${depuis} » du profil)`);
    }
  }
  let typographie = parametres.typographie ?? null;
  const titre = p.identite?.polices?.titre?.trim();
  if (titre && !typographie) {
    if (MOTION_FONTS.includes(titre as MotionFont)) {
      typographie = titre;
      appliques.push(`typographie = ${titre} (police de titre du profil)`);
    } else ecartes.push(`police de titre du profil « ${titre} » absente des polices locales (${MOTION_FONTS.join(", ")}) : non substituée`);
  }
  let directionArtistique = parametres.directionArtistique;
  if (!directionArtistique && p.objectif?.ton?.trim()) {
    directionArtistique = p.objectif.ton.trim();
    appliques.push(`direction artistique = ton du profil (« ${directionArtistique} »)`);
  }
  return { parametres: { ...parametres, couleurs, typographie, ...(directionArtistique ? { directionArtistique } : {}) }, appliques, ecartes };
};

const EXTENSIONS: Record<string, RegExp> = { video: /.(mp4|mov|webm|mkv)$/i, image: /.(png|jpe?g|webp)$/i, musique: /.(mp3|wav|m4a|ogg|aac)$/i };
const resoudre = (p: string) => (path.isAbsolute(p) ? p : p.startsWith("assets/") ? path.join(PUBLIC_DIR, p) : path.join(ROOT, p));

/** Fichiers fournis par la commande : présents, dans le projet, et du type annoncé (le décodage n'est pas vérifié ici). */
export const verifierFichiers = (medias: unknown) => {
  const problemes: string[] = [];
  const liste = Array.isArray(medias) ? (medias as { type?: string; chemin?: string }[]) : [];
  for (const m of liste) {
    if (m?.chemin === "auto") continue;
    const c = typeof m?.chemin === "string" ? resoudre(m.chemin) : "";
    if (!c || !path.resolve(c).startsWith(path.resolve(ROOT))) problemes.push(`média hors du projet : ${String(m?.chemin)}`);
    else if (!existsSync(c)) problemes.push(`fichier introuvable : ${m.chemin}`);
    else if (!EXTENSIONS[String(m.type)]?.test(c)) problemes.push(`fichier ${m.chemin} : extension incompatible avec le type « ${String(m.type)} »`);
  }
  return { nombre: liste.length, problemes };
};

export type EntreeManager = { commandeId: string; service: string; client: { id?: string; nom?: string } | null; objectif: string; brief: string; parametres: Record<string, unknown> };

/**
 * Analyse d'une commande Motion Design. `carteWorker` : carte du worker (lue par l'appelant, source de vérité de sa
 * disponibilité). Décision : « pret » (distribuable), « incomplet » (données à fournir), « refuse » (non productible).
 */
export const analyserCommandeMotion = (e: EntreeManager, carteWorker: Carte) => {
  const verifications: Verification[] = [];
  const manquants: string[] = [];
  let refus = false;
  const v = (id: string, ok: boolean, message: string) => verifications.push({ id, ok, message });

  v("service", e.service === "motion-design", e.service === "motion-design" ? "service motion-design pris en charge par ce manager" : `service « ${e.service} » hors du périmètre du manager Motion Design`);
  if (e.service !== "motion-design") refus = true;

  const disponible = carteWorker.statut !== "indisponible";
  v("worker", disponible, `${WORKER_MOTION} : ${carteWorker.statut} (${carteWorker.raisonStatut})`);
  if (!disponible) refus = true;

  // Profil client et direction artistique : appliqués aux rôles que la commande laisse libres.
  const trouve = lireProfilClient(e.client?.id);
  let parametres = e.parametres;
  if (trouve) {
    const ap = appliquerProfil(e.parametres, trouve.profil);
    parametres = ap.parametres;
    const brouillon = trouve.profil.statut !== "approuve";
    v("profil-client", true, `profil « ${trouve.slug} » (statut ${trouve.profil.statut ?? "inconnu"}${brouillon ? " : choix à confirmer par le client" : ""}) ; appliqué : ${ap.appliques.join(" ; ") || "rien (la commande fixe tout)"}${ap.ecartes.length ? ` ; écarté : ${ap.ecartes.join(" ; ")}` : ""}`);
  } else v("profil-client", true, "aucun profil client enregistré : seules les données de la commande sont utilisées");

  const fichiers = verifierFichiers(e.parametres.medias);
  v("fichiers", fichiers.problemes.length === 0, fichiers.nombre ? (fichiers.problemes.join(" ; ") || `${fichiers.nombre} fichier(s) présent(s), dans le projet, de type conforme`) : "aucun fichier fourni");
  manquants.push(...fichiers.problemes);

  const lu = lireEntreeMotionDesign({ ...parametres, brief: e.brief, objectif: e.objectif });
  let plan: ReturnType<typeof planifier> | null = null;
  if ("problemes" in lu) {
    v("donnees", false, lu.problemes.join(" "));
    manquants.push(...lu.problemes);
  } else {
    v("donnees", true, "brief, objectif, format et durée lisibles par le worker");
    const fiches = chargerStyles();
    v("bibliotheque", fiches.length > 0, `${fiches.length} styles disponibles dans la bibliothèque Motion Design`);
    try {
      plan = planifier(lu.entree, fiches);
      v("plan", true, `style ${plan.styleNom}, ${plan.largeur}×${plan.hauteur}, ${plan.dureeSec} s ; ${plan.retenus.length} choix retenus, ${plan.ecartes.length} écartés`);
    } catch (err) {
      const besoin = (err as { besoinHumain?: boolean }).besoinHumain;
      v("plan", false, (err as Error).message);
      if (besoin) manquants.push((err as Error).message);
      else refus = true;
    }
  }

  const ressource = carteWorker.ressource;
  const occupant = ressource ? occupationRessource(ressource) : null;
  v("capacite", true, ressource ? `ressource « ${ressource} » : ${PLACES_RENDU} place, ${occupant ? `occupée par ${occupant} (la production attendra son tour)` : "libre"}` : "aucune ressource exclusive");


  const decision = refus ? "refuse" : manquants.length ? "incomplet" : "pret";
  return {
    commandeId: e.commandeId,
    service: "motion-design" as const,
    decision,
    verifications,
    manquants,
    distribution: decision === "pret" && !("problemes" in lu) ? [{ typeProduction: "motion-design" as const, worker: WORKER_MOTION, controle: "cr-controle-creatif/motion-design", ressource, parametres: { ...lu.entree } as unknown as Record<string, unknown> }] : [],
    capacite: { ressource, places: PLACES_RENDU, occupee: Boolean(occupant), occupant },
    estimation: historiqueRendu(),
    plan: plan ? { styleId: plan.styleId, styleNom: plan.styleNom, largeur: plan.largeur, hauteur: plan.hauteur, dureeSec: plan.dureeSec, avertissements: plan.avertissements, ecartes: plan.ecartes } : null,
  };
};
