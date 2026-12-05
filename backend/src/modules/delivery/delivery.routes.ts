import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb, transaction } from "../../shared/db.js";
import { collections } from "../../shared/models.js";
import { queuePurchaseCapiEvent } from "../ads/capi.service.js";
import { orderStock } from "../inventory/inventory.service.js";

type CourierAccount = {
  _id: string;
  shopId: string;
  provider: string;
  pickupAddress: string;
  serviceType: string;
  mode: "manual" | "api";
  status: "connected" | "disconnected";
  webhookSecretHash?: string;
  createdAt: string;
  updatedAt: string;
};
type Shipment = {
  _id: string;
  shopId: string;
  orderId: string;
  provider: string;
  trackingId?: string;
  fee: number;
  codAmount: number;
  pickupDate?: string;
  status: "booking_draft" | "booked" | "in_transit" | "out_for_delivery" | "failed" | "delivered" | "returned";
  events: Array<{ status: string; at: string; location?: string; reason?: string; eventId?: string; source: "staff" | "courier" }>;
  createdAt: string;
  updatedAt: string;
};
type ShipmentDocument = Shipment & { requestId: string };
type ShipmentStatus = Shipment["status"];
type OrderRecord = {
  _id: string;
  shopId: string;
  status: string;
  total: number;
  currency: string;
  buyer: { name: string; phone: string; address: string; city: string };
  items: Array<{ productId: string; variantId: string; quantity: number }>;
  browserUserAgent?: string;
};
const shopParams = z.object({ shopId: z.string().uuid() });
const shipmentParams = shopParams.extend({ shipmentId: z.string().uuid() });
const providerParams = shopParams.extend({ provider: z.string().trim().min(2).max(80) });
const accountSchema = z.object({
  provider: z.string().trim().min(2).max(80),
  pickupAddress: z.string().trim().min(8).max(500),
  serviceType: z.string().trim().min(2).max(80).default("standard"),
  mode: z.enum(["manual", "api"]).default("manual"),
});
const bookingSchema = z.object({
  orderId: z.string().uuid(),
  provider: z.string().trim().min(2).max(80),
  trackingId: z.string().trim().min(2).max(160).optional(),
  fee: z.number().min(0).max(1_000_000),
  pickupDate: z.string().datetime().optional(),
  requestId: z.string().uuid(),
});
const eventSchema = z.object({
  status: z.enum(["booked", "in_transit", "out_for_delivery", "failed", "delivered", "returned"]),
  location: z.string().trim().max(160).optional(),
  reason: z.string().trim().max(500).optional(),
});
const webhookEventSchema = eventSchema.extend({
  eventId: z.string().trim().min(2).max(160).optional(),
  occurredAt: z.string().datetime().optional(),
  trackingId: z.string().trim().min(2).max(160),
}).strict();
const shipmentTransitions: Record<ShipmentStatus, ShipmentStatus[]> = {
  booking_draft: ["booked", "in_transit", "failed"],
  booked: ["in_transit", "out_for_delivery", "failed", "returned"],
  in_transit: ["out_for_delivery", "failed", "returned"],
  out_for_delivery: ["delivered", "failed", "returned"],
  failed: [],
  delivered: [],
  returned: [],
};
const canTransitionShipment = (from: ShipmentStatus, to: ShipmentStatus) =>
  from === to || shipmentTransitions[from].includes(to);
const view = <T extends { _id: string }>(value: T) => {
  const { _id, ...rest } = value;
  return { id: _id, ...rest };
};
const viewAccount = ({ _id, webhookSecretHash: _secret, ...account }: CourierAccount) => ({ id: _id, ...account });
const secretHash = (value: string) => createHash("sha256").update(value).digest("hex");
const header = (value: string | string[] | undefined) => typeof value === "string" ? value : undefined;

async function syncOrderFromShipment(
  db: Awaited<ReturnType<typeof connectDb>>,
  session: Parameters<Parameters<typeof transaction>[0]>[1],
  shipment: Shipment,
  shipmentStatus: z.infer<typeof eventSchema>,
) {
  const order = await db.collection<OrderRecord>("orders").findOne({ _id: shipment.orderId, shopId: shipment.shopId }, { session });
  if (!order) return;
  const target = shipmentStatus.status === "out_for_delivery" && order.status === "packed"
    ? "shipped"
    : shipmentStatus.status === "delivered" && order.status === "shipped"
      ? "delivered"
      : shipmentStatus.status === "returned" && ["confirmed", "packed", "shipped"].includes(order.status)
        ? "returned"
        : undefined;
  if (!target) return;
  const stockKind = target === "delivered" ? "sale" : target === "returned" ? "release" : undefined;
  if (stockKind)
    for (const item of order.items)
      await orderStock(db, session, shipment.shopId, item.productId, item.variantId, item.quantity, stockKind, order._id);
  const now = new Date().toISOString();
  await db.collection<OrderRecord>("orders").updateOne(
    { _id: order._id, shopId: shipment.shopId },
    { $set: { status: target }, $inc: { version: 1 }, $push: { timeline: { status: target, at: now } }, ...(target === "delivered" ? { $unset: { browserUserAgent: "" } } : {}) },
    { session },
  );
  if (target === "delivered") {
    const shop = await db.collection<{ _id: string; subdomain: string }>("shops").findOne({ _id: shipment.shopId }, { projection: { subdomain: 1 }, session });
    if (shop)
      await queuePurchaseCapiEvent(db, session, { shopId: shipment.shopId, orderId: order._id, subdomain: shop.subdomain, phone: order.buyer.phone, currency: order.currency, value: order.total, productIds: order.items.map((item) => item.productId), userAgent: order.browserUserAgent });
  }
  await collections(db).audit.insertOne({ _id: randomUUID(), shopId: shipment.shopId, actor: "system", actorId: "courier", action: "order.synced_from_shipment", targetType: "order", targetId: order._id, metadata: { status: target, shipmentId: shipment._id }, createdAt: now }, { session });
}

export async function registerDeliveryRoutes(app: FastifyInstance) {
  app.get("/:shopId/accounts", async (request) => {
    const { shopId } = shopParams.parse(request.params);
    const db = await connectDb();
    const accounts = await db.collection<CourierAccount>("courierAccounts")
      .find({ shopId }).sort({ provider: 1 }).toArray();
    return { accounts: accounts.map(viewAccount) };
  });
  app.post("/:shopId/accounts", async (request) => {
    const { shopId } = shopParams.parse(request.params);
    const input = accountSchema.parse(request.body);
    const db = await connectDb();
    const now = new Date().toISOString();
    const provider = input.provider.toLowerCase();
    const existing = await db.collection<CourierAccount>("courierAccounts").findOne({ shopId, provider });
    const webhookSecret = existing?.webhookSecretHash ? undefined : randomBytes(32).toString("hex");
    await db.collection<CourierAccount>("courierAccounts").updateOne(
      { shopId, provider },
      {
        $set: { ...input, provider, shopId, status: "connected", updatedAt: now, ...(webhookSecret ? { webhookSecretHash: secretHash(webhookSecret) } : {}) },
        $setOnInsert: { _id: randomUUID(), createdAt: now },
      },
      { upsert: true },
    );
    const account = await db.collection<CourierAccount>("courierAccounts").findOne({ shopId, provider });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "courier.account_configured", targetType: "courier_account", targetId: account!._id, metadata: { provider, mode: input.mode }, createdAt: now });
    return { account: viewAccount(account!), ...(webhookSecret ? { webhookSecret } : {}) };
  });
  app.post("/:shopId/accounts/:provider/webhook-secret", async (request, reply) => {
    const { shopId, provider } = providerParams.parse(request.params);
    const db = await connectDb(); const webhookSecret = randomBytes(32).toString("hex"); const now = new Date().toISOString();
    const account = await db.collection<CourierAccount>("courierAccounts").findOneAndUpdate({ shopId, provider: provider.toLowerCase() }, { $set: { webhookSecretHash: secretHash(webhookSecret), updatedAt: now } }, { returnDocument: "after" });
    if (!account) return reply.code(404).send({ code: "COURIER_ACCOUNT_NOT_FOUND", message: "Courier account not found." });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "courier.webhook_secret_rotated", targetType: "courier_account", targetId: account._id, metadata: { provider: account.provider }, createdAt: now });
    return { webhookSecret };
  });
  app.get("/:shopId/shipments", async (request) => {
    const { shopId } = shopParams.parse(request.params);
    const db = await connectDb();
    const shipments = await db.collection<Shipment>("shipments")
      .find({ shopId }).sort({ updatedAt: -1 }).limit(200).toArray();
    return { shipments: shipments.map(view) };
  });
  app.post("/:shopId/shipments", async (request, reply) => {
    const { shopId } = shopParams.parse(request.params);
    const input = bookingSchema.parse(request.body);
    const shipment = await transaction(async (db, session) => {
      const existing = await db.collection<ShipmentDocument>("shipments").findOne({ shopId, requestId: input.requestId }, { session });
      if (existing) return existing;
      const order = await db.collection<OrderRecord>("orders").findOne({ _id: input.orderId, shopId }, { session });
      if (!order) throw Object.assign(new Error("Order not found."), { statusCode: 404 });
      if (!["confirmed", "packed"].includes(order.status)) throw Object.assign(new Error("Confirm or pack this order before booking delivery."), { statusCode: 409 });
      if (!order.buyer.phone || !order.buyer.address || !order.buyer.city) throw Object.assign(new Error("A complete buyer phone and address are required."), { statusCode: 400 });
      const account = await db.collection<CourierAccount>("courierAccounts").findOne({ shopId, provider: input.provider.toLowerCase(), status: "connected" }, { session });
      if (!account) throw Object.assign(new Error("Connect this courier before booking."), { statusCode: 409 });
      const now = new Date().toISOString();
      const next: ShipmentDocument = {
        _id: randomUUID(), shopId, orderId: order._id, provider: account.provider,
        ...(input.trackingId ? { trackingId: input.trackingId } : {}), fee: input.fee, codAmount: order.total, pickupDate: input.pickupDate,
        status: account.mode === "api" ? "booking_draft" : "booked",
        events: [{ status: account.mode === "api" ? "booking_draft" : "booked", at: now, source: "staff" }],
        requestId: input.requestId, createdAt: now, updatedAt: now,
      };
      await db.collection<ShipmentDocument>("shipments").insertOne(next, { session });
      await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "shipment.created", targetType: "shipment", targetId: next._id, metadata: { orderId: order._id, provider: account.provider, mode: account.mode }, createdAt: now }, { session });
      return next;
    });
    return reply.code(201).send({ shipment: view(shipment) });
  });
  app.post("/:shopId/shipments/:shipmentId/events", async (request, reply) => {
    const { shopId, shipmentId } = shipmentParams.parse(request.params);
    const input = eventSchema.parse(request.body);
    const result = await transaction(async (db, session) => {
      const now = new Date().toISOString();
      const existing = await db.collection<Shipment>("shipments").findOne(
        { _id: shipmentId, shopId },
        { session },
      );
      if (!existing) return null;
      if (!canTransitionShipment(existing.status, input.status))
        throw Object.assign(new Error("This shipment cannot move to that status."), { statusCode: 409 });
      const shipment = await db.collection<Shipment>("shipments").findOneAndUpdate(
        { _id: shipmentId, shopId, status: existing.status },
        { $set: { status: input.status, updatedAt: now }, $push: { events: { status: input.status, at: now, ...(input.location ? { location: input.location } : {}), ...(input.reason ? { reason: input.reason } : {}), source: "staff" } } },
        { returnDocument: "after", session },
      );
      if (!shipment)
        throw Object.assign(new Error("Shipment changed. Reload and try again."), { statusCode: 409 });
      await syncOrderFromShipment(db, session, shipment, input);
      await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "shipment.status_updated", targetType: "shipment", targetId: shipmentId, metadata: { status: input.status }, createdAt: now }, { session });
      return shipment;
    });
    if (!result) return reply.code(404).send({ code: "SHIPMENT_NOT_FOUND", message: "Shipment not found." });
    return { shipment: view(result) };
  });
}

export async function registerDeliveryWebhook(app: FastifyInstance) {
  app.post("/webhooks/:provider", async (request, reply) => {
    const provider = z.string().trim().min(2).max(80).parse((request.params as { provider?: string }).provider).toLowerCase();
    const rawShopId = header(request.headers["x-easy-shop-shop-id"]);
    const webhookSecret = header(request.headers["x-easy-shop-webhook-secret"]);
    const parsedShopId = z.string().uuid().safeParse(rawShopId);
    if (!parsedShopId.success || !webhookSecret)
      return reply.code(401).send({ code: "WEBHOOK_UNAUTHORIZED", message: "Courier webhook authentication failed." });
    const shopId = parsedShopId.data;
    const input = webhookEventSchema.parse(request.body);
    const db = await connectDb();
    const account = await db.collection<CourierAccount>("courierAccounts").findOne({ shopId, provider, status: "connected" });
    const candidate = secretHash(webhookSecret);
    if (!account?.webhookSecretHash || candidate.length !== account.webhookSecretHash.length || !timingSafeEqual(Buffer.from(candidate), Buffer.from(account.webhookSecretHash)))
      return reply.code(401).send({ code: "WEBHOOK_UNAUTHORIZED", message: "Courier webhook authentication failed." });
    const result = await transaction(async (database, session) => {
      const shipment = await database.collection<Shipment>("shipments").findOne({ shopId, provider, trackingId: input.trackingId }, { session });
      if (!shipment) return "missing" as const;
      if (input.eventId && shipment.events.some((event) => event.eventId === input.eventId)) return "duplicate" as const;
      if (!canTransitionShipment(shipment.status, input.status))
        throw Object.assign(new Error("Courier event has an invalid shipment transition."), { statusCode: 409 });
      const receivedAt = new Date().toISOString();
      const occurredAt = input.occurredAt ?? receivedAt;
      const updated = await database.collection<Shipment>("shipments").findOneAndUpdate(
        { _id: shipment._id, shopId, status: shipment.status },
        { $set: { status: input.status, updatedAt: receivedAt }, $push: { events: { status: input.status, at: occurredAt, ...(input.location ? { location: input.location } : {}), ...(input.reason ? { reason: input.reason } : {}), ...(input.eventId ? { eventId: input.eventId } : {}), source: "courier" } } },
        { returnDocument: "after", session },
      );
      if (!updated)
        throw Object.assign(new Error("Shipment changed. Replay the courier event."), { statusCode: 409 });
      await syncOrderFromShipment(database, session, updated, input);
      await collections(database).audit.insertOne({ _id: randomUUID(), shopId, actor: "system", actorId: `courier:${provider}`, action: "shipment.webhook_received", targetType: "shipment", targetId: updated._id, metadata: { status: input.status, eventId: input.eventId ?? null }, createdAt: receivedAt }, { session });
      return "updated" as const;
    });
    if (result === "missing") return reply.code(404).send({ code: "SHIPMENT_NOT_FOUND", message: "Shipment not found." });
    return { received: true, duplicate: result === "duplicate" };
  });
}
