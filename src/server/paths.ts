import { randomBytes } from "node:crypto";
import path from "node:path";

/** Racine de travail : tout ce que produit l'éditeur est ici (ignoré par git). */
export const ROOT = process.env.DOTENDI_ROOT ?? process.cwd();
export const WORKSPACE = process.env.DOTENDI_WORKSPACE ?? path.join(ROOT, "workspace");
export const PROJECTS_DIR = path.join(WORKSPACE, "projects");
export const EXPORTS_DIR = path.join(WORKSPACE, "exports");
export const PUBLIC_DIR = path.join(ROOT, "public");

export const VIDEO_EXTENSIONS = [".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi"];
export const AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"];
export const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"];

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/**
 * Nom de fichier sûr pour Windows : garde les lettres accentuées et les espaces, retire les
 * séparateurs, les caractères interdits (<>:"/\|?*), les caractères de contrôle et les noms
 * réservés (CON, NUL…). Ne renvoie jamais un nom vide.
 */
export const safeFileName = (name: string, fallback = "fichier") => {
  const base = path.basename(name.normalize("NFC"));
  let cleaned = base
    // Les caractères de contrôle sont interdits dans les noms de fichiers Windows : c'est voulu.
    // eslint-disable-next-line no-control-regex
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, 120);
  const stem = cleaned.replace(/\.[^.]*$/, "");
  if (!cleaned || RESERVED.test(stem)) cleaned = `${fallback}${path.extname(cleaned)}`;
  return cleaned;
};

export const newProjectId = () => {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
  return `${stamp}-${randomBytes(3).toString("hex")}`;
};

export const isValidProjectId = (id: string) => /^[0-9]{8}-[0-9]{4}-[0-9a-f]{6}$/.test(id);

export const projectDir = (id: string) => {
  if (!isValidProjectId(id)) throw new UserError("Identifiant de projet invalide.");
  return path.join(PROJECTS_DIR, id);
};

/**
 * Résout un chemin relatif à l'intérieur d'un dossier et refuse toute sortie (« ..\ », chemin absolu).
 */
export const resolveInside = (base: string, relative: string) => {
  const target = path.resolve(base, relative);
  const rel = path.relative(base, target);
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new UserError("Chemin de fichier refusé.");
  }
  return target;
};

/** Erreur destinée à l'utilisateur : son message est affiché tel quel dans l'interface. */
export class UserError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "UserError";
    this.status = status;
  }
}
