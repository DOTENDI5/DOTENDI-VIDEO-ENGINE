// Verrou d'instance unique du relais. Défaut corrigé (07/11) : arrêté brutalement (fin de tâche, fermeture de la
// console, TerminateProcess sous Windows), le relais n'exécute aucun gestionnaire de signal ; le verrou restait et
// bloquait tout redémarrage pendant 15 min. Le verrou porte le PID de son détenteur : s'il n'existe plus, le verrou
// est repris immédiatement ; s'il existe, il est respecté (aucune double instance).
import { closeSync, existsSync, openSync, readFileSync, rmSync, statSync, writeSync } from "node:fs";

export const processusVivant = (pid: number) => {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM"; // existe, mais appartient à un autre utilisateur
  }
};

/** Le verrou est-il abandonné ? (détenteur disparu, contenu illisible, ou plus de preuve de vie depuis `delaiMs`). */
export const verrouAbandonne = (contenu: string, ageMs: number, vivant: (pid: number) => boolean, delaiMs = 15 * 60_000) => {
  const pid = Number(contenu.trim().split(/\s+/)[0]);
  if (!Number.isInteger(pid) || pid <= 0) return true;
  if (!vivant(pid)) return true;
  return ageMs > delaiMs;
};

export type Verrou = { liberer: () => void; rafraichir: (le: string) => void };

/** Prend le verrou ou renvoie null si une autre instance VIVANTE le détient. */
export const prendreVerrou = (fichier: string, vivant = processusVivant): Verrou | null => {
  if (existsSync(fichier)) {
    let contenu = "";
    try { contenu = readFileSync(fichier, "utf8"); } catch { /* illisible : traité comme abandonné */ }
    if (verrouAbandonne(contenu, Date.now() - statSync(fichier).mtimeMs, vivant)) rmSync(fichier, { force: true });
  }
  try {
    const fd = openSync(fichier, "wx");
    try { writeSync(fd, `${process.pid} ${new Date().toISOString()}`); } finally { closeSync(fd); }
  } catch {
    return null;
  }
  let libere = false;
  const liberer = () => {
    if (libere) return;
    libere = true;
    // Ne supprime que SON verrou (jamais celui d'une instance qui l'aurait repris entre-temps).
    try { if (readFileSync(fichier, "utf8").startsWith(`${process.pid} `)) rmSync(fichier, { force: true }); } catch { /* déjà absent */ }
  };
  const rafraichir = (le: string) => {
    const fd = openSync(fichier, "w");
    try { writeSync(fd, `${process.pid} ${le}`); } finally { closeSync(fd); }
  };
  return { liberer, rafraichir };
};
