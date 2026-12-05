import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { MongoServerError } from "mongodb";
import { z } from "zod";
import { connectDb } from "../../shared/db.js";
import { collections } from "../../shared/models.js";

type Coupon = { _id: string; shopId: string; code: string; type: "percent" | "fixed"; value: number; minOrder: number; expiry?: string; usageLimit?: number; used: number; status: "active" | "inactive"; createdAt: string; updatedAt: string };
type Segment = { _id: string; shopId: string; name: string; filters: { tags?: string[]; source?: string; inactiveDays?: number }; createdAt: string };
type Campaign = { _id: string; shopId: string; name: string; segmentId?: string; channel: "messenger" | "whatsapp" | "sms"; text: string; status: "draft" | "scheduled" | "sent"; scheduledAt?: string; createdAt: string; updatedAt: string };
type CommentRule = { _id: string; shopId: string; keywords: string[]; linkedProductId?: string; publicReply: string; dmTemplate: string; delaySeconds: number; mode: "manual" | "auto"; limitPerHour: number; enabled: boolean; createdAt: string; updatedAt: string };
type SocialComment = { _id: string; shopId: string; platform: "facebook" | "instagram"; commentId: string; postId: string; commenterId: string; text: string; status: "new" | "needs_review" | "auto_replied" | "queued"; ruleId?: string; createdAt: string; updatedAt: string; reply?: string };
type CustomerLead = { _id: string; shopId: string; name: string; phone: string; email: string; addresses: unknown[]; language: string; tags: string[]; source: "facebook" | "instagram"; status: "active"; version: number; requestId: string; fingerprint: string; externalIds: { meta: string }; createdAt: string; updatedAt: string; lastActivityAt: string };
const shop = z.object({ shopId: z.string().uuid() });
const couponParams = shop.extend({ couponId: z.string().uuid() });
const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/);
const couponInput = z.object({ code, type: z.enum(["percent", "fixed"]), value: z.number().positive().max(100_000_000), minOrder: z.number().min(0).max(100_000_000).default(0), expiry: z.string().datetime().optional(), usageLimit: z.number().int().positive().max(1_000_000).optional() }).superRefine((value, context) => { if (value.type === "percent" && value.value > 100) context.addIssue({ code: "custom", message: "Percentage cannot exceed 100.", path: ["value"] }); });
const segmentInput = z.object({ name: z.string().trim().min(2).max(80), filters: z.object({ tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(), source: z.enum(["manual", "facebook", "instagram", "storefront", "other"]).optional(), inactiveDays: z.number().int().min(1).max(3650).optional() }).strict() }).strict();
const campaignInput = z.object({ name: z.string().trim().min(2).max(100), segmentId: z.string().uuid().optional(), channel: z.enum(["messenger", "whatsapp", "sms"]), text: z.string().trim().min(1).max(4000), scheduledAt: z.string().datetime().optional() }).strict();
const ruleInput = z.object({ keywords: z.array(z.string().trim().min(1).max(80)).min(1).max(50), linkedProductId: z.string().uuid().optional(), publicReply: z.string().trim().min(1).max(1000), dmTemplate: z.string().trim().min(1).max(4000), delaySeconds: z.number().int().min(0).max(3600).default(0), limitPerHour: z.number().int().min(1).max(100).default(20), mode: z.enum(["manual", "auto"]).default("manual"), enabled: z.boolean().default(true) }).strict();
const view = <T extends { _id: string }>(record: T) => { const { _id, ...rest } = record; return { id: _id, ...rest }; };

export async function registerMarketingRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = shop.parse(request.params); const db = await connectDb();
    const [coupons, segments, campaigns, rules, comments] = await Promise.all([
      db.collection<Coupon>("coupons").find({ shopId }).sort({ createdAt: -1 }).toArray(),
      db.collection<Segment>("customerSegments").find({ shopId }).sort({ createdAt: -1 }).toArray(),
      db.collection<Campaign>("campaigns").find({ shopId }).sort({ createdAt: -1 }).toArray(),
      db.collection<CommentRule>("commentRules").find({ shopId }).sort({ createdAt: -1 }).toArray(),
      db.collection<SocialComment>("socialComments").find({ shopId }).sort({ createdAt: -1 }).limit(100).toArray(),
    ]);
    return { coupons: coupons.map(view), segments: segments.map(view), campaigns: campaigns.map(view), commentRules: rules.map(view), comments: comments.map(view) };
  });
  app.post("/:shopId/coupons", async (request, reply) => {
    const { shopId } = shop.parse(request.params); const input = couponInput.parse(request.body); const db = await connectDb(); const now = new Date().toISOString();
    const record: Coupon = { _id: randomUUID(), shopId, ...input, used: 0, status: "active", createdAt: now, updatedAt: now };
    try { await db.collection<Coupon>("coupons").insertOne(record); }
    catch (error) {
      if (error instanceof MongoServerError && error.code === 11000)
        return reply.code(409).send({ code: "COUPON_CODE_EXISTS", message: "A coupon with this code already exists." });
      throw error;
    }
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.coupon_created", targetType: "coupon", targetId: record._id, metadata: { code: record.code }, createdAt: now });
    return reply.code(201).send({ coupon: view(record) });
  });
  app.patch("/:shopId/coupons/:couponId", async (request, reply) => {
    const { shopId, couponId } = couponParams.parse(request.params); const input = z.object({ status: z.enum(["active", "inactive"]) }).parse(request.body); const db = await connectDb();
    const result = await db.collection<Coupon>("coupons").findOneAndUpdate({ _id: couponId, shopId }, { $set: { ...input, updatedAt: new Date().toISOString() } }, { returnDocument: "after" });
    if (!result) return reply.code(404).send({ code: "COUPON_NOT_FOUND", message: "Coupon not found." });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.coupon_updated", targetType: "coupon", targetId: couponId, metadata: input, createdAt: new Date().toISOString() });
    return { coupon: view(result) };
  });
  app.post("/:shopId/segments", async (request, reply) => {
    const { shopId } = shop.parse(request.params); const input = segmentInput.parse(request.body); const record: Segment = { _id: randomUUID(), shopId, ...input, createdAt: new Date().toISOString() };
    const db = await connectDb(); await db.collection<Segment>("customerSegments").insertOne(record);
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.segment_created", targetType: "segment", targetId: record._id, metadata: { name: record.name }, createdAt: record.createdAt });
    return reply.code(201).send({ segment: view(record) });
  });
  app.post("/:shopId/campaigns", async (request, reply) => {
    const { shopId } = shop.parse(request.params); const input = campaignInput.parse(request.body); const now = new Date().toISOString(); const record: Campaign = { _id: randomUUID(), shopId, ...input, status: "draft", createdAt: now, updatedAt: now };
    const db = await connectDb(); await db.collection<Campaign>("campaigns").insertOne(record);
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.campaign_drafted", targetType: "campaign", targetId: record._id, metadata: { channel: record.channel, scheduledAt: record.scheduledAt }, createdAt: now });
    return reply.code(201).send({ campaign: view(record), delivery: "Campaign remains a draft until channel consent and transport are configured." });
  });
  app.post("/:shopId/comment-rules", async (request, reply) => {
    const { shopId } = shop.parse(request.params); const input = ruleInput.parse(request.body); const now = new Date().toISOString(); const record: CommentRule = { _id: randomUUID(), shopId, ...input, keywords: input.keywords.map((value) => value.toLowerCase()), createdAt: now, updatedAt: now };
    const db = await connectDb(); await db.collection<CommentRule>("commentRules").insertOne(record);
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.comment_rule_created", targetType: "comment_rule", targetId: record._id, metadata: { mode: record.mode, keywordCount: record.keywords.length }, createdAt: now });
    return reply.code(201).send({ rule: view(record) });
  });
  app.post("/:shopId/comments/:commentId/lead", async (request, reply) => {
    const { shopId, commentId } = z.object({ shopId: z.string().uuid(), commentId: z.string().uuid() }).parse(request.params);
    const db = await connectDb(); const comment = await db.collection<SocialComment>("socialComments").findOne({ _id: commentId, shopId });
    if (!comment) return reply.code(404).send({ code: "COMMENT_NOT_FOUND", message: "Comment not found." });
    const existing = await db.collection<CustomerLead>("customers").findOne({ shopId, "externalIds.meta": comment.commenterId });
    const timestamp = new Date().toISOString();
    const customer = existing ?? { _id: randomUUID(), shopId, name: "Social lead", phone: "", email: "", addresses: [], language: "unspecified", tags: ["comment-lead"], source: comment.platform, status: "active" as const, version: 1, requestId: `comment:${comment._id}`, fingerprint: comment.commentId, externalIds: { meta: comment.commenterId }, createdAt: timestamp, updatedAt: timestamp, lastActivityAt: timestamp };
    if (!existing) await db.collection<CustomerLead>("customers").insertOne(customer);
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "marketing.comment_converted_to_lead", targetType: "comment", targetId: comment._id, metadata: { customerId: customer._id, platform: comment.platform }, createdAt: timestamp });
    return { customer: view(customer), existing: Boolean(existing) };
  });
}
