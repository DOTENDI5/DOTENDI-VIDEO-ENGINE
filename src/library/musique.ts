// Droits et choix automatique des musiques de la bibliothèque. Module pur (aucun accès disque) : utilisé par le serveur
// (export, contrôle qualité, cerveaux) et par l'interface. Trois états distincts, jamais confondus :
//   « verifiee »              licence vérifiée juridiquement (verified + nom + adresse saisis à la main) ;
//   « autorisee_proprietaire » usage autorisé par le propriétaire du projet, licence NON vérifiée juridiquement ;
//   « non_autorisee »         ni l'un ni l'autre : utilisable en brouillon, livraison bloquée.
import type { AssetEntry } from "./types.ts";

export type StatutDroits = "verifiee" | "autorisee_proprietaire" | "non_autorisee";
type Droits = Pick<AssetEntry, "license" | "verified" | "autorisationProprietaire">;

export const droitsAudio = (a: Droits | undefined) => {
  if (a?.verified && a.license.name && a.license.url) {
    return { statut: "verifiee" as StatutDroits, utilisable: true, libelle: `licence vérifiée : ${a.license.name}`, note: null };
  }
  if (a?.autorisationProprietaire) {
    const x = a.autorisationProprietaire;
    return { statut: "autorisee_proprietaire" as StatutDroits, utilisable: true, libelle: "autorisée par le propriétaire · licence non vérifiée juridiquement", note: `Autorisation du propriétaire (${x.par}, ${x.le}) ; licence non vérifiée juridiquement.` };
  }
  return { statut: "non_autorisee" as StatutDroits, utilisable: false, libelle: "droits à vérifier", note: null };
};

type Morceau = Pick<AssetEntry, "path" | "name" | "type" | "durationSec" | "mood" | "keywords" | "tags" | "useCases" | "emotion" | "license" | "verified" | "autorisationProprietaire" | "validation">;

const normaliser = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const hachage = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * Choix automatique d'une musique de la bibliothèque : seulement parmi les morceaux utilisables (droits vérifiés ou
 * autorisés par le propriétaire) et sans erreur d'analyse. Ordre : mots du brief présents dans l'ambiance, les mots-clés ou
 * le nom du morceau ; puis morceau assez long pour couvrir la vidéo sans boucle ; puis choix stable propre à la production
 * (`graine`), pour varier d'une production à l'autre. Renvoie null s'il n'y a aucun morceau utilisable.
 */
export const choisirMusique = (catalogue: Morceau[], o: { dureeSec: number; graine: string; mots?: string }) => {
  const mots = new Set(normaliser(o.mots ?? "").split(/[^a-z0-9]+/).filter((m) => m.length > 3));
  const candidats = catalogue
    .filter((a) => a.type === "music" && a.validation.errors.length === 0 && droitsAudio(a).utilisable)
    .map((a) => {
      const termes = normaliser([a.name, ...a.mood, ...a.keywords, ...a.useCases, ...a.emotion, ...a.tags.map((t) => t.value)].join(" ")).split(/[^a-z0-9]+/);
      const communs = [...new Set(termes.filter((t) => mots.has(t)))];
      const couvre = a.durationSec !== null && a.durationSec >= o.dureeSec;
      return { a, communs, couvre, score: communs.length * 2 + (couvre ? 1 : 0), tirage: hachage(`${o.graine}:${a.path}`) };
    })
    .sort((x, y) => y.score - x.score || x.tirage - y.tirage);
  const c = candidats[0];
  if (!c) return null;
  const raisons = [
    c.communs.length ? `mots du brief retrouvés : ${c.communs.join(", ")}` : "aucune ambiance renseignée ne correspond au brief",
    c.couvre ? `durée ${Math.round(c.a.durationSec!)} s ≥ vidéo (${o.dureeSec} s)` : `durée ${c.a.durationSec ?? "?"} s < vidéo (${o.dureeSec} s) : boucle nécessaire`,
    `choix stable pour cette production parmi ${candidats.filter((x) => x.score === c.score).length} morceau(x) ex aequo`,
    droitsAudio(c.a).libelle,
  ];
  return { morceau: c.a, raison: raisons.join(" ; "), candidats: candidats.length };
};
