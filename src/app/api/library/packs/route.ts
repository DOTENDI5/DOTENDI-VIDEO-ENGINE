import { handle, ok } from "../../../../server/http.ts";
import { createPack, deletePack, readPacks, updatePack } from "../../../../server/library.ts";
import { UserError } from "../../../../server/paths.ts";
import type { Pack } from "../../../../library/types.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: Pack["kind"][] = ["sfx", "music", "lottie", "broll", "image", "font", "mixte"];

export const GET = () => handle(async () => ok(await readPacks()));

/** Création : { name, kind, description? }. */
export const POST = (req: Request) =>
  handle(async () => {
    const b = (await req.json()) as { name?: string; kind?: Pack["kind"]; description?: string };
    if (!b.kind || !KINDS.includes(b.kind)) throw new UserError("Type de pack inconnu.");
    return ok(await createPack(b.name ?? "", b.kind, b.description ?? ""), 201);
  });

/** Modification : { id, name?, description?, add?: assetId, remove?: assetId }. */
export const PATCH = (req: Request) =>
  handle(async () => {
    const b = (await req.json()) as { id?: string; name?: string; description?: string; add?: string; remove?: string };
    if (!b.id) throw new UserError("Pack non précisé.");
    return ok(await updatePack(b.id, b));
  });

export const DELETE = (req: Request) =>
  handle(async () => {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new UserError("Pack non précisé.");
    await deletePack(id);
    return ok({ deleted: id });
  });
