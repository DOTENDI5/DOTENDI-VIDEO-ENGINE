import { handle, ok } from "../../../../../server/http.ts";
import { vueProduction } from "../../../../../motion-pack/execution.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_req: Request, { params }: Ctx) => handle(async () => ok(vueProduction((await params).id)));
