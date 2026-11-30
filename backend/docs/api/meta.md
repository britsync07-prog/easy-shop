# Meta Platform Integration API

## `GET /api/meta/webhook`

Purpose:
- Handles Meta Webhook verification handshake (`hub.mode`, `hub.verify_token`, `hub.challenge`).

Auth:
- Public verification via shared secret token (`META_WEBHOOK_VERIFY_TOKEN`).

Request:
- Query parameters:
  - `hub.mode`: `"subscribe"`
  - `hub.verify_token`: configured verification token string
  - `hub.challenge`: challenge string emitted by Meta

Response:
- HTTP 200 with raw plain text `hub.challenge`.

Side effects:
- Validates token against backend configuration.

Audit/timeline:
- None. Verification handshakes do not create audit records.

Cache:
- Do not cache (`no-store`).

Errors:
- `403` if verify token or mode does not match.

---

## `POST /api/meta/webhook`

Purpose:
- Receives event notifications from Meta (Page messenger, Instagram messaging, feed changes).

Auth:
- Validated via `X-Hub-Signature-256` HMAC SHA-256 header using `META_APP_SECRET`.

Request:
- Header: `X-Hub-Signature-256: sha256=<signature>`
- Body: JSON object representing Meta subscription events (`entry`, `object`).

Response:
- HTTP 200 `{ "status": "ok" }`.

Side effects:
- Ingests events for social messaging and customer channels.

Audit/timeline:
- Event received acknowledgment.

Cache:
- Do not cache.

Errors:
- `403` if payload signature is invalid.

---

## `GET /api/meta/pages/callback`

Purpose:
- OAuth redirect callback for merchants authorizing Facebook Page / Instagram access via Meta Login.

Auth:
- Secured via authorization `code` and `state` validation.

Request:
- Query parameters:
  - `code`: Meta OAuth temporary authorization code
  - `state`: CSRF and shop state token
  - `error`: optional OAuth error code
  - `error_description`: optional OAuth error explanation

Response:
- HTTP 200 `{ "status": "ok", "message": "Meta authorization callback received successfully.", "codeReceived": true }`.

Side effects:
- Receives temporary code to exchange for long-lived Page access token.

Audit/timeline:
- Records authorization attempt for merchant channel connection.

Cache:
- Do not cache.

Errors:
- `400` if authorization code is missing or user cancelled login dialog.

---

## `POST /api/meta/deauthorize`

Purpose:
- Deauthorization callback when a merchant disconnects Easy-Shop in Facebook settings.

Auth:
- Meta `signed_request` verification using `META_APP_SECRET`.

Request:
- Body: `signed_request` string.

Response:
- HTTP 200 `{ "status": "ok" }`.

Side effects:
- Disconnects connected Meta channel status.

Audit/timeline:
- Disconnection logged.

Cache:
- Do not cache.

Errors:
- `400` / `403` on malformed or invalid signed request.

---

## `POST /api/meta/data-deletion`

Purpose:
- GDPR / Meta Data Deletion Request callback complying with Meta Platform Terms.

Auth:
- Meta `signed_request` verification using `META_APP_SECRET`.

Request:
- Body: `signed_request` string containing `user_id`.

Response:
- HTTP 200 `{ "url": "https://nobleshop.uk/api/meta/data-deletion/status?id=<id>", "confirmation_code": "<id>" }`.

Side effects:
- Initiates deletion of Meta user data and returns status URL.

Audit/timeline:
- Audit log of data deletion request.

Cache:
- Do not cache.

Errors:
- `400` / `403` on invalid payload.
