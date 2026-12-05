import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";

const params = z.object({ shopId: z.string().uuid() });
type Audit = { _id: string; shopId: string; actor: string; actorId: string; action: string; targetType?: string; targetId?: string; metadata?: Record<string, unknown>; createdAt: string };
export async function registerSecurityRoutes(app: FastifyInstance) {
  app.get("/:shopId/audit", async (request) => {
    const { shopId } = params.parse(request.params);
    const rows = await (await connectDb()).collection<Audit>("auditEvents").find({ shopId }).sort({ createdAt: -1, _id: -1 }).limit(200).toArray();
    return { events: rows.map(({ _id, metadata: _metadata, ...event }) => ({ id: _id, ...event })) };
  });
}
