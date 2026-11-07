import { handle, ok } from "../../../../server/http.ts";
import { exiger } from "../../../../missions/acces.ts";
import { evenementsCommande, synchroniser } from "../../../../commandes/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Statut de la commande (resynchronisé depuis sa mission de pilotage) et son historique. */
export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => {
    exiger(req, "lecture");
    const { id } = await params;
    return ok({ commande: await synchroniser(id), evenements: evenementsCommande(id) });
  });
