import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";

type Order = { _id: string; shopId: string; status: string; total: number; createdAt: string; updatedAt?: string; timeline?: Array<{ status: string; at: string }> };
type Shipment = { _id: string; shopId: string; status: string; fee: number; createdAt: string; updatedAt: string };
const params = z.object({ shopId: z.string().uuid() });
const query = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
}).strict();
const dateFloor = (value: string) => value.slice(0, 10);
const lastEventAt = (order: Order, status: string) => {
  const timeline = order.timeline ?? [];
  for (let index = timeline.length - 1; index >= 0; index--)
    if (timeline[index].status === status) return timeline[index].at;
  return undefined;
};

export async function registerAnalyticsRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = params.parse(request.params);
    const input = query.parse(request.query);
    const to = input.to ?? new Date().toISOString();
    const from = input.from ?? new Date(Date.now() - 6 * 86_400_000).toISOString();
    if (from > to) throw Object.assign(new Error("Start date must be before end date."), { statusCode: 400 });
    const db = await connectDb();
    const inRange = (value?: string) => Boolean(value && value >= from && value <= to);
    const orderFilter = {
      shopId,
      $or: [
        { createdAt: { $gte: from, $lte: to } },
        { timeline: { $elemMatch: { status: "delivered", at: { $gte: from, $lte: to } } } },
        { timeline: { $elemMatch: { status: "returned", at: { $gte: from, $lte: to } } } },
      ],
    };
    const [orders, shipments, customers, conversations, messages, inventory] = await Promise.all([
      db.collection<Order>("orders").find(orderFilter).toArray(),
      db.collection<Shipment>("shipments").find({ shopId, createdAt: { $gte: from, $lte: to } }).toArray(),
      db.collection("customers").countDocuments({ shopId, createdAt: { $gte: from, $lte: to } }),
      db.collection("conversations").countDocuments({ shopId, createdAt: { $gte: from, $lte: to } }),
      db.collection("messages").countDocuments({ shopId, createdAt: { $gte: from, $lte: to }, source: "staff_approved_ai" }),
      db.collection("inventoryBalances").find({ shopId }).toArray(),
    ]);
    const statuses = ["new", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
    const counts = Object.fromEntries(statuses.map((status) => [status, 0])) as Record<(typeof statuses)[number], number>;
    let placedRevenue = 0, deliveredRevenue = 0;
    const daily = new Map<string, { placed: number; delivered: number; revenue: number }>();
    for (const order of orders) {
      if (inRange(order.createdAt)) {
        if (order.status in counts && order.status !== "delivered" && order.status !== "returned")
          counts[order.status as keyof typeof counts]++;
        placedRevenue += order.total;
        const day = dateFloor(order.createdAt);
        const item = daily.get(day) ?? { placed: 0, delivered: 0, revenue: 0 };
        item.placed++;
        daily.set(day, item);
      }
      const deliveredAt = lastEventAt(order, "delivered")
        ?? (order.status === "delivered" ? order.updatedAt : undefined);
      if (inRange(deliveredAt)) {
        deliveredRevenue += order.total;
        counts.delivered++;
        const day = dateFloor(deliveredAt!);
        const item = daily.get(day) ?? { placed: 0, delivered: 0, revenue: 0 };
        item.delivered++;
        item.revenue += order.total;
        daily.set(day, item);
      }
      const returnedAt = lastEventAt(order, "returned")
        ?? (order.status === "returned" ? order.updatedAt : undefined);
      if (inRange(returnedAt)) counts.returned++;
    }
    const shipmentCounts = shipments.reduce<Record<string, number>>((result, shipment) => {
      result[shipment.status] = (result[shipment.status] ?? 0) + 1; return result;
    }, {});
    const totalShipmentFees = shipments.reduce((sum, shipment) => sum + shipment.fee, 0);
    const available = inventory.reduce((sum, item) => {
      const balance = item as { onHand?: number; reserved?: number };
      return sum + Math.max(0, Number(balance.onHand ?? 0) - Number(balance.reserved ?? 0));
    }, 0);
    return {
      period: { from, to },
      sales: { placedOrders: orders.length, deliveredOrders: counts.delivered, placedRevenue, deliveredRevenue, cancelledOrders: counts.cancelled, returnedOrders: counts.returned, rtoRate: orders.length ? (counts.returned / orders.length) * 100 : 0 },
      operations: { statuses: counts, shipments: shipmentCounts, shipmentFees: totalShipmentFees, availableUnits: available },
      customers: { newCustomers: customers, conversations, aiRepliesSent: messages },
      daily: [...daily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, ...value })),
    };
  });
}
