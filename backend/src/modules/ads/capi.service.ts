import { createHash, randomUUID } from "node:crypto";
import type { ClientSession, Db } from "mongodb";
import { config } from "../../shared/config.js";
import { storefrontUrl } from "../../shared/storefront-url.js";

type Tracking = { shopId: string; metaPixelId: string | null; enabled: boolean };
type CapiEvent = { _id: string; shopId: string; pixelId: string; eventId: string; eventTime: number; sourceUrl: string; userAgent?: string; hashedPhone: string; currency: string; value: number; contentIds: string[]; status: "queued" | "retry" | "sent" | "failed"; attempts: number; nextAttemptAt: Date; createdAt: string; updatedAt: string; lastError?: string };

const sha256 = (value: string) => createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
export async function queuePurchaseCapiEvent(db: Db, session: ClientSession, input: { shopId: string; orderId: string; subdomain: string; phone: string; currency: string; value: number; productIds: string[]; userAgent?: string }) {
  if (!config.metaCapiAccessToken) return;
  const tracking = await db.collection<Tracking>("adTracking").findOne({ shopId: input.shopId, enabled: true }, { session });
  if (!tracking?.metaPixelId) return;
  const stamp = new Date();
  await db.collection<CapiEvent>("metaCapiEvents").updateOne(
    { _id: `purchase:${input.orderId}` },
    { $setOnInsert: { _id: `purchase:${input.orderId}`, shopId: input.shopId, pixelId: tracking.metaPixelId, eventId: input.orderId, eventTime: Math.floor(stamp.getTime() / 1000), sourceUrl: storefrontUrl(input.subdomain), ...(input.userAgent ? { userAgent: input.userAgent.slice(0, 512) } : {}), hashedPhone: sha256(input.phone.replace(/\D/g, "")), currency: input.currency, value: input.value, contentIds: input.productIds, status: "queued", attempts: 0, nextAttemptAt: stamp, createdAt: stamp.toISOString(), updatedAt: stamp.toISOString() } },
    { upsert: true, session },
  );
}

export async function dispatchPendingCapiEvents(db: Db) {
  if (!config.metaCapiAccessToken) return;
  const events = db.collection<CapiEvent>("metaCapiEvents");
  const pending = await events.find({ status: { $in: ["queued", "retry"] }, nextAttemptAt: { $lte: new Date() }, attempts: { $lt: 10 } }).sort({ createdAt: 1 }).limit(25).toArray();
  for (const event of pending) {
    const now = new Date(), attempts = event.attempts + 1;
    try {
      const payload = {
        data: [{
          event_name: "Purchase", event_time: event.eventTime, event_id: event.eventId,
          action_source: "website", event_source_url: event.sourceUrl,
          user_data: { ph: [event.hashedPhone], ...(event.userAgent ? { client_user_agent: event.userAgent } : {}) },
          custom_data: { currency: event.currency, value: event.value, content_type: "product", content_ids: event.contentIds, order_id: event.eventId },
        }],
        ...(config.metaCapiTestEventCode ? { test_event_code: config.metaCapiTestEventCode } : {}),
      };
      const response = await fetch(
        `https://graph.facebook.com/${config.metaGraphApiVersion}/${event.pixelId}/events?access_token=${encodeURIComponent(config.metaCapiAccessToken)}`,
        { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000), body: JSON.stringify(payload) },
      );
      if (!response.ok) throw new Error(`http_${response.status}`);
      await events.updateOne({ _id: event._id }, { $set: { status: "sent", attempts, updatedAt: now.toISOString() }, $unset: { lastError: "", userAgent: "" } });
    } catch (cause) {
      const retry = attempts < 10;
      await events.updateOne({ _id: event._id }, { $set: { status: retry ? "retry" : "failed", attempts, nextAttemptAt: new Date(now.getTime() + Math.min(3_600_000, 15_000 * 2 ** attempts)), updatedAt: now.toISOString(), lastError: cause instanceof Error ? cause.message.slice(0, 120) : "delivery_failed" } });
    }
  }
}

export function installCapiDispatcher(app: { addHook: (name: "onReady" | "onClose", handler: () => void | Promise<void>) => void }) {
  let timer: ReturnType<typeof setInterval> | undefined;
  const run = async () => {
    try { const { connectDb } = await import("../../shared/db.js"); await dispatchPendingCapiEvents(await connectDb()); } catch { /* retry on next interval; checkout remains available */ }
  };
  app.addHook("onReady", () => { void run(); timer = setInterval(() => { void run(); }, 15_000); timer.unref?.(); });
  app.addHook("onClose", () => { if (timer) clearInterval(timer); });
}
