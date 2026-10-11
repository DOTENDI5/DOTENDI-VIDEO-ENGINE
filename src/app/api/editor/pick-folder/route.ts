import { handle, ok } from "../../../../server/http.ts";
import { UserError } from "../../../../server/paths.ts";
import { runProcess } from "../../../../server/proc.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Script PowerShell fixe (aucune donnée utilisateur dedans) : boîte « Rechercher un dossier » de Windows,
// au premier plan, résultat écrit en UTF-8 pour garder les accents.
const SCRIPT = `
Add-Type -AssemblyName System.Windows.Forms
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$owner = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true; ShowInTaskbar = $false }
$d = New-Object System.Windows.Forms.FolderBrowserDialog
$d.Description = "Dossier d'export des vidéos DOTENDI"
$d.ShowNewFolderButton = $true
if ($d.ShowDialog($owner) -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $d.SelectedPath }
$owner.Dispose()
`;

/** Ouvre la fenêtre Windows de choix de dossier sur ce PC et renvoie le chemin choisi (ou null). */
export const POST = () =>
  handle(async () => {
    if (process.platform !== "win32") throw new UserError("Sélection de dossier disponible uniquement sous Windows.");
    const encoded = Buffer.from(SCRIPT, "utf16le").toString("base64");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10 * 60 * 1000);
    try {
      const r = await runProcess("powershell.exe", ["-NoProfile", "-NonInteractive", "-STA", "-EncodedCommand", encoded], { signal: ctrl.signal });
      if (r.cancelled) throw new UserError("Sélection du dossier expirée.");
      if (r.code !== 0) throw new Error(`Fenêtre de sélection impossible : ${r.stderr.trim()}`);
      const chosen = r.stdout.trim().split(/\r?\n/).pop()?.trim() ?? "";
      return ok({ path: chosen || null });
    } finally {
      clearTimeout(timer);
    }
  });
