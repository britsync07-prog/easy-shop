import { loadEnvFile } from "../dist/shared/load-env.js";

loadEnvFile(process.env.BACKEND_ENV_FILE ?? ".env");

const errors = [];

if (process.env.NODE_ENV !== "production") errors.push("NODE_ENV must be production.");
if (!process.env.MONGODB_URI?.trim()) errors.push("Missing required value: MONGODB_URI.");
const requireComplete = (label, names, enabled = names.some((name) => process.env[name]?.trim())) => {
  if (!enabled) return;
  const missing = names.filter((name) => !process.env[name]?.trim());
  if (missing.length) errors.push(`${label} is partially configured; missing: ${missing.join(", ")}.`);
};
const metaEnabled = Boolean(
  process.env.META_APP_SECRET?.trim() ||
    process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() ||
    process.env.META_TOKEN_ENCRYPTION_KEY?.trim(),
);
requireComplete(
  "Meta",
  ["META_APP_ID", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "META_TOKEN_ENCRYPTION_KEY", "META_REDIRECT_URI"],
  metaEnabled,
);
requireComplete("email", ["RESEND_API_KEY", "EMAIL_FROM"]);
requireComplete("Stripe billing", ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_GROWTH", "STRIPE_PRICE_SCALE"]);
if (process.env.AI_REPLY_PROVIDER === "openai" && !process.env.OPENAI_API_KEY?.trim())
  errors.push("OPENAI_API_KEY is required when AI_REPLY_PROVIDER=openai.");
try {
  const origin = new URL(process.env.APP_ORIGIN ?? "");
  if (origin.protocol !== "https:") errors.push("APP_ORIGIN must use HTTPS.");
} catch {
  errors.push("APP_ORIGIN must be an absolute HTTPS URL.");
}
if (metaEnabled)
  try {
    const redirect = new URL(process.env.META_REDIRECT_URI ?? "");
    if (redirect.protocol !== "https:") errors.push("META_REDIRECT_URI must use HTTPS.");
  } catch {
    errors.push("META_REDIRECT_URI must be an absolute HTTPS URL.");
  }
if (process.env.META_TOKEN_ENCRYPTION_KEY && !/^[a-fA-F0-9]{64}$/.test(process.env.META_TOKEN_ENCRYPTION_KEY))
  errors.push("META_TOKEN_ENCRYPTION_KEY must be exactly 32 random bytes encoded as 64 hexadecimal characters.");
if (!/^mongodb(\+srv)?:\/\//.test(process.env.MONGODB_URI ?? ""))
  errors.push("MONGODB_URI must be a MongoDB connection URI.");

if (errors.length) {
  console.error("Production preflight failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Production preflight passed. Before routing traffic, verify provider webhooks, live transactions, and /api/v1/health/ready.");
