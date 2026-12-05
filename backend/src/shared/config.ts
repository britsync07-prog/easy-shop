import { z } from "zod";
import { loadEnvFile } from "./load-env.js";
loadEnvFile(process.env.BACKEND_ENV_FILE ?? ".env");
const result = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    HOST: z.string().default("127.0.0.1"),
    LOG_LEVEL: z.string().default("info"),
    MONGODB_URI: z.string().default(""),
    MONGODB_DB_NAME: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .default("easy_shop"),
    APP_ORIGIN: z.string().url().default("http://localhost:3000"),
    SESSION_COOKIE_DOMAIN: z.string().optional(),
    OPENAI_API_KEY: z.string().default(""),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    AI_REPLY_PROVIDER: z.enum(["openai", "rule"]).default("rule"),
    META_APP_ID: z.string().default("910573538675851"),
    META_APP_SECRET: z.string().default(""),
    META_WEBHOOK_VERIFY_TOKEN: z.string().default(""),
    META_REDIRECT_URI: z
      .string()
      .url()
      .default("https://nobleshop.uk/api/meta/pages/callback"),
    META_GRAPH_API_VERSION: z.string().regex(/^v\d+\.\d+$/).default("v24.0"),
    META_TOKEN_ENCRYPTION_KEY: z.string().regex(/^$|^[a-fA-F0-9]{64}$/).default(""),
    META_CAPI_ACCESS_TOKEN: z.string().default(""),
    META_CAPI_TEST_EVENT_CODE: z.string().default(""),
    RESEND_API_KEY: z.string().default(""),
    EMAIL_FROM: z.string().default(""),
    STRIPE_SECRET_KEY: z.string().default(""),
    STRIPE_WEBHOOK_SECRET: z.string().default(""),
    STRIPE_PRICE_GROWTH: z.string().default(""),
    STRIPE_PRICE_SCALE: z.string().default(""),
  })
  .safeParse(process.env);
if (!result.success)
  throw new Error(
    "Invalid backend environment configuration. Check variable names and formats.",
  );
const env = result.data;
if (env.NODE_ENV === "production") {
  const required: string[] = [];
  if (!env.MONGODB_URI) required.push("MONGODB_URI");
  const requireComplete = (
    label: string,
    entries: Array<[string, string]>,
    enabled = entries.some(([, value]) => Boolean(value)),
  ) => {
    if (!enabled) return;
    const missing = entries.filter(([, value]) => !value).map(([name]) => name);
    if (missing.length) required.push(`${label} (${missing.join(", ")})`);
  };
  requireComplete(
    "Meta",
    [
      ["META_APP_ID", env.META_APP_ID],
      ["META_APP_SECRET", env.META_APP_SECRET],
      ["META_WEBHOOK_VERIFY_TOKEN", env.META_WEBHOOK_VERIFY_TOKEN],
      ["META_TOKEN_ENCRYPTION_KEY", env.META_TOKEN_ENCRYPTION_KEY],
      ["META_REDIRECT_URI", env.META_REDIRECT_URI],
    ],
    Boolean(env.META_APP_SECRET || env.META_WEBHOOK_VERIFY_TOKEN || env.META_TOKEN_ENCRYPTION_KEY),
  );
  requireComplete("email", [["RESEND_API_KEY", env.RESEND_API_KEY], ["EMAIL_FROM", env.EMAIL_FROM]]);
  requireComplete(
    "Stripe billing",
    [
      ["STRIPE_SECRET_KEY", env.STRIPE_SECRET_KEY],
      ["STRIPE_WEBHOOK_SECRET", env.STRIPE_WEBHOOK_SECRET],
      ["STRIPE_PRICE_GROWTH", env.STRIPE_PRICE_GROWTH],
      ["STRIPE_PRICE_SCALE", env.STRIPE_PRICE_SCALE],
    ],
  );
  if (env.AI_REPLY_PROVIDER === "openai" && !env.OPENAI_API_KEY)
    required.push("OPENAI_API_KEY (required when AI_REPLY_PROVIDER=openai)");
  if (new URL(env.APP_ORIGIN).protocol !== "https:")
    required.push("APP_ORIGIN (must use HTTPS)");
  if (env.SESSION_COOKIE_DOMAIN) {
    const parent = env.SESSION_COOKIE_DOMAIN.replace(/^\./, "").toLowerCase();
    const hostname = new URL(env.APP_ORIGIN).hostname.toLowerCase();
    if (parent !== hostname)
      required.push("SESSION_COOKIE_DOMAIN (must match APP_ORIGIN hostname)");
  }
  if (
    (env.META_APP_SECRET || env.META_WEBHOOK_VERIFY_TOKEN || env.META_TOKEN_ENCRYPTION_KEY) &&
    new URL(env.META_REDIRECT_URI).protocol !== "https:"
  )
    required.push("META_REDIRECT_URI (must use HTTPS)");
  if (required.length)
    throw new Error(
      `Missing production environment values: ${required.join("; ")}`,
    );
}
export const config = {
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
  host: env.HOST,
  logLevel: env.LOG_LEVEL,
  mongoUri: env.MONGODB_URI,
  mongoDatabase: env.MONGODB_DB_NAME,
  appOrigin: env.APP_ORIGIN,
  sessionCookieDomain: env.SESSION_COOKIE_DOMAIN,
  openaiApiKey: env.OPENAI_API_KEY,
  openaiModel: env.OPENAI_MODEL,
  aiReplyProvider: env.AI_REPLY_PROVIDER,
  metaAppId: env.META_APP_ID,
  metaAppSecret: env.META_APP_SECRET,
  metaWebhookVerifyToken: env.META_WEBHOOK_VERIFY_TOKEN,
  metaRedirectUri: env.META_REDIRECT_URI,
  metaGraphApiVersion: env.META_GRAPH_API_VERSION,
  metaTokenEncryptionKey: env.META_TOKEN_ENCRYPTION_KEY,
  metaCapiAccessToken: env.META_CAPI_ACCESS_TOKEN,
  metaCapiTestEventCode: env.META_CAPI_TEST_EVENT_CODE,
  resendApiKey: env.RESEND_API_KEY,
  emailFrom: env.EMAIL_FROM,
  stripeSecretKey: env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
  stripePriceGrowth: env.STRIPE_PRICE_GROWTH,
  stripePriceScale: env.STRIPE_PRICE_SCALE,
};
