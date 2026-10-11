import { spawn } from "node:child_process";

export type RunOptions = {
  cwd?: string;
  signal?: AbortSignal;
  onStdout?: (chunk: string) => void;
  onStderr?: (chunk: string) => void;
  /** Taille maximale conservée de chaque sortie (évite de saturer la mémoire). */
  keepBytes?: number;
};

export type RunResult = { code: number | null; stdout: string; stderr: string; cancelled: boolean };

/**
 * Lance un programme avec des arguments SÉPARÉS (aucun shell) : un chemin contenant des espaces,
 * des accents ou des guillemets est transmis tel quel, sans risque d'injection de commande.
 */
export const runProcess = (command: string, args: string[], opts: RunOptions = {}): Promise<RunResult> =>
  new Promise((resolve, reject) => {
    if (opts.signal?.aborted) {
      resolve({ code: null, stdout: "", stderr: "", cancelled: true });
      return;
    }
    const keep = opts.keepBytes ?? 2_000_000;
    let stdout = "";
    let stderr = "";
    let cancelled = false;
    const child = spawn(command, args, { cwd: opts.cwd, shell: false, windowsHide: true });
    const onAbort = () => {
      cancelled = true;
      child.kill();
    };
    opts.signal?.addEventListener("abort", onAbort, { once: true });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d: string) => {
      stdout = (stdout + d).slice(-keep);
      opts.onStdout?.(d);
    });
    child.stderr.on("data", (d: string) => {
      stderr = (stderr + d).slice(-keep);
      opts.onStderr?.(d);
    });
    child.on("error", (err) => {
      opts.signal?.removeEventListener("abort", onAbort);
      reject(err);
    });
    child.on("close", (code) => {
      opts.signal?.removeEventListener("abort", onAbort);
      resolve({ code, stdout, stderr, cancelled });
    });
  });
