import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";
import { collections } from "../../shared/models.js";
import { config } from "../../shared/config.js";
import { storefrontUrl } from "../../shared/storefront-url.js";

type Tracking = { _id: string; shopId: string; metaPixelId: string | null; enabled: boolean; updatedAt: string; updatedBy: string; lastTestAt?: string };
const params = z.object({ shopId: z.string().uuid() });
const input = z.object({ metaPixelId: z.string().trim().regex(/^\d{5,25}$/).nullable() }).strict();

export async function registerAdsRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = params.parse(request.params); const db = await connectDb();
    const [tracking, orders, shop] = await Promise.all([db.collection<Tracking>("adTracking").findOne({ shopId }), db.collection<{ status: string; total: number }>("orders").find({ shopId }, { projection: { status: 1, total: 1 } }).toArray(), db.collection<{ _id: string; subdomain: string }>("shops").findOne({ _id: shopId }, { projection: { subdomain: 1 } })]);
    const placed = orders.filter((order) => order.status !== "cancelled");
    const capi = await db.collection<{ status: string }>("metaCapiEvents").aggregate([{ $match: { shopId } }, { $group: { _id: "$status", count: { $sum: 1 } } }]).toArray();
    return { tracking: { metaPixelId: tracking?.metaPixelId ?? null, enabled: Boolean(tracking?.enabled), capiConfigured: Boolean(config.metaCapiAccessToken) }, funnel: { orders: placed.length, delivered: orders.filter((order) => order.status === "delivered").length, placedRevenue: placed.reduce((sum, order) => sum + order.total, 0), deliveredRevenue: orders.filter((order) => order.status === "delivered").reduce((sum, order) => sum + order.total, 0) }, capi: Object.fromEntries(capi.map((item) => [item._id, item.count])), catalogFeedPath: shop ? `/api/commerce/storefront/${encodeURIComponent(shop.subdomain)}/catalog.xml` : null, limitation: "Campaign attribution still requires Meta ad-account reporting permissions." };
  });
  app.patch("/:shopId", async (request) => {
    const { shopId } = params.parse(request.params); const body = input.parse(request.body); const now = new Date().toISOString(); const db = await connectDb();
    const record: Tracking = { _id: `ads:${shopId}`, shopId, metaPixelId: body.metaPixelId, enabled: Boolean(body.metaPixelId), updatedAt: now, updatedBy: request.authUser!.id };
    await db.collection<Tracking>("adTracking").updateOne({ shopId }, { $set: { shopId: record.shopId, metaPixelId: record.metaPixelId, enabled: record.enabled, updatedAt: record.updatedAt, updatedBy: record.updatedBy }, $setOnInsert: { _id: record._id } }, { upsert: true });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "ads.tracking_updated", targetType: "ad_tracking", targetId: record._id, metadata: { enabled: record.enabled }, createdAt: now });
    return { tracking: { metaPixelId: record.metaPixelId, enabled: record.enabled } };
  });
  app.post("/:shopId/test-event", async (request, reply) => {
    const { shopId } = params.parse(request.params); const db = await connectDb(); const tracking = await db.collection<Tracking>("adTracking").findOne({ shopId, enabled: true });
    if (!tracking?.metaPixelId || !config.metaCapiAccessToken) return reply.code(409).send({ code: "TRACKING_NOT_CONFIGURED", message: "Set a Pixel ID and CAPI access token before testing events." });
    const eventId = `test:${randomUUID()}`; const body = { data: [{ event_name: "PageView", event_time: Math.floor(Date.now() / 1000), event_id: eventId, action_source: "website", event_source_url: storefrontUrl("test") }], ...(config.metaCapiTestEventCode ? { test_event_code: config.metaCapiTestEventCode } : {}) };
    const response = await fetch(`https://graph.facebook.com/${config.metaGraphApiVersion}/${tracking.metaPixelId}/events?access_token=${encodeURIComponent(config.metaCapiAccessToken)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return reply.code(502).send({ code: "META_EVENT_TEST_FAILED", message: "Meta rejected the test event. Check Pixel, CAPI token, and test event code." });
    const now = new Date().toISOString(); await db.collection<Tracking>("adTracking").updateOne({ _id: tracking._id }, { $set: { lastTestAt: now } });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "ads.test_event_sent", targetType: "ad_tracking", targetId: tracking._id, metadata: { eventId }, createdAt: now });
    return { ok: true, eventId, testEventCodeConfigured: Boolean(config.metaCapiTestEventCode) };
  });
}
