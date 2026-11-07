// Configuration du relais : projet Supabase de TEST uniquement. Source unique de vérité : le fichier d'environnement
// de test du site (env/test/.env.test.local, ignoré par Git) — les mêmes valeurs que le serveur local du site.
// Refuse la production sous toutes ses formes. Ne renvoie ni n'affiche jamais une valeur de clé.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Référence publique du projet Supabase de production (supabase/config.toml du site). */
export const REF_PRODUCTION = "xrxtgoevyvpolconaihh";
export const FICHIER_ENV_SITE = path.resolve("..", "business-studio-dotendi-tm", "env", "test", ".env.test.local");

export const refDepuisUrl = (url: string): string | null => {
  try {
    const u = new URL(url);
    if (["127.0.0.1", "localhost"].includes(u.hostname)) return "local";
    return u.hostname.match(/^([a-z0-9]{20})\.supabase\.(co|in)$/i)?.[1]?.toLowerCase() ?? null;
  } catch {
    return null;
  }
};
const refDeCle = (cle: string): string | null => {
  if (cle.split(".").length !== 3) return null;
  try {
    return (JSON.parse(Buffer.from(cle.split(".")[1], "base64url").toString("utf8")) as { ref?: string }).ref ?? null;
  } catch {
    return null;
  }
};

export const lireFichierEnv = (fichier: string): Record<string, string> => {
  const env: Record<string, string> = {};
  for (const ligne of readFileSync(fichier, "utf8").split(/\r?\n/)) {
    const m = ligne.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !ligne.trimStart().startsWith("#")) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
};

export type ConfigRelais = { url: string; cleService: string; refProjet: string; source: string };

/**
 * Variables du processus (DOTENDI_SUPABASE_URL / DOTENDI_SUPABASE_CLE_SERVICE + DOTENDI_ENVIRONNEMENT=test) si
 * présentes, sinon fichier de test du site (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY + DOTENDI_ENVIRONNEMENT=test).
 */
export const configurationRelais = (
  envProcessus: Record<string, string | undefined>,
  fichier = FICHIER_ENV_SITE,
): { ok: true; config: ConfigRelais } | { ok: false; erreurs: string[] } => {
  let url: string | undefined, cle: string | undefined, etiquette: string | undefined, source: string;
  if (envProcessus.DOTENDI_SUPABASE_URL || envProcessus.DOTENDI_SUPABASE_CLE_SERVICE) {
    url = envProcessus.DOTENDI_SUPABASE_URL; cle = envProcessus.DOTENDI_SUPABASE_CLE_SERVICE;
    etiquette = envProcessus.DOTENDI_ENVIRONNEMENT; source = "variables du processus";
  } else if (existsSync(fichier)) {
    const f = lireFichierEnv(fichier);
    url = f.SUPABASE_URL; cle = f.SUPABASE_SERVICE_ROLE_KEY; etiquette = f.DOTENDI_ENVIRONNEMENT; source = "env/test du site";
  } else return { ok: false, erreurs: ["Aucune configuration : créer env/test/.env.test.local dans le dépôt du site (projet Supabase de TEST)."] };
  const erreurs: string[] = [];
  if (etiquette !== "test") erreurs.push("DOTENDI_ENVIRONNEMENT doit valoir « test ».");
  if (!url) erreurs.push("URL Supabase manquante.");
  if (!cle) erreurs.push("Clé service manquante.");
  const ref = url ? refDepuisUrl(url) : null;
  if (url && !ref) erreurs.push("URL Supabase illisible.");
  if (ref === REF_PRODUCTION) erreurs.push("L'URL désigne le projet Supabase de PRODUCTION.");
  const refCle = cle ? refDeCle(cle) : null;
  if (refCle === REF_PRODUCTION) erreurs.push("La clé service est celle de la PRODUCTION.");
  else if (refCle && ref && ref !== "local" && refCle !== ref) erreurs.push("La clé service appartient à un autre projet que l'URL.");
  if (erreurs.length) return { ok: false, erreurs };
  return { ok: true, config: { url: url!, cleService: cle!, refProjet: ref!, source } };
};
