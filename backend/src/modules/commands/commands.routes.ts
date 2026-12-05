import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";
import { collections } from "../../shared/models.js";

type Command = { _id: string; shopId: string; actorId: string; text: string; context?: string; intent: string; risk: "safe" | "approval_required"; status: "answered" | "approval_required"; answer: string; sources: string[]; createdAt: string };
const params = z.object({ shopId: z.string().uuid() });
const input = z.object({ text: z.string().trim().min(2).max(1000), context: z.string().trim().max(120).optional() }).strict();
const view = (value: Command) => { const { _id, ...rest } = value; return { id: _id, ...rest }; };

export async function registerCommandRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = params.parse(request.params);
    const rows = await (await connectDb()).collection<Command>("aiCommands").find({ shopId }).sort({ createdAt: -1 }).limit(30).toArray();
    return { commands: rows.map(view) };
  });
  app.post("/:shopId", async (request, reply) => {
    const { shopId } = params.parse(request.params); const body = input.parse(request.body); const db = await connectDb(); const normalized = body.text.toLowerCase();
    const risky = /\b(cancel|refund|mark paid|payment|book courier|bulk|broadcast|delete|remove)\b/.test(normalized);
    let intent = "help", answer = "I can answer sales, pending-order, and low-stock questions from this shop. Try: ‘How many orders are pending?’"; let sources: string[] = [];
    if (risky) { intent = "risky_action"; answer = "This request could change money, orders, delivery, or customer communications. I prepared no action. Open the relevant workspace, review the change, then approve it explicitly."; }
    else if (/pending|new order|awaiting/.test(normalized)) { const count = await db.collection("orders").countDocuments({ shopId, status: "new" }); intent = "pending_orders"; answer = `${count} order${count === 1 ? " is" : "s are"} awaiting confirmation.`; sources = ["orders.status=new"]; }
    else if (/sales|revenue|today/.test(normalized)) { const start = new Date(); start.setHours(0, 0, 0, 0); const orders = await db.collection<{ total: number; status: string }>("orders").find({ shopId, createdAt: { $gte: start.toISOString() } }, { projection: { total: 1, status: 1 } }).toArray(); const placed = orders.filter((order) => order.status !== "cancelled"); const delivered = orders.filter((order) => order.status === "delivered"); intent = "sales_summary"; answer = `Today: ${placed.length} placed order${placed.length === 1 ? "" : "s"}, ${delivered.length} delivered, placed value ${placed.reduce((sum, order) => sum + order.total, 0)}, delivered value ${delivered.reduce((sum, order) => sum + order.total, 0)}.`; sources = ["orders.createdAt", "orders.status", "orders.total"]; }
    else if (/stock|inventory|low stock/.test(normalized)) { const summary = await db.collection<{ count: number }>("inventoryBalances").aggregate([{ $match: { shopId } }, { $project: { available: { $subtract: ["$onHand", "$reserved"] } } }, { $match: { available: { $lte: 5 } } }, { $count: "count" }]).toArray(); const count = summary[0]?.count ?? 0; intent = "low_stock"; answer = `${count} variant${count === 1 ? " is" : "s are"} at five or fewer available units. Review Products for exact quantities.`; sources = ["inventoryBalances.onHand", "inventoryBalances.reserved"]; }
    const now = new Date().toISOString(); const command: Command = { _id: randomUUID(), shopId, actorId: request.authUser!.id, text: body.text, ...(body.context ? { context: body.context } : {}), intent, risk: risky ? "approval_required" : "safe", status: risky ? "approval_required" : "answered", answer, sources, createdAt: now };
    await db.collection<Command>("aiCommands").insertOne(command);
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "ai.command_asked", targetType: "ai_command", targetId: command._id, metadata: { intent, risk: command.risk }, createdAt: now });
    return reply.code(201).send({ command: view(command) });
  });
}
