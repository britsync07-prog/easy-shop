import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";
import { config } from "../../shared/config.js";

type PlanId = "starter" | "growth" | "scale";
type Subscription = { _id: string; shopId: string; plan: PlanId; status: "active" | "past_due" | "cancelled"; stripeCustomerId?: string; stripeSubscriptionId?: string; currentPeriodEnd?: string; updatedAt: string; createdAt: string };
type Invoice = { _id: string; shopId: string; stripeInvoiceId?: string; amountDue: number; currency: string; status: string; hostedInvoiceUrl?: string; createdAt: string };
const plan = z.enum(["growth", "scale"]);
const params = z.object({ shopId: z.string().uuid() });
const catalog: Record<PlanId, { name: string; orders: number; aiMessages: number; staff: number }> = {
  starter: { name: "Starter", orders: 50, aiMessages: 100, staff: 1 },
  growth: { name: "Growth", orders: 1_000, aiMessages: 5_000, staff: 5 },
  scale: { name: "Scale", orders: 10_000, aiMessages: 50_000, staff: 25 },
};
const view = <T extends { _id: string }>(value: T) => { const { _id, ...rest } = value; return { id: _id, ...rest }; };
const toDate = (seconds: unknown) => typeof seconds === "number" ? new Date(seconds * 1_000).toISOString() : undefined;

async function stripe(path: string, body: URLSearchParams) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, { method: "POST", headers: { Authorization: `Bearer ${config.stripeSecretKey}`, "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw Object.assign(new Error("Stripe could not complete this request."), { statusCode: 502 });
  return await response.json() as Record<string, unknown>;
}
function priceFor(value: Exclude<PlanId, "starter">) { return value === "growth" ? config.stripePriceGrowth : config.stripePriceScale; }
async function subscriptionFor(shopId: string) {
  const db = await connectDb();
  const current = await db.collection<Subscription>("billingSubscriptions").findOne({ shopId });
  if (current) return current;
  const timestamp = new Date().toISOString();
  const initial: Subscription = { _id: randomUUID(), shopId, plan: "starter", status: "active", createdAt: timestamp, updatedAt: timestamp };
  await db.collection<Subscription>("billingSubscriptions").insertOne(initial);
  return initial;
}
function requireOwner(request: { shopAccess?: { role: string } }) {
  if (request.shopAccess?.role !== "owner") throw Object.assign(new Error("Only the shop owner can manage billing."), { statusCode: 403 });
}

export async function registerBillingRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = params.parse(request.params); const db = await connectDb();
    const [subscription, orderCount, draftCount, staffCount, invoices] = await Promise.all([
      subscriptionFor(shopId),
      db.collection("orders").countDocuments({ shopId, createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString() } }),
      db.collection("aiReplyDrafts").countDocuments({ shopId, createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString() } }),
      db.collection("shopStaff").countDocuments({ shopId, status: "active" }),
      db.collection<Invoice>("billingInvoices").find({ shopId }).sort({ createdAt: -1 }).limit(24).toArray(),
    ]);
    const limits = catalog[subscription.plan];
    return { subscription: view(subscription), plans: Object.entries(catalog).map(([id, detail]) => ({ id, ...detail, available: id === "starter" || Boolean(priceFor(id as Exclude<PlanId, "starter">)) })), usage: { orders: { used: orderCount, limit: limits.orders }, aiMessages: { used: draftCount, limit: limits.aiMessages }, staff: { used: staffCount + 1, limit: limits.staff } }, invoices: invoices.map(view) };
  });
  app.post("/:shopId/checkout", async (request, reply) => {
    const { shopId } = params.parse(request.params); requireOwner(request); const target = plan.parse(request.body); const price = priceFor(target);
    if (!price) return reply.code(409).send({ code: "BILLING_NOT_CONFIGURED", message: "Billing is not configured for this plan yet." });
    const subscription = await subscriptionFor(shopId);
    const body = new URLSearchParams({ mode: "subscription", success_url: `${config.appOrigin}/settings?billing=success`, cancel_url: `${config.appOrigin}/settings?billing=cancelled`, "line_items[0][price]": price, "line_items[0][quantity]": "1", "metadata[shopId]": shopId, "metadata[plan]": target, "subscription_data[metadata][shopId]": shopId, "subscription_data[metadata][plan]": target, ...(subscription.stripeCustomerId ? { customer: subscription.stripeCustomerId } : {}) });
    const checkout = await stripe("checkout/sessions", body);
    if (typeof checkout.url !== "string") throw Object.assign(new Error("Stripe did not return a checkout URL."), { statusCode: 502 });
    return { url: checkout.url };
  });
  app.post("/:shopId/portal", async (request, reply) => {
    const { shopId } = params.parse(request.params); requireOwner(request); const subscription = await subscriptionFor(shopId);
    if (!subscription.stripeCustomerId) return reply.code(409).send({ code: "BILLING_PORTAL_UNAVAILABLE", message: "Start a subscription before opening the billing portal." });
    const portal = await stripe("billing_portal/sessions", new URLSearchParams({ customer: subscription.stripeCustomerId, return_url: `${config.appOrigin}/settings` }));
    if (typeof portal.url !== "string") throw Object.assign(new Error("Stripe did not return a portal URL."), { statusCode: 502 });
    return { url: portal.url };
  });
}

export async function registerBillingWebhook(app: FastifyInstance) {
  app.addHook("preParsing", (request, _reply, payload, done) => {
    if (!request.url.startsWith("/webhook")) return done(null, payload);
    const parts: Buffer[] = []; payload.on("data", (chunk: unknown) => parts.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))); payload.on("end", () => { (request as { rawBody?: Buffer }).rawBody = Buffer.concat(parts); }); done(null, payload);
  });
  app.post("/webhook", async (request, reply) => {
    const raw = (request as { rawBody?: Buffer }).rawBody;
    const signature = request.headers["stripe-signature"];
    const value = typeof signature === "string" ? signature : "";
    const timestamp = value.match(/(?:^|,)t=(\d+)/)?.[1]; const candidate = value.match(/(?:^|,)v1=([a-f0-9]+)/)?.[1];
    if (!raw || !timestamp || !candidate || Math.abs(Date.now() / 1_000 - Number(timestamp)) > 300) return reply.code(400).send({ error: "Invalid Stripe signature" });
    const expected = createHmac("sha256", config.stripeWebhookSecret).update(`${timestamp}.${raw.toString("utf8")}`).digest("hex");
    if (candidate.length !== expected.length || !timingSafeEqual(Buffer.from(candidate), Buffer.from(expected))) return reply.code(400).send({ error: "Invalid Stripe signature" });
    const event = request.body as { id?: string; type?: string; data?: { object?: Record<string, unknown> } }; const type = event.type; const object = event.data?.object ?? {}; const metadata = object.metadata as Record<string, unknown> | undefined;
    if (!event.id || !type) return reply.send({ received: true });
    const db = await connectDb(); const seen = await db.collection<{ _id: string }>("billingWebhookEvents").findOne({ _id: event.id }); if (seen) return reply.send({ received: true });
    const subscriptionId = typeof object.subscription === "string" ? object.subscription : typeof object.id === "string" && object.object === "subscription" ? object.id : undefined;
    const customerId = typeof object.customer === "string" ? object.customer : undefined;
    const shopId = typeof metadata?.shopId === "string" ? metadata.shopId : (subscriptionId ? (await db.collection<Subscription>("billingSubscriptions").findOne({ stripeSubscriptionId: subscriptionId }, { projection: { shopId: 1 } }))?.shopId : undefined) ?? (customerId ? (await db.collection<Subscription>("billingSubscriptions").findOne({ stripeCustomerId: customerId }, { projection: { shopId: 1 } }))?.shopId : undefined);
    if (!shopId) return reply.send({ received: true });
    const status = object.status === "active" || object.status === "trialing" ? "active" : object.status === "past_due" ? "past_due" : object.status === "canceled" ? "cancelled" : undefined;
    const webhookPlan = metadata?.plan === "scale" ? "scale" : metadata?.plan === "growth" ? "growth" : undefined;
    if (type.startsWith("customer.subscription.") || type === "checkout.session.completed") await db.collection<Subscription>("billingSubscriptions").updateOne({ shopId }, { $set: { ...(status ? { status } : {}), ...(webhookPlan ? { plan: webhookPlan } : {}), ...(subscriptionId ? { stripeSubscriptionId: subscriptionId } : {}), ...(customerId ? { stripeCustomerId: customerId } : {}), ...(toDate(object.current_period_end) ? { currentPeriodEnd: toDate(object.current_period_end) } : {}), updatedAt: new Date().toISOString() }, $setOnInsert: { _id: randomUUID(), shopId, plan: webhookPlan ?? "starter", createdAt: new Date().toISOString() } }, { upsert: true });
    if (type.startsWith("invoice.")) await db.collection<Invoice>("billingInvoices").updateOne({ _id: `stripe:${event.id}` }, { $setOnInsert: { _id: `stripe:${event.id}`, shopId, stripeInvoiceId: typeof object.id === "string" ? object.id : undefined, amountDue: typeof object.amount_due === "number" ? object.amount_due / 100 : 0, currency: typeof object.currency === "string" ? object.currency.toUpperCase() : "USD", status: typeof object.status === "string" ? object.status : type, hostedInvoiceUrl: typeof object.hosted_invoice_url === "string" ? object.hosted_invoice_url : undefined, createdAt: new Date().toISOString() } }, { upsert: true });
    await db.collection<{ _id: string; receivedAt: Date }>("billingWebhookEvents").insertOne({ _id: event.id, receivedAt: new Date() });
    await db.collection<{ _id: string; shopId: string; actor: string; actorId: string; action: string; targetType: string; targetId: string; metadata: Record<string, never>; createdAt: string }>("auditEvents").insertOne({ _id: randomUUID(), shopId, actor: "system", actorId: "stripe", action: `billing.${type}`, targetType: "subscription", targetId: subscriptionId ?? event.id, metadata: {}, createdAt: new Date().toISOString() });
    return { received: true };
  });
}
