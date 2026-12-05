import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.MONGODB_URI = "mongodb://127.0.0.1:1";
process.env.MONGODB_DB_NAME = "meta_test";
process.env.LOG_LEVEL = "silent";
process.env.META_APP_ID = "910573538675851";
process.env.META_WEBHOOK_VERIFY_TOKEN = "test_verify_token_123";
process.env.META_APP_SECRET = "test_secret_abc";

const { buildApp } = await import("../dist/app.js");
const { closeDb } = await import("../dist/shared/db.js");

const app = await buildApp();

try {
  // 1. Meta Webhook Verification (Success)
  const challenge = "test_challenge_xyz_987";
  const verifyRes = await app.inject({
    method: "GET",
    url: "/api/meta/webhook?hub.mode=subscribe&hub.challenge=" + challenge + "&hub.verify_token=test_verify_token_123",
  });
  assert.equal(verifyRes.statusCode, 200, "Webhook verification should succeed");
  assert.equal(verifyRes.body, challenge, "Should return challenge as body");

  // Also check /api/v1/meta/webhook alias
  const verifyV1Res = await app.inject({
    method: "GET",
    url: "/api/v1/meta/webhook?hub.mode=subscribe&hub.challenge=" + challenge + "&hub.verify_token=test_verify_token_123",
  });
  assert.equal(verifyV1Res.statusCode, 200, "Webhook verification on /api/v1 alias should succeed");

  // 2. Meta Webhook Verification (Failure - wrong token)
  const failVerifyRes = await app.inject({
    method: "GET",
    url: "/api/meta/webhook?hub.mode=subscribe&hub.challenge=" + challenge + "&hub.verify_token=wrong_token",
  });
  assert.equal(failVerifyRes.statusCode, 403, "Webhook verification with wrong token should fail with 403");

  // 3. Meta Webhook Event Notification (POST) with valid HMAC signature
  const webhookPayload = JSON.stringify({
    object: "page",
    entry: [
      {
        id: "123456789",
        time: Date.now(),
        changes: [{ field: "feed", value: { verb: "add" } }],
      },
    ],
  });

  const validSig = "sha256=" + crypto.createHmac("sha256", "test_secret_abc").update(webhookPayload).digest("hex");
  const postWebhookRes = await app.inject({
    method: "POST",
    url: "/api/meta/webhook",
    headers: {
      "content-type": "application/json",
      "x-hub-signature-256": validSig,
    },
    body: webhookPayload,
  });
  assert.equal(postWebhookRes.statusCode, 200, "Webhook event should succeed with 200");
  assert.equal(JSON.parse(postWebhookRes.body).status, "ok");

  // 4. Meta Webhook Event with invalid HMAC signature
  const badSig = "sha256=0000000000000000000000000000000000000000000000000000000000000000";
  const badPostRes = await app.inject({
    method: "POST",
    url: "/api/meta/webhook",
    headers: {
      "content-type": "application/json",
      "x-hub-signature-256": badSig,
    },
    body: webhookPayload,
  });
  assert.equal(badPostRes.statusCode, 403, "Webhook with invalid signature should return 403");

  // 5. OAuth callbacks reject unknown state rather than accepting attacker-controlled codes.
  const oauthRes = await app.inject({
    method: "GET",
    url: "/api/meta/pages/callback?code=test_auth_code_999&state=shop_uuid_123",
  });
  assert.equal(oauthRes.statusCode, 400, "OAuth callback without a stored state should fail");

  // 6. Meta OAuth Callback with error
  const oauthErrRes = await app.inject({
    method: "GET",
    url: "/api/meta/pages/callback?error=access_denied&error_description=User+cancelled",
  });
  assert.equal(oauthErrRes.statusCode, 400, "OAuth callback with error should return 400");

  const signedPayload = Buffer.from(JSON.stringify({ user_id: "123" })).toString("base64url");
  const signedRequest = `${crypto.createHmac("sha256", "test_secret_abc").update(signedPayload).digest("base64url")}.${signedPayload}`;

  // 7. Meta Deauthorization Callback (POST /api/meta/deauthorize)
  const deauthRes = await app.inject({
    method: "POST",
    url: "/api/meta/deauthorize",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ signed_request: signedRequest }),
  });
  assert.equal(deauthRes.statusCode, 200);
  assert.equal(JSON.parse(deauthRes.body).status, "ok");

  // 8. Meta Data Deletion Callback (POST /api/meta/data-deletion)
  const deletionRes = await app.inject({
    method: "POST",
    url: "/api/meta/data-deletion",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ signed_request: signedRequest }),
  });
  // This test deliberately has no database. A deletion callback must fail closed
  // so Meta retries instead of reporting data removed when it was not persisted.
  assert.equal(deletionRes.statusCode, 503);
  assert.equal(JSON.parse(deletionRes.body).code, "DATABASE_UNAVAILABLE");

  console.log("PASS: Meta Webhook, OAuth callback, deauthorization and data deletion endpoints verified.");
} finally {
  await app.close();
  await closeDb();
}
