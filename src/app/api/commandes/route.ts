import { handle, ok } from "../../../server/http.ts";
import { exiger } from "../../../missions/acces.ts";
import { creerCommande, listeCommandes } from "../../../commandes/service.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Reçoit une commande « dotendi.commande/1 » : validée, identifiée, enregistrée (idempotent) et routée vers son manager. Orchestrateur. */
export const POST = (req: Request) =>
  handle(async () => {
    exiger(req, "orchestrateur");
    const r = await creerCommande(await req.json().catch(() => null));
    return ok({ deja: r.deja, commande: r.commande }, r.deja ? 200 : 201);
  });

export const GET = (req: Request) =>
  handle(async () => {
    exiger(req, "lecture");
    return ok({ commandes: listeCommandes() });
  });
