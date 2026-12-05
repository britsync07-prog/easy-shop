import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { connectDb, transaction } from "../../shared/db.js";
import { collections } from "../../shared/models.js";
import { shopRoles, type ShopRole } from "../../shared/roles.js";
import { sendEmail } from "../../shared/email.js";
import { config } from "../../shared/config.js";

type User = { _id: string; name: string; email: string; createdAt: string };
type Staff = { _id: string; shopId: string; userId: string; role: ShopRole; status: "active" | "inactive"; createdAt: string; updatedAt?: string };
type Invitation = { _id: string; shopId: string; email: string; role: Exclude<ShopRole, "owner">; invitedBy: string; expiresAt: Date; acceptedAt?: Date; createdAt: Date };
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const shopParams = z.object({ shopId: z.string().uuid() });
const staffParams = shopParams.extend({ staffId: z.string().uuid() });
const role = z.enum(shopRoles.filter((item) => item !== "owner") as [Exclude<ShopRole, "owner">, ...Exclude<ShopRole, "owner">[]]);
const inviteInput = z.object({ email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()), role });
const updateInput = z.object({ role: role.optional(), status: z.enum(["active", "inactive"]).optional() }).refine((value) => value.role || value.status, "Choose a staff change.");
const view = <T extends { _id: string }>(record: T) => { const { _id, ...rest } = record; return { id: _id, ...rest }; };

function adminOnly(request: { shopAccess?: { role: ShopRole } }) {
  if (!request.shopAccess || !["owner", "admin"].includes(request.shopAccess.role))
    throw Object.assign(new Error("Only owners and admins can manage the team."), { statusCode: 403 });
}

export async function registerTeamRoutes(app: FastifyInstance) {
  app.get("/:shopId", async (request) => {
    const { shopId } = shopParams.parse(request.params); adminOnly(request);
    const db = await connectDb();
    const members = await db.collection<Staff>("shopStaff").aggregate([
      { $match: { shopId } },
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $lookup: { from: "authSessions", let: { userId: "$userId" }, pipeline: [{ $match: { $expr: { $eq: ["$userId", "$$userId"] } } }, { $group: { _id: null, lastActiveAt: { $max: { $ifNull: ["$lastSeenAt", "$createdAt"] } } } }], as: "activity" } },
      { $project: { _id: 1, role: 1, status: 1, createdAt: 1, "user.name": 1, "user.email": 1, activity: 1 } },
      { $sort: { role: 1, createdAt: 1 } },
    ]).toArray() as Array<Staff & { user: Pick<User, "name" | "email"> }>;
    const invitations = await db.collection<Invitation>("staffInvitations").find({ shopId, acceptedAt: { $exists: false }, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).toArray();
    return { members: members.map((member) => ({ id: member._id, role: member.role, status: member.status, createdAt: member.createdAt, name: member.user.name, email: member.user.email, lastActiveAt: (member as typeof member & { activity?: Array<{ lastActiveAt?: Date }> }).activity?.[0]?.lastActiveAt?.toISOString() })), invitations: invitations.map((invite) => ({ id: invite._id, email: invite.email, role: invite.role, expiresAt: invite.expiresAt.toISOString() })) };
  });

  app.post("/:shopId/invitations", async (request, reply) => {
    const { shopId } = shopParams.parse(request.params); adminOnly(request);
    const input = inviteInput.parse(request.body);
    const token = randomBytes(32).toString("hex"), id = digest(token);
    const db = await connectDb();
    const user = await db.collection<User>("users").findOne({ email: input.email });
    const now = new Date();
    await transaction(async (database, session) => {
      const existing = user && await database.collection<Staff>("shopStaff").findOne({ shopId, userId: user._id }, { session });
      if (existing) {
        await database.collection<Staff>("shopStaff").updateOne({ _id: existing._id }, { $set: { role: input.role, status: "active", updatedAt: now.toISOString() } }, { session });
      } else if (user) {
        await database.collection<Staff>("shopStaff").insertOne({ _id: randomUUID(), shopId, userId: user._id, role: input.role, status: "active", createdAt: now.toISOString() }, { session });
      } else {
        const existingInvite = await database.collection<Invitation>("staffInvitations").findOne({ shopId, email: input.email, acceptedAt: { $exists: false } }, { session });
        if (existingInvite)
          await database.collection<Invitation>("staffInvitations").updateOne(
            { _id: existingInvite._id },
            { $set: { role: input.role, invitedBy: request.authUser!.id, expiresAt: new Date(Date.now() + 7 * 86_400_000), createdAt: now } },
            { session },
          );
        else
          await database.collection<Invitation>("staffInvitations").insertOne(
            { _id: id, shopId, email: input.email, role: input.role, invitedBy: request.authUser!.id, expiresAt: new Date(Date.now() + 7 * 86_400_000), createdAt: now },
            { session },
          );
      }
      await collections(database).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: user ? "team.member_upserted" : "team.invited", targetType: user ? "staff" : "invitation", targetId: user?._id ?? id, metadata: { email: input.email, role: input.role }, createdAt: now.toISOString() }, { session });
    });
    if (!user) {
      const url = `${config.appOrigin}/register?invite=${token}`;
      await sendEmail({ to: input.email, subject: "You are invited to Easy Shop", text: `You have been invited to join an Easy Shop workspace as ${input.role}. Create your account within 7 days: ${url}` });
    }
    return reply.code(201).send({ accepted: Boolean(user), inviteExpiresAt: user ? undefined : new Date(Date.now() + 7 * 86_400_000).toISOString() });
  });

  app.patch("/:shopId/:staffId", async (request) => {
    const { shopId, staffId } = staffParams.parse(request.params); adminOnly(request);
    const input = updateInput.parse(request.body);
    const db = await connectDb();
    const staff = await db.collection<Staff>("shopStaff").findOne({ _id: staffId, shopId });
    if (!staff) throw Object.assign(new Error("Staff member not found."), { statusCode: 404 });
    if (staff.role === "owner") throw Object.assign(new Error("Transfer ownership before changing the owner role."), { statusCode: 409 });
    await db.collection<Staff>("shopStaff").updateOne({ _id: staffId }, { $set: { ...input, updatedAt: new Date().toISOString() } });
    await collections(db).audit.insertOne({ _id: randomUUID(), shopId, actor: "owner", actorId: request.authUser!.id, action: "team.member_updated", targetType: "staff", targetId: staffId, metadata: input, createdAt: new Date().toISOString() });
    return { ok: true };
  });
}

export async function acceptStaffInvitation(db: Awaited<ReturnType<typeof connectDb>>, session: import("mongodb").ClientSession, input: { token: string; email: string; userId: string }) {
  const invitation = await db.collection<Invitation>("staffInvitations").findOne({ _id: digest(input.token), email: input.email, acceptedAt: { $exists: false }, expiresAt: { $gt: new Date() } }, { session });
  if (!invitation) throw Object.assign(new Error("This invitation is invalid or expired."), { statusCode: 400, code: "INVITATION_INVALID" });
  const now = new Date();
  await db.collection<Staff>("shopStaff").updateOne({ shopId: invitation.shopId, userId: input.userId }, { $set: { role: invitation.role, status: "active", updatedAt: now.toISOString() }, $setOnInsert: { _id: randomUUID(), shopId: invitation.shopId, userId: input.userId, createdAt: now.toISOString() } }, { upsert: true, session });
  await db.collection<Invitation>("staffInvitations").updateOne({ _id: invitation._id }, { $set: { acceptedAt: now } }, { session });
  await collections(db).audit.insertOne({ _id: randomUUID(), shopId: invitation.shopId, actor: "owner", actorId: input.userId, action: "team.invitation_accepted", targetType: "invitation", targetId: invitation._id, metadata: { role: invitation.role }, createdAt: now.toISOString() }, { session });
}
