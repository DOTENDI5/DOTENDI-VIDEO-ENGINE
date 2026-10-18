import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BUILTIN_PRESETS, type EditPreset, stripProjectOnlySettings } from "../../../../editor/presets.ts";
import { sanitizeSettings } from "../../../../editor/validate.ts";
import { handle, ok } from "../../../../server/http.ts";
import { UserError, WORKSPACE } from "../../../../server/paths.ts";
import { writeJson } from "../../../../server/projects.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FILE = path.join(WORKSPACE, "presets.json");

const readCustom = async (): Promise<EditPreset[]> => (existsSync(FILE) ? (JSON.parse(await readFile(FILE, "utf8")) as EditPreset[]) : []);

export const GET = () => handle(async () => ok([...BUILTIN_PRESETS, ...(await readCustom())]));

/** Enregistre (ou remplace) un preset personnalisé : { name, description?, settings }. */
export const POST = (req: Request) =>
  handle(async () => {
    const body = (await req.json()) as { name?: string; description?: string; settings?: unknown };
    const name = body.name?.trim();
    if (!name) throw new UserError("Donnez un nom au preset.");
    const settings = sanitizeSettings(body.settings);
    // Un preset ne mémorise ni les médias propres au projet, ni le dossier d'export, ni le mode du cadrage, ni les coupes manuelles.
    const { brolls: _b, export: _e, manualCuts: _m, ...rest } = settings;
    void _b;
    void _e;
    void _m;
    const patch = { ...rest, zoom: stripProjectOnlySettings(settings).zoom, music: { ...rest.music, media: null }, theme: { ...rest.theme, logo: { ...rest.theme.logo, media: null } } };
    // Accents retirés AVANT de remplacer les autres caractères : « été » → « ete » (et non « e-te- »).
    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    const id = `perso-${slug || "profil"}`;
    const preset: EditPreset = { id, name, description: body.description?.slice(0, 200) ?? "Preset personnalisé", builtin: false, patch };
    const list = (await readCustom()).filter((p) => p.id !== id);
    await writeJson(FILE, [...list, preset]);
    return ok(preset, 201);
  });

export const DELETE = (req: Request) =>
  handle(async () => {
    const id = new URL(req.url).searchParams.get("id");
    const list = await readCustom();
    if (!id || !list.some((p) => p.id === id)) throw new UserError("Preset personnalisé introuvable.", 404);
    await writeJson(FILE, list.filter((p) => p.id !== id));
    return ok({ deleted: id });
  });
