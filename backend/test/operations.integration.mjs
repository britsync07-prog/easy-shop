import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "../dist/shared/load-env.js";

loadEnvFile(process.env.BACKEND_ENV_FILE ?? ".env");
if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI required: database tests must not silently skip.");
  process.exit(1);
}

const testDb = `easy_shop_test_${randomUUID().replaceAll("-", "").slice(0, 20)}`;
process.env.MONGODB_DB_NAME = testDb;
process.env.LOG_LEVEL = "silent";

const { buildApp } = await import("../dist/app.js");
const { connectDb, closeDb } = await import("../dist/shared/db.js");
const { ensureIndexes } = await import("../dist/shared/models.js");

let app;
let db;
let cookie = "";
let checks = 0;

async function call(method, url, payload, expected = 200) {
  const response = await app.inject({
    method,
    url,
    payload: typeof payload === "string" ? JSON.stringify(payload) : payload,
    headers: { cookie, origin: process.env.APP_ORIGIN ?? "http://localhost:3000", ...(payload === undefined ? {} : { "content-type": "application/json" }) },
  });
  assert.equal(response.statusCode, expected, `${method} ${url}: expected ${expected}, got ${response.statusCode}: ${response.body}`);
  checks++;
  return response.json();
}

async function courierWebhook(provider, shopId, webhookSecret, payload, expected = 200) {
  const response = await app.inject({ method: "POST", url: `/api/delivery/webhooks/${encodeURIComponent(provider)}`, payload, headers: { "content-type": "application/json", "x-easy-shop-shop-id": shopId, "x-easy-shop-webhook-secret": webhookSecret } });
  assert.equal(response.statusCode, expected, `courier webhook: expected ${expected}, got ${response.statusCode}: ${response.body}`);
  checks++;
  return response.json();
}

try {
  db = await connectDb();
  await ensureIndexes(db);
  app = await buildApp();

  const registration = await app.inject({
    method: "POST",
    url: "/api/v1/auth/register",
    headers: { origin: process.env.APP_ORIGIN ?? "http://localhost:3000" },
    payload: { name: "Operations owner", email: "operations@example.test", password: `Test-only-${randomUUID()}` },
  });
  assert.equal(registration.statusCode, 201);
  cookie = registration.headers["set-cookie"].split(";")[0];

  const onboarding = await call("POST", "/api/v1/onboarding/start", {
    ownerName: "Operations owner",
    language: "en",
    shopName: "Operations Store",
    subdomain: `ops-${randomUUID().slice(0, 8)}`,
    category: "fashion",
    country: "Bangladesh",
    currency: "BDT",
  }, 201);
  const shopId = onboarding.shop.id;
  const orderId = randomUUID();
  const productId = randomUUID();
  const variantId = randomUUID();
  const now = new Date().toISOString();
  await db.collection("orders").insertOne({
    _id: orderId,
    shopId,
    requestId: randomUUID(),
    status: "packed",
    total: 1250,
    currency: "BDT",
    buyer: { name: "Buyer", phone: "+8801700000000", address: "12 Market Road", city: "Dhaka" },
    items: [{ productId, variantId, quantity: 1 }],
    version: 0,
    createdAt: now,
    timeline: [{ status: "packed", at: now }],
  });
  await db.collection("productVariants").insertOne({ _id: variantId, shopId, productId, inventoryRevision: 0 });
  await db.collection("inventoryBalances").insertOne({ _id: variantId, shopId, productId, onHand: 5, reserved: 1, sold: 0, returned: 0, version: 0 });

  const coupon = await call("POST", `/api/v1/marketing/${shopId}/coupons`, { code: "OPS10", type: "percent", value: 10 }, 201);
  await call("POST", `/api/v1/marketing/${shopId}/coupons`, { code: "OPS10", type: "percent", value: 10 }, 409);
  await call("PATCH", `/api/v1/marketing/${shopId}/coupons/${coupon.coupon.id}`, { status: "inactive" });
  const segment = await call("POST", `/api/v1/marketing/${shopId}/segments`, { name: "Past buyers", filters: { source: "storefront" } }, 201);
  const campaign = await call("POST", `/api/v1/marketing/${shopId}/campaigns`, { name: "Welcome back", segmentId: segment.segment.id, channel: "sms", text: "A seller must review this." , scheduledAt: new Date(Date.now() + 86_400_000).toISOString() }, 201);
  assert.equal(campaign.campaign.status, "draft");
  assert.match(campaign.delivery, /draft/i);
  const rule = await call("POST", `/api/v1/marketing/${shopId}/comment-rules`, { keywords: ["price"], publicReply: "Please check your inbox.", dmTemplate: "Here are the details.", mode: "manual" }, 201);
  const commentId = randomUUID();
  await db.collection("socialComments").insertOne({ _id: commentId, shopId, platform: "facebook", commentId: "meta-comment-1", postId: "post-1", commenterId: "buyer-1", text: "price?", status: "new", ruleId: rule.rule.id, createdAt: now, updatedAt: now });
  assert.equal((await call("POST", `/api/v1/marketing/${shopId}/comments/${commentId}/lead`)).existing, false);
  assert.equal((await call("POST", `/api/v1/marketing/${shopId}/comments/${commentId}/lead`)).existing, true);
  const marketing = await call("GET", `/api/v1/marketing/${shopId}`);
  assert.equal(marketing.coupons.length, 1);
  assert.equal(marketing.campaigns[0].status, "draft");

  const courier = await call("POST", `/api/v1/delivery/${shopId}/accounts`, { provider: "Manual Courier", pickupAddress: "25 Warehouse Street", serviceType: "standard", mode: "manual" });
  assert.match(courier.webhookSecret, /^[a-f0-9]{64}$/);
  const rotated = await call("POST", `/api/v1/delivery/${shopId}/accounts/manual%20courier/webhook-secret`);
  assert.match(rotated.webhookSecret, /^[a-f0-9]{64}$/);
  const shipment = await call("POST", `/api/v1/delivery/${shopId}/shipments`, { orderId, provider: "Manual Courier", trackingId: "OPS-TRACK-1", fee: 100, requestId: randomUUID() }, 201);
  assert.equal(shipment.shipment.trackingId, "OPS-TRACK-1");
  await courierWebhook("manual courier", shopId, courier.webhookSecret, { trackingId: "OPS-TRACK-1", status: "out_for_delivery" }, 401);
  await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-1", status: "out_for_delivery", eventId: "courier-ops-1", location: "Dhaka" });
  assert.equal((await db.collection("orders").findOne({ _id: orderId })).status, "shipped");
  const delivered = await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-1", status: "delivered", eventId: "courier-ops-2", location: "Dhaka" });
  assert.equal(delivered.duplicate, false);
  assert.equal((await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-1", status: "delivered", eventId: "courier-ops-2" })).duplicate, true);
  await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-1", status: "out_for_delivery", eventId: "courier-ops-invalid" }, 409);
  assert.equal((await db.collection("orders").findOne({ _id: orderId })).status, "delivered");
  assert.deepEqual(await db.collection("inventoryBalances").findOne({ _id: variantId }), { _id: variantId, shopId, productId, onHand: 4, reserved: 0, sold: 1, returned: 0, version: 1 });
  const returnOrderId = randomUUID(), returnProductId = randomUUID(), returnVariantId = randomUUID();
  await db.collection("orders").insertOne({ _id: returnOrderId, shopId, requestId: randomUUID(), status: "packed", total: 500, currency: "BDT", buyer: { name: "Return buyer", phone: "+8801800000000", address: "8 Return Road", city: "Dhaka" }, items: [{ productId: returnProductId, variantId: returnVariantId, quantity: 1 }], version: 0, createdAt: now, timeline: [{ status: "packed", at: now }] });
  await db.collection("productVariants").insertOne({ _id: returnVariantId, shopId, productId: returnProductId, inventoryRevision: 0 });
  await db.collection("inventoryBalances").insertOne({ _id: returnVariantId, shopId, productId: returnProductId, onHand: 3, reserved: 1, sold: 0, returned: 0, version: 0 });
  const returnShipment = await call("POST", `/api/v1/delivery/${shopId}/shipments`, { orderId: returnOrderId, provider: "Manual Courier", trackingId: "OPS-TRACK-RETURN", fee: 80, requestId: randomUUID() }, 201);
  await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-RETURN", status: "out_for_delivery", eventId: "courier-return-1" });
  await courierWebhook("manual courier", shopId, rotated.webhookSecret, { trackingId: "OPS-TRACK-RETURN", status: "returned", eventId: "courier-return-2", reason: "Buyer declined delivery" });
  assert.equal((await db.collection("orders").findOne({ _id: returnOrderId })).status, "returned");
  assert.deepEqual(await db.collection("inventoryBalances").findOne({ _id: returnVariantId }), { _id: returnVariantId, shopId, productId: returnProductId, onHand: 3, reserved: 0, sold: 0, returned: 0, version: 1 });
  await call("POST", `/api/v1/delivery/${shopId}/shipments/${randomUUID()}/events`, { status: "in_transit" }, 404);

  const payment = await call("POST", `/api/v1/payments/${shopId}`, { orderId, kind: "payment", method: "bkash", amount: 1250, transactionId: "TXN-OPS-1", requestId: randomUUID() }, 201);
  await call("POST", `/api/v1/payments/${shopId}`, { orderId, kind: "payment", method: "bkash", amount: 1, transactionId: "TXN-OPS-OVER", requestId: randomUUID() }, 409);
  await call("PATCH", `/api/v1/payments/${shopId}/${payment.payment.id}`, { status: "verified" });
  await call("PATCH", `/api/v1/payments/${shopId}/${payment.payment.id}`, { status: "verified" });
  await call("PATCH", `/api/v1/payments/${shopId}/${payment.payment.id}`, { status: "refunded" });
  await call("PATCH", `/api/v1/payments/${shopId}/${payment.payment.id}`, { status: "verified" }, 409);
  await call("PATCH", `/api/v1/payments/${shopId}/${randomUUID()}`, { status: "verified" }, 404);
  const settlement = await call("POST", `/api/v1/payments/${shopId}/settlements`, { courier: "Manual Courier", settlementDate: now, entries: [{ trackingId: "OPS-TRACK-1", collectedAmount: 1250, feeDeducted: 100 }], requestId: randomUUID() }, 201);
  assert.equal(settlement.settlement.entries[0].match, "matched");

  const analytics = await call("GET", `/api/v1/analytics/${shopId}`);
  assert.equal(analytics.sales.deliveredRevenue, 1250);
  assert.equal(analytics.sales.returnedOrders, 1);
  assert.equal(analytics.operations.availableUnits, 7);
  await call("GET", `/api/v1/analytics/${shopId}?from=2026-12-02T00:00:00.000Z&to=2026-12-01T00:00:00.000Z`, undefined, 400);

  const stockAnswer = await call("POST", `/api/v1/commands/${shopId}`, { text: "Which products are low in stock?" }, 201);
  assert.equal(stockAnswer.command.intent, "low_stock");
  const riskyAnswer = await call("POST", `/api/v1/commands/${shopId}`, { text: "Cancel every order" }, 201);
  assert.equal(riskyAnswer.command.status, "approval_required");
  assert.equal((await call("GET", `/api/v1/commands/${shopId}`)).commands.length, 2);

  const ads = await call("PATCH", `/api/v1/ads/${shopId}`, { metaPixelId: "1234567890" });
  assert.equal(ads.tracking.enabled, true);
  await call("POST", `/api/v1/ads/${shopId}/test-event`, {}, 409);
  assert.equal((await call("GET", `/api/v1/ads/${shopId}`)).tracking.metaPixelId, "1234567890");
  assert.equal((await call("GET", `/api/v1/billing/${shopId}`)).subscription.plan, "starter");
  await call("POST", `/api/v1/billing/${shopId}/checkout`, "growth", 409);
  assert.ok((await call("GET", `/api/v1/team/${shopId}`)).members.length >= 1);
  assert.ok((await call("GET", `/api/v1/security/${shopId}/audit`)).events.length >= 10);

  console.log(`PASS: ${checks} operational API checks with audit, role-protected shop context and reconciliation coverage.`);
} catch (error) {
  console.error(error instanceof assert.AssertionError ? error.message : error);
  process.exitCode = 1;
} finally {
  await app?.close();
  if (db) {
    assert.match(testDb, /^easy_shop_test_[a-f0-9]{20}$/);
    assert.equal(db.databaseName, testDb);
    await db.dropDatabase();
  }
  await closeDb();
}
