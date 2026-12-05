import type { FastifyInstance } from "fastify";
import { metaService } from "./meta.service.js";
import { config } from "../../shared/config.js";
import { z } from "zod";

export async function registerMetaRoutes(app: FastifyInstance) {
  // Capture raw buffer for HMAC verification on webhooks
  app.addHook("preParsing", (request, _reply, payload, done) => {
    const chunks: Buffer[] = [];
    payload.on("data", (chunk: unknown) => {
      chunks.push(
        Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(
              typeof chunk === "string" ? chunk : String(chunk),
              "utf8",
            ),
      );
    });
    payload.on("end", () => {
      (request as any).rawBody = Buffer.concat(chunks);
    });
    done(null, payload);
  });

  // Support form-urlencoded payload for Meta signed requests
  app.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    (_req, body, done) => {
      try {
        const str = typeof body === "string" ? body : body.toString("utf8");
        const parsed = Object.fromEntries(new URLSearchParams(str));
        done(null, parsed);
      } catch (err: any) {
        done(err, undefined);
      }
    },
  );

  app.get("/:shopId/connect", async (request, reply) => {
    const { shopId } = request.params as { shopId: string };
    if (!request.authUser)
      return reply
        .code(401)
        .send({ code: "AUTH_REQUIRED", message: "Log in to connect Meta." });
    const returnTo = (request.query as { returnTo?: string }).returnTo;
    return metaService.startOAuth(
      shopId,
      request.authUser.id,
      returnTo === "onboarding" ? "onboarding" : undefined,
    );
  });
  app.get("/:shopId/connections", async (request, reply) => {
    const { shopId } = request.params as { shopId: string };
    if (!request.authUser)
      return reply.code(401).send({
        code: "AUTH_REQUIRED",
        message: "Log in to view Meta connections.",
      });
    await metaService.assertConnectionAccess(shopId, request.authUser.id);
    return metaService.listConnections(shopId);
  });
  app.delete("/:shopId/connections/:connectionId", async (request, reply) => {
    const input = z.object({ shopId: z.string().uuid(), connectionId: z.string().uuid() }).safeParse(request.params);
    if (!input.success || !request.authUser) return reply.code(400).send({ code: "VALIDATION_ERROR", message: "Invalid Meta connection." });
    return metaService.disconnect(input.data.shopId, input.data.connectionId, request.authUser.id);
  });

  // 1. Meta Webhook Verification Handshake (GET)
  app.get("/webhook", async (request, reply) => {
    const query = request.query as Record<string, string | undefined>;
    const mode = query["hub.mode"];
    const verifyToken = query["hub.verify_token"];
    const challenge = query["hub.challenge"];

    const verification = metaService.verifyWebhookSubscription(
      mode,
      verifyToken,
      challenge,
    );
    if (!verification.valid || !verification.challenge) {
      return reply.code(403).send({ error: "Verification failed" });
    }

    return reply
      .code(200)
      .type("text/plain")
      .send(verification.challenge);
  });

  // 2. Meta Webhook Event Notification (POST)
  app.post("/webhook", async (request, reply) => {
    const signature = request.headers["x-hub-signature-256"] as
      | string
      | undefined;
    const rawBody =
      (request as any).rawBody ?? JSON.stringify(request.body ?? {});

    const signatureValid = metaService.verifyPayloadSignature(
      rawBody,
      signature,
    );
    if (!signatureValid) {
      return reply.code(403).send({ error: "Invalid signature" });
    }

    await metaService.processWebhookEvent(request.body);
    return reply.code(200).send({ status: "ok" });
  });

  // 3. Meta / Facebook OAuth Redirect Callback (GET)
  app.get("/pages/callback", async (request, reply) => {
    const query = request.query as Record<string, string | undefined>;
    const { code, state, error, error_description } = query;

    if (error) {
      return reply.code(400).send({
        status: "error",
        error,
        error_description:
          error_description ?? "Meta authentication was cancelled or failed.",
      });
    }

    if (!code) {
      return reply.code(400).send({
        status: "error",
        error: "missing_code",
        error_description: "No authorization code provided in callback.",
      });
    }

    const result = await metaService.handleOAuthCallback(code, state);
    const destination = new URL(
      result.returnTo === "onboarding" ? "/onboarding" : "/settings",
      config.appOrigin,
    );
    destination.searchParams.set(
      "meta",
      result.pages ? "connected" : "no_pages",
    );
    destination.searchParams.set("pages", String(result.pages));
    if (result.returnTo === "onboarding")
      destination.searchParams.set("shop", result.shopId);
    return reply.redirect(destination.toString());
  });

  // 4. Meta Deauthorization Callback (POST)
  app.post("/deauthorize", async (request, reply) => {
    const body = (request.body as Record<string, string | undefined>) ?? {};
    const signedRequest = body.signed_request;
    const result = await metaService.handleDeauthorization(signedRequest);
    return reply.code(200).send(result);
  });

  // 5. Meta Data Deletion Request Callback (POST)
  app.post("/data-deletion", async (request, reply) => {
    const body = (request.body as Record<string, string | undefined>) ?? {};
    const signedRequest = body.signed_request;
    const result = await metaService.handleDataDeletion(signedRequest);
    return reply.code(200).send(result);
  });

  // 6. Meta Data Deletion Instructions (GET)
  app.get("/data-deletion", async (_request, reply) => {
    const result = metaService.getDataDeletionInstructions();
    return reply.code(200).send(result);
  });

  // 7. Meta Data Deletion Status Check (GET)
  app.get("/data-deletion/status", async (request, reply) => {
    const query = request.query as Record<string, string | undefined>;
    const id = query.id ?? "default";
    const result = await metaService.getDataDeletionStatus(id);
    return reply.code(200).send(result);
  });
}
