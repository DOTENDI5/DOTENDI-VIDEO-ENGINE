// Données et exécution pour l'interface Motion Design. L'interface ne touche pas aux fichiers : elle passe par le noyau
// des missions (même chemin que n8n). Quand n8n n'est pas configuré, l'orchestration locale prend le relais.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { droitsAudio } from "../library/musique.ts";
import type { AssetEntry } from "../library/types.ts";
import { MOTION_FONTS } from "../motion/schema.ts";
import { executerCerveau } from "../missions/cerveaux.ts";
import { urlEvenementN8n } from "../missions/reveil.ts";
import { executerLocalement, lireMission } from "../missions/service.ts";
import { PUBLIC_DIR } from "../server/paths.ts";
import { chargerEffets, chargerStyles, demonstrations } from "./catalogue.ts";
import { FORMATS_MD } from "./cerveau.ts";

/** Catalogue présenté à l'interface : aucune adresse de fichier absolue, les images passent par une route dédiée. */
export const catalogueInterface = () => {
  const assets = existsSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json")) ? (JSON.parse(readFileSync(path.join(PUBLIC_DIR, "assets", "asset-catalog.json"), "utf8")) as { assets: { type: string; path: string; name: string; durationSec: number | null; license: AssetEntry["license"]; verified: boolean; autorisationProprietaire?: AssetEntry["autorisationProprietaire"] }[] }) : { assets: [] };
  const effets = chargerEffets(assets as never);
  return {
    styles: chargerStyles().map((f) => {
      const vue: Partial<typeof f> = { ...f };
      delete vue.fichiers;
      delete vue.empreintes;
      return { ...vue, preview: `/api/motion-design/fichier?type=preview&id=${f.id}` };
    }),
    demonstrations: demonstrations().map((d) => ({ id: d.id, type: d.type, legende: d.legende, url: `/api/motion-design/fichier?type=demo&id=${encodeURIComponent(d.id)}` })),
    effets: Object.entries(effets.reduce<Record<string, number>>((t, e) => ((t[e.categorie] = (t[e.categorie] ?? 0) + 1), t), {})).map(([categorie, nombre]) => ({ categorie, nombre })),
    polices: MOTION_FONTS,
    formats: Object.entries(FORMATS_MD).map(([id, [w, h]]) => ({ id, largeur: w, hauteur: h })),
    medias: assets.assets.filter((a) => ["broll", "image", "music"].includes(a.type)).map((a) => ({ type: a.type === "broll" ? "video" : a.type === "music" ? "musique" : "image", chemin: a.path, nom: a.name, dureeSec: a.durationSec, licence: droitsAudio(a).libelle })),
    orchestration: urlEvenementN8n() ? "n8n" : "locale",
  };
};

/** Fichier de démonstration ou de preview demandé par identifiant (jamais par chemin libre). */
export const fichierDemande = (type: string, id: string) => {
  if (type === "preview") return chargerStyles().find((s) => s.id === id)?.fichiers.preview ?? null;
  if (type === "demo") return demonstrations().find((d) => d.id === id)?.chemin ?? null;
  return null;
};

const enCours = new Set<string>();
/** Orchestration locale en arrière-plan (une seule à la fois par mission) ; erreurs consignées dans la mission. */
export const lancerLocalement = (missionId: string) => {
  if (enCours.has(missionId)) return false;
  enCours.add(missionId);
  void executerLocalement(missionId, (cerveau, tache, executeur) => executerCerveau(cerveau, tache, executeur))
    .catch((e) => console.error("[motion-design]", missionId, e))
    .finally(() => enCours.delete(missionId));
  return true;
};

/** Vue d'une production pour l'interface : étapes, plan retenu/écarté, contrôles, validations, vidéo. */
export const vueProduction = (id: string) => {
  const m = lireMission(id);
  const prod = m.etapes.find((e) => e.id === "motion-design")?.sortie as Record<string, unknown> | null;
  const qc = m.etapes.find((e) => e.id === "controle-motion")?.sortie as Record<string, unknown> | null;
  return {
    id: m.id, statut: m.statut, objectif: m.objectif, parametres: m.parametres, enCours: enCours.has(id),
    etapes: m.etapes.map((e) => ({ id: e.id, cerveau: e.cerveau, statut: e.statut, tentatives: e.tentatives, erreurs: e.erreurs.slice(-2) })),
    plan: prod?.plan ?? null, reperesSons: prod?.reperesSons ?? [], rendu: prod?.rendu ?? null, niveau: prod?.niveau ?? null,
    controle: qc, validations: m.validations.filter((v) => v.statut === "en_attente" || v.statut === "expiree"),
    decisions: m.validations.filter((v) => v.decision).map((v) => ({ type: v.type, ...v.decision })),
    video: m.resultatFinal && existsSync(m.resultatFinal.fichier) ? `/api/motion-design/productions/${m.id}/video` : null,
    erreurs: m.erreurs.slice(-5), archivee: Boolean(m.archiveeLe), livraison: m.livraison,
  };
};
