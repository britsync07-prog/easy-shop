import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb, transaction } from "../../shared/db.js";
import { collections } from "../../shared/models.js";

type OrderRecord = {
  _id: string;
  shopId: string;
  total: number;
  status: string;
  currency: string;
  buyer: { name: string; phone: string };
};
type PaymentStatus = "pending" | "marked_paid" | "verified" | "refunded" | "disputed";
type Payment = {
  _id: string;
  shopId: string;
  orderId: string;
  kind: "advance_request" | "payment" | "refund";
  method: "cod" | "bkash" | "nagad" | "easypaisa" | "jazzcash" | "bank" | "manual";
  expectedAmount: number;
  paidAmount: number;
  status: PaymentStatus;
  transactionId?: string;
  proofUrl?: string;
  note?: string;
  requestId: string;
  createdAt: string;
  updatedAt: string;
};
type Settlement = {
  _id: string;
  shopId: string;
  courier: string;
  settlementDate: string;
  entries: Array<{ trackingId: string; collectedAmount: number; feeDeducted: number; shipmentId?: string; match: "matched" | "unmatched" }>;
  requestId: string;
  createdAt: string;
};
const shopParams = z.object({ shopId: z.string().uuid() });
const paymentParams = shopParams.extend({ paymentId: z.string().uuid() });
const money = z.number().finite().min(0).max(100_000_000);
const methods = z.enum(["cod", "bkash", "nagad", "easypaisa", "jazzcash", "bank", "manual"]);
const paymentInput = z.object({
  orderId: z.string().uuid(),
  kind: z.enum(["advance_request", "payment", "refund"]),
  method: methods,
  amount: money.positive(),
  transactionId: z.string().trim().min(2).max(160).optional(),
  proofUrl: z.string().url().max(2_000).optional(),
  note: z.string().trim().max(1_000).optional(),
  requestId: z.string().uuid(),
});
const settlementInput = z.object({
  courier: z.string().trim().min(2).max(80),
  settlementDate: z.string().datetime(),
  entries: z.array(z.object({ trackingId: z.string().trim().min(2).max(160), collectedAmount: money, feeDeducted: money })).min(1).max(2_000),
  requestId: z.string().uuid(),
});
const statusInput = z.object({
  status: z.enum(["verified", "refunded", "disputed"]),
  note: z.string().trim().max(1_000).optional(),
});
const view = <T extends { _id: string }>(record: T) => {
  const { _id, ...rest } = record;
  return { id: _id, ...rest };
};
const paymentTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["verified", "disputed"],
  marked_paid: ["verified", "disputed"],
  verified: ["refunded", "disputed"],
  refunded: [],
  disputed: ["verified"],
};
const canTransition = (from: PaymentStatus, to: z.infer<typeof statusInput>) =>
  paymentTransitions[from].includes(to.status);

export async function registerPaymentRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = shopParams.parse(request.params);
    const db = await connectDb();
    const payments = await db.collection<Payment>("payments")
      .find({ shopId }).sort({ updatedAt: -1 }).limit(300).toArray();
    const settlements = await db.collection<Settlement>("codSettlements")
      .find({ shopId }).sort({ settlementDate: -1 }).limit(50).toArray();
    const summary = payments.reduce(
      (total, payment) => {
        if (payment.status === "verified" || payment.status === "marked_paid") total.collected += payment.paidAmount;
        if (payment.status === "pending") total.pending += payment.expectedAmount;
        if (payment.status === "refunded") total.refunded += payment.paidAmount;
        return total;
      },
      { collected: 0, pending: 0, refunded: 0 },
    );
    return { summary, payments: payments.map(view), settlements: settlements.map(view) };
  });

  app.post("/:shopId", async (request, reply) => {
    const { shopId } = shopParams.parse(request.params);
    const input = paymentInput.parse(request.body);
    const payment = await transaction(async (db, session) => {
      const existing = await db.collection<Payment>("payments").findOne({ shopId, requestId: input.requestId }, { session });
      if (existing) return existing;
      const order = await db.collection<OrderRecord>("orders").findOne({ _id: input.orderId, shopId }, { session });
      if (!order) throw Object.assign(new Error("Order not found."), { statusCode: 404 });
      if (input.kind === "payment" && !input.transactionId && !input.proofUrl)
        throw Object.assign(new Error("Add a transaction reference or payment proof before recording payment."), { statusCode: 400 });
      const prior = await db.collection<Payment>("payments").find({ shopId, orderId: order._id }, { session }).toArray();
      const confirmed = prior.reduce((sum, payment) => {
        if (payment.kind === "refund" && payment.status === "refunded")
          return sum - payment.paidAmount;
        if (payment.status === "verified" || payment.status === "marked_paid")
          return sum + payment.paidAmount;
        return sum;
      }, 0);
      const pendingRequests = prior
        .filter((payment) => payment.kind === "advance_request" && payment.status === "pending")
        .reduce((sum, payment) => sum + payment.expectedAmount, 0);
      const remaining = Math.max(0, order.total - confirmed);
      if (input.kind === "advance_request" && input.amount > Math.max(0, order.total - confirmed - pendingRequests))
        throw Object.assign(new Error("Advance request exceeds the remaining order balance."), { statusCode: 409 });
      if (input.kind === "payment" && input.amount > remaining)
        throw Object.assign(new Error("Payment exceeds the remaining order balance."), { statusCode: 409 });
      if (input.kind === "refund" && input.amount > confirmed)
        throw Object.assign(new Error("Refund exceeds the confirmed payment amount."), { statusCode: 409 });
      const now = new Date().toISOString();
      const record: Payment = {
        _id: randomUUID(), shopId, orderId: order._id, kind: input.kind, method: input.method,
        expectedAmount: input.amount,
        paidAmount: input.kind === "advance_request" ? 0 : input.amount,
        status: input.kind === "advance_request" ? "pending" : input.kind === "refund" ? "refunded" : "marked_paid",
        transactionId: input.transactionId, proofUrl: input.proofUrl, note: input.note,
        requestId: input.requestId, createdAt: now, updatedAt: now,
      };
      await db.collection<Payment>("payments").insertOne(record, { session });
      await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: `payment.${input.kind}_recorded`, targetType: "payment", targetId: record._id, metadata: { orderId: order._id, amount: input.amount, method: input.method }, createdAt: now }, { session });
      return record;
    });
    return reply.code(201).send({ payment: view(payment) });
  });

  app.patch("/:shopId/:paymentId", async (request, reply) => {
    const { shopId, paymentId } = paymentParams.parse(request.params);
    const input = statusInput.parse(request.body);
    const db = await connectDb();
    const now = new Date().toISOString();
    const existing = await db.collection<Payment>("payments").findOne({ _id: paymentId, shopId });
    if (!existing) return reply.code(404).send({ code: "PAYMENT_NOT_FOUND", message: "Payment record not found." });
    if (existing.status === input.status) return { payment: view(existing) };
    if (!canTransition(existing.status, input))
      return reply.code(409).send({
        code: "INVALID_PAYMENT_TRANSITION",
        message: "This payment cannot move to that status.",
      });
    const payment = await db.collection<Payment>("payments").findOneAndUpdate(
      { _id: paymentId, shopId, status: existing.status },
      { $set: { status: input.status, note: input.note, updatedAt: now } },
      { returnDocument: "after" },
    );
    if (!payment) return reply.code(409).send({ code: "PAYMENT_CONFLICT", message: "Payment changed. Reload and try again." });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: `payment.${input.status}`, targetType: "payment", targetId: paymentId, metadata: { from: existing.status, to: input.status }, createdAt: now });
    return { payment: view(payment) };
  });

  app.post("/:shopId/settlements", async (request, reply) => {
    const { shopId } = shopParams.parse(request.params);
    const input = settlementInput.parse(request.body);
    const settlement = await transaction(async (db, session) => {
      const existing = await db.collection<Settlement>("codSettlements").findOne({ shopId, requestId: input.requestId }, { session });
      if (existing) return existing;
      const trackingIds = input.entries.map((entry) => entry.trackingId);
      const shipments = await db.collection<{ _id: string; trackingId?: string }>("shipments").find({ shopId, trackingId: { $in: trackingIds } }, { session }).toArray();
      const byTracking = new Map(shipments.filter((shipment) => shipment.trackingId).map((shipment) => [shipment.trackingId!, shipment._id]));
      const record: Settlement = {
        _id: randomUUID(), shopId, courier: input.courier.toLowerCase(), settlementDate: input.settlementDate,
        entries: input.entries.map((entry) => ({ ...entry, ...(byTracking.has(entry.trackingId) ? { shipmentId: byTracking.get(entry.trackingId) } : {}), match: byTracking.has(entry.trackingId) ? "matched" : "unmatched" })),
        requestId: input.requestId, createdAt: new Date().toISOString(),
      };
      await db.collection<Settlement>("codSettlements").insertOne(record, { session });
      await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "payment.cod_settlement_imported", targetType: "cod_settlement", targetId: record._id, metadata: { courier: record.courier, entries: record.entries.length }, createdAt: record.createdAt }, { session });
      return record;
    });
    return reply.code(201).send({ settlement: view(settlement) });
  });
}
