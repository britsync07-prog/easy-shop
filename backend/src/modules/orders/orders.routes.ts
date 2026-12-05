import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { FastifyInstance } from "fastify";
import type { Db, ClientSession } from "mongodb";
import { connectDb, transaction } from "../../shared/db.js";
import { collections, amount } from "../../shared/models.js";
import { config } from "../../shared/config.js";
import { orderStock, InventoryError } from "../inventory/inventory.service.js";
import { queuePurchaseCapiEvent } from "../ads/capi.service.js";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const normalizePhone = (s: string) => s.replace(/[^0-9]/g, "");
export const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ()-]{7,30}$/)
  .transform(normalizePhone)
  .refine((s) => s.length >= 7 && s.length <= 15);
export type Order = {
  _id: string;
  shopId: string;
  requestId: string;
  receiptHash: string;
  fingerprint: string;
  buyer: { name: string; phone: string; address: string; city: string };
  items: {
    productId: string;
    variantId: string;
    name: string;
    variantTitle: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  delivery: number;
  total: number;
  currency: string;
  status:
    "new" | "confirmed" | "packed" | "shipped" | "delivered" | "returned" | "cancelled";
  version: number;
  createdAt: string;
  timeline: { status: string; at: string }[];
  browserUserAgent?: string;
  risk: { score: number; level: "low" | "review" | "high"; reasons: string[] };
};
const line = z
  .object({
    productId: z.string().uuid(),
    variantId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(99),
  })
  .strict();
const checkout = z
  .object({
    requestId: z.string().uuid(),
    receiptKey: z.string().regex(/^[a-f0-9]{64}$/),
    buyer: z
      .object({
        name: z.string().trim().min(2).max(100),
        phone,
        address: z.string().trim().min(10).max(500),
        city: z.string().trim().min(2).max(100),
      })
      .strict(),
    items: z.array(line).min(1).max(30),
    couponCode: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/).optional(),
    expectedTotal: z.number().nonnegative().max(100000000),
  })
  .strict();
export const receiptInput = z.object({
  orderId: z.string().uuid(),
  phone,
  receiptKey: z.string().regex(/^[a-f0-9]{64}$/),
});
export async function verifiedOrder(
  db: Db,
  shopId: string,
  input: z.infer<typeof receiptInput>,
  session?: ClientSession,
) {
  const order = await db
    .collection<Order>("orders")
    .findOne(
      {
        _id: input.orderId,
        shopId,
        "buyer.phone": input.phone,
        receiptHash: digest(input.receiptKey),
        status: "delivered",
      },
      { session },
    );
  return order;
}
function publicOrder(o: Order) {
  return {
    id: o._id,
    status: o.status,
    items: o.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      productId: i.productId,
    })),
    total: o.total,
    discount: o.discount,
    currency: o.currency,
    timeline: o.timeline,
    reviewEligible: o.status === "delivered",
  };
}
type Coupon = { _id: string; shopId: string; code: string; type: "percent" | "fixed"; value: number; minOrder: number; expiry?: string; usageLimit?: number; used: number; status: "active" | "inactive" };
function discountFor(coupon: Coupon, subtotal: number, now: string) {
  if (coupon.status !== "active" || (coupon.expiry && coupon.expiry <= now) || (coupon.usageLimit !== undefined && coupon.used >= coupon.usageLimit) || subtotal < coupon.minOrder) return 0;
  return Math.min(subtotal, Math.round((coupon.type === "percent" ? subtotal * coupon.value / 100 : coupon.value) * 100) / 100);
}
export async function registerGuestOrders(app: FastifyInstance) {
  app.addHook("preHandler", async (req, reply) => {
    reply.header("Cache-Control", "no-store");
    if (req.method === "POST" && req.headers.origin !== config.appOrigin)
      return reply
        .code(403)
        .send({
          code: "ORIGIN_REJECTED",
          message: "Use the storefront to place or track an order.",
        });
  });
  app.get("/:subdomain/coupons/:code", { config: { rateLimit: { max: 60, timeWindow: "15 minutes" } } }, async (req, reply) => {
    const { subdomain, code } = req.params as { subdomain: string; code: string };
    const subtotal = Number((req.query as { subtotal?: string }).subtotal);
    if (!Number.isFinite(subtotal) || subtotal < 0 || subtotal > 100000000) return reply.code(400).send({ code: "VALIDATION_ERROR", message: "Enter a valid order subtotal." });
    const db = await connectDb(), store = await collections(db).shops.findOne({ subdomain, status: "launched" });
    if (!store) return reply.code(404).send({ code: "SHOP_NOT_FOUND", message: "Published shop not found." });
    const coupon = await db.collection<Coupon>("coupons").findOne({ shopId: store._id, code: code.trim().toUpperCase() });
    const discount = coupon ? discountFor(coupon, subtotal, new Date().toISOString()) : 0;
    if (!coupon || !discount) return reply.code(404).send({ code: "COUPON_UNAVAILABLE", message: "That coupon is unavailable for this order." });
    return { coupon: { code: coupon.code, discount } };
  });
  app.post(
    "/:subdomain/checkout",
    { config: { rateLimit: { max: 20, timeWindow: "15 minutes" } } },
    async (req, reply) => {
      const parsed = checkout.safeParse(req.body);
      if (!parsed.success)
        return reply
          .code(400)
          .send({
            code: "VALIDATION_ERROR",
            message: "Check your delivery details and bag.",
            issues: parsed.error.issues,
          });
      const input = parsed.data;
      const { subdomain } = req.params as { subdomain: string };
      try {
        const order = await transaction(async (db, session) => {
          const c = collections(db),
            shop = await c.shops.findOne(
              { subdomain, status: "launched" },
              { session },
            );
          if (!shop)
            throw new InventoryError(
              "SHOP_NOT_FOUND",
              "Published shop not found.",
              404,
            );
          const existing = await db
            .collection<Order>("orders")
            .findOne(
              { shopId: shop._id, requestId: input.requestId },
              { session },
            );
          const fingerprint = digest(JSON.stringify(input));
          if (existing) {
            if (existing.fingerprint !== fingerprint)
              throw new InventoryError(
                "IDEMPOTENCY_CONFLICT",
                "This request was already used. Refresh your bag.",
              );
            return existing;
          }
          if (!shop.policyDefaults.codAllowed)
            throw new InventoryError(
              "PAYMENT_UNAVAILABLE",
              "Online checkout is not available for this shop. Ask the seller about payment.",
            );
          const items: Order["items"] = [];
          for (const l of input.items) {
            const p = await c.products.findOne(
              { _id: l.productId, shopId: shop._id, status: "active" },
              { session },
            );
            if (!p)
              throw new InventoryError(
                "PRODUCT_UNAVAILABLE",
                "A product is no longer available. Refresh your bag.",
              );
            const variants = await c.variants
              .find(
                { shopId: shop._id, productId: p._id, status: "active" },
                { session },
              )
              .toArray();
            const v = l.variantId
              ? variants.find((v) => v._id === l.variantId)
              : variants.length === 1
                ? variants[0]
                : undefined;
            if (!v)
              throw new InventoryError(
                "VARIANT_REQUIRED",
                `Choose an available option for ${p.name}.`,
              );
            if (items.some((i) => i.variantId === v._id))
              throw new InventoryError(
                "DUPLICATE_ITEM",
                "Combine duplicate items in your bag.",
                400,
              );
            const b = await db
              .collection<{ _id: string; onHand: number; reserved: number }>(
                "inventoryBalances",
              )
              .findOne({ _id: v._id, shopId: shop._id } as never, { session });
            const ledger = await c.ledger
              .find({ shopId: shop._id, variantId: v._id }, { session })
              .toArray();
            const available = b
              ? b.onHand - b.reserved
              : ledger.reduce((n, e) => n + e.deltaQuantity, 0);
            if (available < l.quantity)
              throw new InventoryError(
                "INVALID_STOCK",
                `${p.name} has insufficient stock. Refresh your bag.`,
              );
            items.push({
              productId: p._id,
              variantId: v._id,
              name: p.name,
              variantTitle: v.title,
              price: amount(v.price),
              quantity: l.quantity,
            });
          }
          const subtotal =
              items.reduce(
                (n, i) => n + Math.round(i.price * 100) * i.quantity,
                0,
              ) / 100,
            delivery = shop.policyDefaults.deliveryCharge,
            now = new Date().toISOString(),
            coupon = input.couponCode ? await db.collection<Coupon>("coupons").findOne({ shopId: shop._id, code: input.couponCode }, { session }) : null,
            discount = coupon ? discountFor(coupon, subtotal, now) : 0,
            total = Math.round((subtotal - discount + delivery) * 100) / 100;
          if (input.couponCode && !discount)
            throw new InventoryError("COUPON_UNAVAILABLE", "That coupon is unavailable for this order.", 400);
          if (Math.round(input.expectedTotal * 100) !== Math.round(total * 100))
            throw new InventoryError(
              "PRICE_CHANGED",
              "Prices or delivery charges changed. Refresh your bag before placing the order.",
            );
          // Serialize duplicate checks for this shop without touching inventory until seller confirmation.
          await c.shops.updateOne(
            { _id: shop._id },
            { $inc: { revision: 1 } },
            { session },
          );
          const duplicate = await db
            .collection<Order>("orders")
            .findOne(
              {
                shopId: shop._id,
                "buyer.phone": input.buyer.phone,
                status: "new",
                createdAt: {
                  $gte: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
                },
                items,
              },
              { session },
            );
          if (duplicate)
            throw new InventoryError(
              "DUPLICATE_ORDER",
              "A matching order is already awaiting confirmation. Track your earlier order or contact the shop.",
            );
          const history = await db.collection<Order>("orders").find({ shopId: shop._id, "buyer.phone": input.buyer.phone }, { projection: { status: 1 }, session }).toArray();
          const cancellations = history.filter((order) => order.status === "cancelled").length;
          const reasons: string[] = [];
          if (!history.length) reasons.push("First order from this phone number.");
          if (cancellations) reasons.push(`${cancellations} prior cancelled order${cancellations === 1 ? "" : "s"}.`);
          const riskScore = Math.min(100, (history.length ? 0 : 10) + cancellations * 30);
          const risk = { score: riskScore, level: (riskScore >= 60 ? "high" : riskScore >= 30 ? "review" : "low") as "low" | "review" | "high", reasons };
          if (coupon) {
            const redeemed = await db.collection<Coupon>("coupons").updateOne({ _id: coupon._id, shopId: shop._id, status: "active", ...(coupon.expiry ? { expiry: { $gt: now } } : {}), ...(coupon.usageLimit !== undefined ? { $expr: { $lt: ["$used", "$usageLimit"] } } : {}) }, { $inc: { used: 1 } }, { session });
            if (redeemed.modifiedCount !== 1)
              throw new InventoryError("COUPON_UNAVAILABLE", "That coupon is unavailable for this order.", 400);
          }
          const o: Order = {
              _id: randomUUID(),
              shopId: shop._id,
              requestId: input.requestId,
              receiptHash: digest(input.receiptKey),
              fingerprint,
              buyer: input.buyer,
              items,
              subtotal,
              discount,
              ...(coupon ? { couponCode: coupon.code } : {}),
              delivery,
              total,
              currency: shop.currency,
              status: "new",
              risk,
              version: 0,
              createdAt: now,
              timeline: [{ status: "new", at: now }],
              ...(typeof req.headers["user-agent"] === "string" ? { browserUserAgent: req.headers["user-agent"].slice(0, 512) } : {}),
            };
          await db.collection<Order>("orders").insertOne(o, { session });
          return o;
        });
        return reply.code(201).send({ order: publicOrder(order) });
      } catch (e) {
        if (e instanceof InventoryError)
          return reply
            .code(e.statusCode)
            .send({ code: e.code, message: e.message });
        throw e;
      }
    },
  );
  app.post(
    "/:subdomain/orders/track",
    { config: { rateLimit: { max: 30, timeWindow: "15 minutes" } } },
    async (req, reply) => {
      const parsed = z
        .object({ orderId: z.string().uuid(), phone })
        .strict()
        .safeParse(req.body);
      if (!parsed.success)
        return reply
          .code(400)
          .send({
            code: "VALIDATION_ERROR",
            message: "Enter the order reference and checkout phone number.",
          });
      const db = await connectDb(),
        { subdomain } = req.params as { subdomain: string };
      const shop = await collections(db).shops.findOne({
        subdomain,
        status: "launched",
      });
      const order =
        shop &&
        (await db
          .collection<Order>("orders")
          .findOne({
            _id: parsed.data.orderId,
            shopId: shop._id,
            "buyer.phone": parsed.data.phone,
          }));
      if (!order)
        return reply
          .code(404)
          .send({
            code: "ORDER_NOT_FOUND",
            message:
              "No matching order. Check your reference and phone number.",
          });
      return { order: publicOrder(order) };
    },
  );
}
export async function registerSellerOrders(app: FastifyInstance) {
  app.get("/:shopId", async (req) => {
    const { shopId } = req.params as { shopId: string };
    const db = await connectDb();
    const orders = await db
      .collection<Order>("orders")
      .find(
        { shopId },
        { projection: { receiptHash: 0, fingerprint: 0, requestId: 0, browserUserAgent: 0 } },
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    return { orders: orders.map(({ _id, ...o }) => ({ id: _id, ...o })) };
  });
  app.patch("/:shopId/:orderId", async (req, reply) => {
    const { shopId, orderId } = req.params as {
      shopId: string;
      orderId: string;
    };
    const parsed = z
      .object({
        version: z.number().int().nonnegative(),
        status: z.enum([
          "confirmed",
          "packed",
          "shipped",
          "delivered",
          "returned",
          "cancelled",
        ]),
      })
      .strict()
      .safeParse(req.body);
    if (!parsed.success)
      return reply
        .code(400)
        .send({
          code: "VALIDATION_ERROR",
          message: "Choose a valid order transition.",
        });
    try {
      return await transaction(async (db, session) => {
        const col = db.collection<Order>("orders"),
          o = await col.findOne({ _id: orderId, shopId }, { session });
        if (!o)
          throw new InventoryError("ORDER_NOT_FOUND", "Order not found.", 404);
        if (o.version !== parsed.data.version)
          throw new InventoryError(
            "VERSION_CONFLICT",
            "Order changed. Reload before updating.",
          );
        const next: Record<string, string[]> = {
          new: ["confirmed", "cancelled"],
          confirmed: ["packed", "cancelled"],
          packed: ["shipped", "cancelled"],
          shipped: ["delivered", "returned"],
          delivered: [],
          returned: [],
          cancelled: [],
        };
        const status = parsed.data.status;
        if (!next[o.status].includes(status))
          throw new InventoryError(
            "INVALID_TRANSITION",
            "This order cannot move to that status.",
          );
        const kind =
          status === "confirmed"
            ? "reserve"
            : status === "delivered"
              ? "sale"
              : (status === "cancelled" || status === "returned") && o.status !== "new"
                ? "release"
                : null;
        if (kind)
          for (const i of o.items)
            await orderStock(
              db,
              session,
              shopId,
              i.productId,
              i.variantId,
              i.quantity,
              kind,
              o._id,
            );
        const now = new Date().toISOString();
        await col.updateOne(
          { _id: o._id, shopId },
          {
            $set: { status },
            $inc: { version: 1 },
            $push: { timeline: { status, at: now } },
            ...(["delivered", "cancelled"].includes(status) ? { $unset: { browserUserAgent: "" } } : {}),
          },
          { session },
        );
        if (status === "delivered") {
          const shop = await db
            .collection<{ _id: string; subdomain: string }>("shops")
            .findOne({ _id: shopId }, { projection: { subdomain: 1 }, session });
          if (shop)
            await queuePurchaseCapiEvent(db, session, {
              shopId,
              orderId: o._id,
              subdomain: shop.subdomain,
              phone: o.buyer.phone,
              currency: o.currency,
              value: o.total,
              productIds: o.items.map((item) => item.productId),
              userAgent: o.browserUserAgent,
            });
        }
        await collections(db).audit.insertOne(
          {
            _id: randomUUID(),
            shopId,
            actor: "owner",
            actorId: req.authUser!.id,
            action: "order.status_updated",
            targetType: "order",
            targetId: o._id,
            metadata: { from: o.status, to: status },
            createdAt: now,
          },
          { session },
        );
        return { status, version: o.version + 1 };
      });
    } catch (e) {
      if (e instanceof InventoryError)
        return reply
          .code(e.statusCode)
          .send({ code: e.code, message: e.message });
      throw e;
    }
  });
}
