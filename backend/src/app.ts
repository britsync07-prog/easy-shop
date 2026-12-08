import {
  registerGuestOrders,
  registerSellerOrders,
} from "./modules/orders/orders.routes.js";
import {
  registerStorefrontReviews,
  registerSellerReviews,
} from "./modules/storefront/reviews.routes.js";
import { registerDashboardRoutes } from "./modules/dashboard/dashboard.routes.js";
import { registerStorefrontMessaging } from "./modules/storefront/messaging.routes.js";
import { installAuth, registerAuthRoutes } from "./modules/auth/auth.js";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { config } from "./shared/config.js";
import { requestContextHook } from "./shared/request-context.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerOnboardingRoutes } from "./modules/onboarding/onboarding.routes.js";
import { registerStorefrontRoutes } from "./modules/storefront/storefront.routes.js";
import { registerSystemRoutes } from "./modules/system/system.routes.js";
import { registerInventoryRoutes } from "./modules/inventory/inventory.routes.js";
import { registerCustomerRoutes } from "./modules/customers/customers.routes.js";
import { registerAiReplyRoutes } from "./modules/ai-replies/ai-replies.routes.js";
import { registerMetaRoutes } from "./modules/meta/meta.routes.js";
import { installMetaCommentDispatcher } from "./modules/meta/meta.service.js";
import { registerDeliveryRoutes, registerDeliveryWebhook } from "./modules/delivery/delivery.routes.js";
import { registerPaymentRoutes } from "./modules/payments/payments.routes.js";
import { registerAnalyticsRoutes } from "./modules/analytics/analytics.routes.js";
import { registerTeamRoutes } from "./modules/team/team.routes.js";
import { registerMarketingRoutes } from "./modules/marketing/marketing.routes.js";
import { registerAiStudioRoutes } from "./modules/ai-studio/ai-studio.routes.js";
import { registerAdsRoutes } from "./modules/ads/ads.routes.js";
import { installCapiDispatcher } from "./modules/ads/capi.service.js";
import { registerBillingRoutes, registerBillingWebhook } from "./modules/billing/billing.routes.js";
import { registerSecurityRoutes } from "./modules/security/security.routes.js";
import { registerCommandRoutes } from "./modules/commands/commands.routes.js";
import { isDatabaseError } from "./shared/db.js";
import { OnboardingError } from "./modules/onboarding/onboarding.service.js";

export async function buildApp() {
  const app = Fastify({
    // The backend is loopback-only and receives requests through the Next.js
    // BFF. Nginx replaces X-Forwarded-For with the connecting client address.
    trustProxy: true,
    logger: {
      level: config.logLevel,
      redact: [
        "req.headers.cookie",
        "req.headers.authorization",
        "res.headers.set-cookie",
        "password",
        "passwordHash",
        "metaAppSecret",
        "app_secret",
        "signed_request",
      ],
    },
    bodyLimit: 15 * 1024 * 1024,
  });
  installAuth(app);
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof OnboardingError)
      return reply
        .code(error.statusCode)
        .send({ code: error.code, message: error.message });
    if (isDatabaseError(error))
      return reply.code(503).send({
        code: "DATABASE_UNAVAILABLE",
        message: "Database temporarily unavailable. Please try again.",
      });
    const candidate =
      typeof error === "object" && error !== null && "statusCode" in error
        ? error.statusCode
        : undefined;
    const status =
      typeof candidate === "number" && candidate >= 400 && candidate < 500
        ? candidate
        : 500;
    return reply.code(status).send({
      code: status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR",
      message:
        status === 500
          ? "Request could not be completed."
          : "Request could not be accepted.",
    });
  });

  app.addHook("onRequest", requestContextHook);
  await app.register(helmet);
  await app.register(cors, { origin: config.appOrigin });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });
  await app.register(swagger, {
    openapi: { info: { title: "Easy Shop Backend API", version: "0.1.0" } },
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  await app.register(registerDashboardRoutes, { prefix: "/api/v1/dashboard" });
  await app.register(registerAuthRoutes, { prefix: "/api/v1/auth" });
  await app.register(registerHealthRoutes, { prefix: "/api/v1/health" });
  await app.register(registerInventoryRoutes, { prefix: "/api/v1/inventory" });
  await app.register(registerCustomerRoutes, { prefix: "/api/v1/customers" });
  await app.register(registerDeliveryRoutes, { prefix: "/api/v1/delivery" });
  await app.register(registerDeliveryWebhook, { prefix: "/api/delivery" });
  await app.register(registerPaymentRoutes, { prefix: "/api/v1/payments" });
  await app.register(registerAnalyticsRoutes, { prefix: "/api/v1/analytics" });
  await app.register(registerTeamRoutes, { prefix: "/api/v1/team" });
  await app.register(registerMarketingRoutes, { prefix: "/api/v1/marketing" });
  await app.register(registerAiStudioRoutes, { prefix: "/api/v1/ai-studio" });
  await app.register(registerAdsRoutes, { prefix: "/api/v1/ads" });
  await app.register(registerBillingRoutes, { prefix: "/api/v1/billing" });
  await app.register(registerSecurityRoutes, { prefix: "/api/v1/security" });
  await app.register(registerCommandRoutes, { prefix: "/api/v1/commands" });
  await app.register(registerBillingWebhook, { prefix: "/api/billing" });
  installCapiDispatcher(app);
  installMetaCommentDispatcher(app);
  await app.register(registerAiReplyRoutes, { prefix: "/api/v1/inbox" });
  await app.register(registerSystemRoutes, { prefix: "/api/v1/system" });
  await app.register(registerOnboardingRoutes, {
    prefix: "/api/v1/onboarding",
  });
  await app.register(registerStorefrontRoutes, {
    prefix: "/api/v1/storefront",
  });

  await app.register(registerStorefrontMessaging, {
    prefix: "/api/v1/storefront",
  });
  await app.register(registerStorefrontReviews, {
    prefix: "/api/v1/storefront",
  });
  await app.register(registerGuestOrders, { prefix: "/api/v1/storefront" });
  await app.register(registerSellerOrders, { prefix: "/api/v1/orders" });
  await app.register(registerSellerReviews, { prefix: "/api/v1/reviews" });
  await app.register(registerMetaRoutes, { prefix: "/api/meta" });
  await app.register(registerMetaRoutes, { prefix: "/api/v1/meta" });
  return app;
}
