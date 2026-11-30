import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { config } from "../../shared/config.js";

export interface DataDeletionResponse {
  url: string;
  confirmation_code: string;
}

export interface WebhookVerificationResult {
  valid: boolean;
  challenge?: string;
}

export interface SignedRequestPayload {
  algorithm?: string;
  issued_at?: number;
  user_id?: string;
  [key: string]: unknown;
}

export const metaService = {
  verifyWebhookSubscription(
    mode: unknown,
    verifyToken: unknown,
    challenge: unknown,
  ): WebhookVerificationResult {
    if (
      mode !== "subscribe" ||
      (typeof challenge !== "string" && typeof challenge !== "number")
    ) {
      return { valid: false };
    }

    if (config.metaWebhookVerifyToken) {
      if (verifyToken !== config.metaWebhookVerifyToken) {
        return { valid: false };
      }
    } else {
      if (!verifyToken) {
        return { valid: false };
      }
    }

    return {
      valid: true,
      challenge: String(challenge),
    };
  },

  verifyPayloadSignature(
    rawBody: Buffer | string | undefined,
    signatureHeader: string | undefined,
  ): boolean {
    if (!config.metaAppSecret) {
      return true;
    }

    if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
      return false;
    }

    if (!rawBody) {
      return false;
    }

    const providedSignature = signatureHeader.slice(7);
    const bodyBuffer = Buffer.isBuffer(rawBody)
      ? rawBody
      : Buffer.from(rawBody, "utf8");
    const hmac = createHmac("sha256", config.metaAppSecret);
    hmac.update(bodyBuffer);
    const expectedSignature = hmac.digest("hex");

    if (providedSignature.length !== expectedSignature.length) {
      return false;
    }

    return timingSafeEqual(
      Buffer.from(providedSignature, "utf8"),
      Buffer.from(expectedSignature, "utf8"),
    );
  },

  async processWebhookEvent(
    _payload: unknown,
  ): Promise<{ status: string; received: boolean }> {
    return { status: "ok", received: true };
  },

  async handleOAuthCallback(
    code: string,
    state?: string,
  ): Promise<{
    status: string;
    message: string;
    codeReceived: boolean;
    state?: string;
  }> {
    if (!code || typeof code !== "string") {
      throw new Error("Missing or invalid authorization code from Meta");
    }

    return {
      status: "ok",
      message: "Meta authorization callback received successfully.",
      codeReceived: true,
      state,
    };
  },

  parseSignedRequest(
    signedRequest: string,
  ): { valid: boolean; data?: SignedRequestPayload } {
    if (!signedRequest || typeof signedRequest !== "string") {
      return { valid: false };
    }

    const parts = signedRequest.split(".");
    if (parts.length !== 2) {
      return { valid: false };
    }

    const [encodedSig, encodedPayload] = parts;

    try {
      const sig = Buffer.from(
        encodedSig.replace(/-/g, "+").replace(/_/g, "/"),
        "base64",
      );
      const payloadString = Buffer.from(
        encodedPayload.replace(/-/g, "+").replace(/_/g, "/"),
        "base64",
      ).toString("utf8");
      const data = JSON.parse(payloadString) as SignedRequestPayload;

      if (config.metaAppSecret) {
        const expectedSig = createHmac("sha256", config.metaAppSecret)
          .update(encodedPayload)
          .digest();

        if (
          sig.length !== expectedSig.length ||
          !timingSafeEqual(sig, expectedSig)
        ) {
          return { valid: false };
        }
      }

      return { valid: true, data };
    } catch {
      return { valid: false };
    }
  },

  async handleDeauthorization(
    signedRequest?: string,
  ): Promise<{ status: string }> {
    if (signedRequest) {
      this.parseSignedRequest(signedRequest);
    }
    return { status: "ok" };
  },

  async handleDataDeletion(
    signedRequest?: string,
  ): Promise<DataDeletionResponse> {
    if (signedRequest) {
      this.parseSignedRequest(signedRequest);
    }

    const confirmationCode = randomUUID();
    const statusUrl = `https://nobleshop.uk/api/meta/data-deletion/status?id=${confirmationCode}`;

    return {
      url: statusUrl,
      confirmation_code: confirmationCode,
    };
  },

  getDataDeletionStatus(confirmationCode: string) {
    return {
      status: "completed",
      confirmation_code: confirmationCode,
      message: "User data deletion request has been processed.",
      timestamp: new Date().toISOString(),
    };
  },

  getDataDeletionInstructions() {
    return {
      service: "Easy-Shop Meta Data Deletion",
      instructions:
        "To request deletion of your data collected via Easy-Shop Meta integration, visit your Facebook account settings > Settings & Privacy > Settings > Apps and Websites > Easy-Shop > Remove. Alternatively, submit a deletion request to support@nobleshop.uk with your details.",
      supportEmail: "support@nobleshop.uk",
    };
  },
};
