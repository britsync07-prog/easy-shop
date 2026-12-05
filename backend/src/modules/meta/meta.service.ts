import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { connectDb, transaction } from "../../shared/db.js";
import { collections } from "../../shared/models.js";
import { config } from "../../shared/config.js";
import { matchImageToProduct, type ConversationDocument, type ImageProductMatch, type MessageDocument } from "../ai-replies/ai-replies.service.js";

export interface DataDeletionResponse { url: string; confirmation_code: string; }
export interface WebhookVerificationResult { valid: boolean; challenge?: string; }
export interface SignedRequestPayload { algorithm?: string; issued_at?: number; user_id?: string; [key: string]: unknown; }
type OAuthState = { _id: string; shopId: string; userId: string; returnTo?: "onboarding"; expiresAt: Date; createdAt: Date; };
type MetaConnection = {
  _id: string; shopId: string; pageId: string; pageName: string; instagramId?: string; instagramUsername?: string;
  token: string; tokenExpiresAt?: string; status: "connected" | "disconnected"; createdAt: string; updatedAt: string;
};
type Incoming = { senderId: string; recipientId: string; messageId: string; text: string; channel: "messenger" | "instagram"; timestamp?: number; imageUrl?: string; imageMatch?: ImageProductMatch | null; };
type IncomingComment = { commentId: string; postId: string; commenterId: string; text: string; platform: "facebook" | "instagram"; timestamp?: number };
type CommentRule = { _id: string; shopId: string; keywords: string[]; publicReply: string; dmTemplate: string; delaySeconds: number; mode: "manual" | "auto"; enabled: boolean; limitPerHour?: number };
type SocialComment = { _id: string; shopId: string; platform: "facebook" | "instagram"; commentId: string; postId: string; commenterId: string; text: string; status: "new" | "needs_review" | "auto_replied" | "queued" | "sending"; ruleId?: string; scheduledAt?: string; createdAt: string; updatedAt: string; reply?: string };
type MetaCustomer = {
  _id: string; shopId: string; name: string; phone: string; email: string; addresses: unknown[];
  language: string; tags: string[]; source: string; status: string; version: number; requestId: string;
  fingerprint: string; externalIds: { meta: string }; createdAt: string; updatedAt: string; lastActivityAt: string;
};
type DeletionRequest = { _id: string; userId: string; status: "completed"; deletedCustomers: number; deletedAt: string; };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const now = () => new Date().toISOString();
const imageReply = (match: ImageProductMatch | null) => match
  ? `I found the closest catalog match: ${match.name}. Current price: ${match.currency} ${match.price.toFixed(2)}. ${match.available > 0 ? `${match.available} available.` : "It is currently out of stock."}`
  : "I could not confidently identify that product image. Please send the product name or link so I can check its current price.";
async function matchMetaImage(shopId: string, imageUrl?: string) {
  if (!imageUrl) return null;
  const url = new URL(imageUrl);
  // Meta supplies a short-lived CDN URL. Refuse arbitrary URLs to prevent the
  // webhook from becoming an internal-network fetch primitive.
  if (url.protocol !== "https:" || !/(^|\.)fbcdn\.net$|(^|\.)fbsbx\.com$/i.test(url.hostname)) return null;
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8_000) });
  const length = Number(response.headers.get("content-length") ?? 0);
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/") || length > 5 * 1024 * 1024) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 5 * 1024 * 1024) return null;
  return matchImageToProduct(shopId, bytes);
}
const graphUrl = (path: string, params?: Record<string, string>) => {
  const url = new URL(`https://graph.facebook.com/${config.metaGraphApiVersion}/${path.replace(/^\//, "")}`);
  for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, value);
  return url;
};
function encryptionKey() {
  if (!config.metaTokenEncryptionKey) throw new Error("META_TOKEN_ENCRYPTION_KEY is required before connecting Meta.");
  return Buffer.from(config.metaTokenEncryptionKey, "hex");
}
function seal(plain: string) {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}
export function openToken(value: string) {
  const [iv, tag, encrypted] = value.split(".");
  if (!iv || !tag || !encrypted) throw new Error("Stored Meta token is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}
function conversationCol(db: Awaited<ReturnType<typeof connectDb>>) { return db.collection<ConversationDocument>("conversations"); }
function messageCol(db: Awaited<ReturnType<typeof connectDb>>) { return db.collection<MessageDocument>("messages"); }

export const metaService = {
  verifyWebhookSubscription(mode: unknown, verifyToken: unknown, challenge: unknown): WebhookVerificationResult {
    if (mode !== "subscribe" || (typeof challenge !== "string" && typeof challenge !== "number")) return { valid: false };
    return verifyToken === config.metaWebhookVerifyToken ? { valid: true, challenge: String(challenge) } : { valid: false };
  },
  verifyPayloadSignature(rawBody: Buffer | string | undefined, signatureHeader: string | undefined) {
    if (!config.metaAppSecret || !signatureHeader?.startsWith("sha256=") || !rawBody) return false;
    const actual = signatureHeader.slice(7);
    const expected = createHmac("sha256", config.metaAppSecret).update(rawBody).digest("hex");
    return actual.length === expected.length && timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
  },
  async assertConnectionAccess(shopId: string, userId: string) {
    const db = await connectDb();
    const owner = await db.collection<{ _id: string }>("shops").findOne({ _id: shopId, ownerId: userId }, { projection: { _id: 1 } });
    if (owner) return;
    const member = await db.collection<{ _id: string }>("shopStaff").findOne({ shopId, userId, status: "active", role: { $in: ["admin", "marketer"] } }, { projection: { _id: 1 } });
    if (!member) throw Object.assign(new Error("Your role does not allow Meta connections."), { statusCode: 403 });
  },
  async startOAuth(shopId: string, userId: string, returnTo?: "onboarding") {
    await this.assertConnectionAccess(shopId, userId);
    const db = await connectDb();
    const state = randomBytes(32).toString("hex");
    await db.collection<OAuthState>("metaOAuthStates").insertOne({ _id: hash(state), shopId, userId, ...(returnTo === "onboarding" ? { returnTo } : {}), expiresAt: new Date(Date.now() + 10 * 60_000), createdAt: new Date() });
    const url = new URL(`https://www.facebook.com/${config.metaGraphApiVersion}/dialog/oauth`);
    url.searchParams.set("client_id", config.metaAppId);
    url.searchParams.set("redirect_uri", config.metaRedirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("state", state);
    url.searchParams.set("scope", "pages_show_list,pages_read_engagement,pages_manage_metadata,pages_messaging,pages_manage_engagement,instagram_basic,instagram_manage_messages,instagram_manage_comments,ads_read");
    return { url: url.toString() };
  },
  async listConnections(shopId: string) {
    const rows = await (await connectDb()).collection<MetaConnection>("metaConnections").find({ shopId }).sort({ pageName: 1 }).toArray();
    return { connections: rows.map(({ _id, token: _token, ...row }) => ({ id: _id, ...row })) };
  },
  async disconnect(shopId: string, connectionId: string, userId: string) {
    await this.assertConnectionAccess(shopId, userId);
    const db = await connectDb();
    const result = await db.collection<MetaConnection>("metaConnections").findOneAndUpdate({ _id: connectionId, shopId, status: "connected" }, { $set: { status: "disconnected", token: "", updatedAt: now() } }, { returnDocument: "after" });
    if (!result) throw Object.assign(new Error("Meta connection not found."), { statusCode: 404, code: "CONNECTION_NOT_FOUND" });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: userId, action: "meta.disconnected", targetType: "meta_connection", targetId: connectionId, metadata: { pageId: result.pageId }, createdAt: now() });
    return { id: result._id, status: result.status };
  },
  async handleOAuthCallback(code: string, state?: string) {
    if (!state || !/^[a-f0-9]{64}$/.test(state)) throw Object.assign(new Error("Invalid OAuth state."), { statusCode: 400 });
    const db = await connectDb();
    const stored = await db.collection<OAuthState>("metaOAuthStates").findOneAndDelete({ _id: hash(state), expiresAt: { $gt: new Date() } });
    if (!stored) throw Object.assign(new Error("Meta connection request expired. Start again."), { statusCode: 400 });
    const tokenResponse = await fetch(graphUrl("oauth/access_token", { client_id: config.metaAppId, client_secret: config.metaAppSecret, redirect_uri: config.metaRedirectUri, code }));
    if (!tokenResponse.ok) throw Object.assign(new Error("Meta did not issue an access token."), { statusCode: 502 });
    const userToken = await tokenResponse.json() as { access_token?: string; expires_in?: number };
    if (!userToken.access_token) throw Object.assign(new Error("Meta response did not include an access token."), { statusCode: 502 });
    const pagesResponse = await fetch(graphUrl("me/accounts", { fields: "id,name,access_token,instagram_business_account{id,username}", access_token: userToken.access_token }));
    if (!pagesResponse.ok) throw Object.assign(new Error("Meta pages could not be read. Check approved permissions."), { statusCode: 502 });
    const pages = await pagesResponse.json() as { data?: Array<{ id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } }> };
    const saved: string[] = [];
    for (const page of pages.data ?? []) {
      if (!page.id || !page.access_token) continue;
      const timestamp = now();
      await db.collection<MetaConnection>("metaConnections").updateOne(
        { shopId: stored.shopId, pageId: page.id },
        { $set: { shopId: stored.shopId, pageId: page.id, pageName: page.name || page.id, ...(page.instagram_business_account ? { instagramId: page.instagram_business_account.id, instagramUsername: page.instagram_business_account.username } : {}), token: seal(page.access_token), tokenExpiresAt: userToken.expires_in ? new Date(Date.now() + userToken.expires_in * 1_000).toISOString() : undefined, status: "connected", updatedAt: timestamp }, $setOnInsert: { _id: randomUUID(), createdAt: timestamp } },
        { upsert: true },
      );
      saved.push(page.id);
    }
    const completedAt = now();
    if (saved.length) {
      await collections(db).channels.updateOne(
        { shopId: stored.shopId, provider: "meta" },
        {
          $set: { status: "connected", updatedAt: completedAt },
          $unset: { reason: "" },
          $setOnInsert: {
            _id: randomUUID(),
            shopId: stored.shopId,
            provider: "meta",
            createdAt: completedAt,
          },
        },
        { upsert: true },
      );
      await db.collection<{ _id: string; onboardingStep?: string }>("shops").updateOne(
        { _id: stored.shopId, onboardingStep: "channels" },
        { $set: { onboardingStep: "ai_mode", updatedAt: completedAt } },
      );
    }
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId: stored.shopId, actor: "owner", actorId: stored.userId, action: saved.length ? "meta.connected" : "meta.connection_no_pages", targetType: "meta_connection", targetId: saved.join(","), metadata: { pageCount: saved.length }, createdAt: completedAt });
    return { shopId: stored.shopId, pages: saved.length, returnTo: stored.returnTo };
  },
  async processWebhookEvent(payload: unknown) {
    const body = payload as { object?: string; entry?: Array<{ id?: string; messaging?: Array<{ sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number; message?: { mid?: string; text?: string; attachments?: Array<{ type?: string; payload?: { url?: string } }> }; }>; changes?: Array<{ field?: string; value?: Record<string, unknown> }> }> };
    let accepted = 0;
    for (const entry of body.entry ?? []) for (const event of entry.messaging ?? []) {
      const senderId = event.sender?.id, recipientId = event.recipient?.id, messageId = event.message?.mid, text = event.message?.text;
      const imageUrl = event.message?.attachments?.find((attachment) => attachment.type === "image")?.payload?.url;
      if (!senderId || !recipientId || !messageId || (!text && !imageUrl)) continue;
      const connection = await (await connectDb()).collection<MetaConnection>("metaConnections").findOne({ pageId: recipientId, status: "connected" });
      if (!connection) continue;
      let imageMatch: ImageProductMatch | null = null;
      if (imageUrl) {
        try { imageMatch = await matchMetaImage(connection.shopId, imageUrl); } catch { imageMatch = null; }
      }
      const incoming = await this.ingestIncoming(connection, { senderId, recipientId, messageId, text: text || "[Product image]", ...(imageUrl ? { imageUrl } : {}), ...(imageUrl ? { imageMatch } : {}), channel: connection.instagramId === recipientId ? "instagram" : "messenger", timestamp: event.timestamp });
      if (incoming?.replyText) {
        try { await this.sendMessage({ shopId: connection.shopId, channel: incoming.channel, channelThreadId: incoming.threadId, text: incoming.replyText }); } catch { /* Incoming image remains visible for staff review if Meta delivery fails. */ }
      }
      accepted++;
    }
    for (const entry of body.entry ?? []) for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      const isFacebookComment = body.object === "page" && change.field === "feed" && value.item === "comment" && value.verb === "add";
      const isInstagramComment = body.object === "instagram" && change.field === "comments";
      if (!isFacebookComment && !isInstagramComment) continue;
      const connection = await (await connectDb()).collection<MetaConnection>("metaConnections").findOne(isInstagramComment ? { instagramId: entry.id, status: "connected" } : { pageId: entry.id, status: "connected" });
      const commentId = typeof value.comment_id === "string" ? value.comment_id : typeof value.id === "string" ? value.id : "";
      const postId = typeof value.post_id === "string" ? value.post_id : typeof value.media === "object" && value.media && typeof (value.media as Record<string, unknown>).id === "string" ? String((value.media as Record<string, unknown>).id) : "";
      const commenterId = typeof value.sender_id === "string" ? value.sender_id : typeof value.from === "object" && value.from && typeof (value.from as Record<string, unknown>).id === "string" ? String((value.from as Record<string, unknown>).id) : "";
      const text = typeof value.message === "string" ? value.message : typeof value.text === "string" ? value.text : "";
      if (!connection || !commentId || !postId || !commenterId || !text) continue;
      await this.ingestComment(connection, { commentId, postId, commenterId, text, platform: isInstagramComment ? "instagram" : "facebook" });
      accepted++;
    }
    return { status: "ok", received: true, accepted };
  },
  async sendMessage(input: {
    shopId: string;
    channel: "messenger" | "instagram";
    channelThreadId: string;
    text: string;
  }) {
    const [pageId, recipientId] = input.channelThreadId.split(":", 2);
    if (!pageId || !recipientId)
      throw Object.assign(new Error("This conversation predates its Meta channel connection. Ask the customer to send a new message."), { statusCode: 409, code: "CHANNEL_UNAVAILABLE" });
    const connection = await (await connectDb()).collection<MetaConnection>("metaConnections").findOne({ shopId: input.shopId, pageId, status: "connected" });
    if (!connection)
      throw Object.assign(new Error("The connected Meta Page is unavailable."), { statusCode: 409, code: "CHANNEL_UNAVAILABLE" });
    const response = await fetch(graphUrl(`${pageId}/messages`, { access_token: openToken(connection.token) }), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient: { id: recipientId }, messaging_type: "RESPONSE", message: { text: input.text } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      const body = await response.text();
      throw Object.assign(new Error("Meta could not deliver this reply."), { statusCode: 502, code: "CHANNEL_UNAVAILABLE", detail: body.slice(0, 500) });
    }
    return await response.json() as { recipient_id?: string; message_id?: string };
  },
  async ingestIncoming(connection: MetaConnection, message: Incoming) {
    return await transaction(async (db, session) => {
      const events = db.collection<{ _id: string }>("metaWebhookEvents");
      const eventId = hash(`${connection.pageId}:${message.messageId}`);
      if (await events.findOne({ _id: eventId }, { session })) return null;
      const customerId = randomUUID(), conversationId = randomUUID(), createdAt = now();
      const customers = db.collection<MetaCustomer>("customers");
      let customer = await customers.findOne({ shopId: connection.shopId, "externalIds.meta": message.senderId }, { session });
      if (!customer) {
        customer = { _id: customerId, shopId: connection.shopId, name: "Meta customer", phone: "", email: "", addresses: [], language: "unspecified", tags: [], source: message.channel === "instagram" ? "instagram" : "facebook", status: "active", version: 1, requestId: eventId, fingerprint: eventId, externalIds: { meta: message.senderId }, createdAt, updatedAt: createdAt, lastActivityAt: createdAt };
        await customers.insertOne(customer, { session });
      }
      const threadId = `${message.recipientId}:${message.senderId}`;
      const found = await conversationCol(db).findOne({ shopId: connection.shopId, channel: message.channel, channelThreadId: threadId }, { session });
      const conversation = found ?? { _id: conversationId, shopId: connection.shopId, customerId: String(customer._id), channel: message.channel, channelThreadId: threadId, status: "open" as const, aiStatus: "idle" as const, unreadCount: 0, lastActivityAt: createdAt, createdAt, updatedAt: createdAt, requestId: eventId, fingerprint: eventId };
      if (!found) await conversationCol(db).insertOne(conversation, { session });
      const msg: MessageDocument = { _id: randomUUID(), shopId: connection.shopId, conversationId: conversation._id, customerId: conversation.customerId, sender: "customer", text: message.text, source: "incoming", createdAt, requestId: eventId, fingerprint: hash(message.text) };
      await messageCol(db).insertOne(msg, { session });
      await conversationCol(db).updateOne({ _id: conversation._id, shopId: connection.shopId }, { $set: { lastMessage: { sender: "customer", text: message.text, createdAt }, lastActivityAt: createdAt, updatedAt: createdAt, aiStatus: "idle" }, $inc: { unreadCount: 1 } }, { session });
      const replyText = message.imageUrl ? imageReply(message.imageMatch ?? null) : null;
      if (replyText) {
        await messageCol(db).insertOne({ _id: randomUUID(), shopId: connection.shopId, conversationId: conversation._id, customerId: conversation.customerId, sender: "staff", text: replyText, source: "image_match", createdAt, requestId: `image-match:${eventId}`, fingerprint: hash(`${eventId}:${replyText}`) }, { session });
        await conversationCol(db).updateOne({ _id: conversation._id, shopId: connection.shopId }, { $set: { lastMessage: { sender: "staff", text: replyText, createdAt }, lastActivityAt: createdAt, updatedAt: createdAt } }, { session });
      }
      await customers.updateOne({ _id: customer._id, shopId: connection.shopId }, { $set: { lastActivityAt: createdAt } }, { session });
      await events.insertOne({ _id: eventId }, { session });
      return replyText ? { replyText, threadId, channel: message.channel } : null;
    });
  },
  async ingestComment(connection: MetaConnection, comment: IncomingComment) {
    const createdAt = now(), eventId = hash(`comment:${connection.pageId}:${comment.commentId}`);
    const negative = /refund|return|scam|fraud|bad|angry|complaint|damaged|broken|cheat|\b(?:hate|worst)\b|ফেরত|নষ্ট|প্রতারণা/i.test(comment.text);
    const db = await connectDb();
    if (await db.collection<{ _id: string }>("metaWebhookEvents").findOne({ _id: eventId })) return;
    const rules = await db.collection<CommentRule>("commentRules").find({ shopId: connection.shopId, enabled: true }).toArray();
    const normalized = comment.text.toLowerCase();
    const rule = !negative ? rules.find((candidate) => candidate.keywords.some((keyword) => normalized.includes(keyword.toLowerCase()))) : undefined;
    const mayAutoReply = comment.platform === "facebook" && !negative && rule?.mode === "auto";
    const scheduledAt = mayAutoReply ? new Date(Date.now() + (rule?.delaySeconds ?? 0) * 1_000).toISOString() : undefined;
    const row: SocialComment = { _id: randomUUID(), shopId: connection.shopId, platform: comment.platform, commentId: comment.commentId, postId: comment.postId, commenterId: comment.commenterId, text: comment.text, status: negative ? "needs_review" : mayAutoReply ? "queued" : "new", ...(rule ? { ruleId: rule._id } : {}), ...(scheduledAt ? { scheduledAt } : {}), createdAt, updatedAt: createdAt };
    await db.collection<SocialComment>("socialComments").insertOne(row);
    await db.collection<{ _id: string }>("metaWebhookEvents").insertOne({ _id: eventId });
    if (row.status === "queued" && scheduledAt && scheduledAt <= now()) await this.dispatchCommentReply(row._id);
  },
  async dispatchDueCommentReplies() {
    const db = await connectDb();
    const rows = await db.collection<SocialComment>("socialComments").find({ status: "queued", scheduledAt: { $lte: now() } }).sort({ scheduledAt: 1 }).limit(25).toArray();
    for (const row of rows) await this.dispatchCommentReply(row._id);
  },
  async dispatchCommentReply(commentRowId: string) {
    const db = await connectDb();
    const claimed = await db.collection<SocialComment>("socialComments").findOneAndUpdate({ _id: commentRowId, status: "queued", scheduledAt: { $lte: now() } }, { $set: { status: "sending", updatedAt: now() } }, { returnDocument: "after" });
    if (!claimed?.ruleId || claimed.platform !== "facebook") return;
    const rule = await db.collection<CommentRule>("commentRules").findOne({ _id: claimed.ruleId, shopId: claimed.shopId, enabled: true });
    const connection = await db.collection<MetaConnection>("metaConnections").findOne({ shopId: claimed.shopId, status: "connected" });
    if (!rule || !connection) { await db.collection<SocialComment>("socialComments").updateOne({ _id: claimed._id }, { $set: { status: "needs_review", updatedAt: now() } }); return; }
    const limit = Math.min(100, Math.max(1, rule.limitPerHour ?? 20));
    const sent = await db.collection<SocialComment>("socialComments").countDocuments({ shopId: claimed.shopId, ruleId: rule._id, status: "auto_replied", createdAt: { $gte: new Date(Date.now() - 3_600_000).toISOString() } });
    if (sent >= limit) { await db.collection<SocialComment>("socialComments").updateOne({ _id: claimed._id }, { $set: { status: "needs_review", updatedAt: now() } }); return; }
    try {
      const response = await fetch(graphUrl(`${claimed.commentId}/comments`, { access_token: openToken(connection.token) }), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: rule.publicReply }), signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error("meta_comment_reply_failed");
      await db.collection<SocialComment>("socialComments").updateOne({ _id: claimed._id }, { $set: { status: "auto_replied", reply: rule.publicReply, updatedAt: now() } });
      await collections(db).audit.insertOne({ _id: randomUUID(), shopId: claimed.shopId, actor: "system", actorId: "meta-comment-rule", action: "marketing.comment_auto_replied", targetType: "comment", targetId: claimed._id, metadata: { ruleId: rule._id, platform: claimed.platform }, createdAt: now() });
    } catch { await db.collection<SocialComment>("socialComments").updateOne({ _id: claimed._id }, { $set: { status: "needs_review", updatedAt: now() } }); }
  },
  parseSignedRequest(signedRequest: string) {
    const [encodedSig, encodedPayload] = signedRequest.split(".");
    if (!encodedSig || !encodedPayload) return { valid: false };
    try {
      const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as SignedRequestPayload;
      const expected = createHmac("sha256", config.metaAppSecret).update(encodedPayload).digest();
      const received = Buffer.from(encodedSig, "base64url");
      return received.length === expected.length && timingSafeEqual(received, expected) ? { valid: true, data: payload } : { valid: false };
    } catch { return { valid: false }; }
  },
  async handleDeauthorization(signedRequest?: string) { if (!signedRequest || !this.parseSignedRequest(signedRequest).valid) throw Object.assign(new Error("Invalid signed request."), { statusCode: 403 }); return { status: "ok" }; },
  async handleDataDeletion(signedRequest?: string): Promise<DataDeletionResponse> {
    if (!signedRequest) throw Object.assign(new Error("Invalid signed request."), { statusCode: 403 });
    const signed = this.parseSignedRequest(signedRequest);
    if (!signed.valid || !signed.data?.user_id) throw Object.assign(new Error("Invalid signed request."), { statusCode: 403 });
    const userId = signed.data.user_id;
    const code = randomUUID(), deletedAt = now();
    await transaction(async (db, session) => {
      const customers = await db.collection<MetaCustomer>("customers").find({ "externalIds.meta": userId }, { session, projection: { _id: 1, shopId: 1 } }).toArray();
      for (const customer of customers) {
        const conversations = await conversationCol(db).find({ shopId: customer.shopId, customerId: customer._id }, { session, projection: { _id: 1 } }).toArray();
        const ids = conversations.map((conversation) => conversation._id);
        if (ids.length) await messageCol(db).deleteMany({ shopId: customer.shopId, conversationId: { $in: ids } }, { session });
        if (ids.length) await conversationCol(db).deleteMany({ shopId: customer.shopId, _id: { $in: ids } }, { session });
        await db.collection<MetaCustomer>("customers").deleteOne({ _id: customer._id, shopId: customer.shopId }, { session });
      }
      await db.collection<DeletionRequest>("metaDeletionRequests").insertOne({ _id: code, userId, status: "completed", deletedCustomers: customers.length, deletedAt }, { session });
    });
    return { url: `${config.appOrigin}/api/meta/data-deletion/status?id=${code}`, confirmation_code: code };
  },
  async getDataDeletionStatus(confirmationCode: string) {
    const request = await (await connectDb()).collection<DeletionRequest>("metaDeletionRequests").findOne({ _id: confirmationCode });
    return { status: request?.status ?? "not_found", confirmation_code: confirmationCode };
  },
  getDataDeletionInstructions() { return { service: "Easy Shop Meta Data Deletion", instructions: "Request account-data deletion through Meta App settings or Easy Shop support.", supportEmail: "support@easyshop.example" }; },
};

export function installMetaCommentDispatcher(app: { addHook: (name: "onReady" | "onClose", handler: () => void | Promise<void>) => void }) {
  let timer: ReturnType<typeof setInterval> | undefined;
  const run = async () => { try { await metaService.dispatchDueCommentReplies(); } catch { /* leave queued rows for the next run */ } };
  app.addHook("onReady", () => { void run(); timer = setInterval(() => { void run(); }, 30_000); timer.unref?.(); });
  app.addHook("onClose", () => { if (timer) clearInterval(timer); });
}
