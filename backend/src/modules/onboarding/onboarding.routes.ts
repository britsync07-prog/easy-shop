import { registerStorefrontEditorRoutes } from "./storefront-editor.routes.js";
import type { FastifyInstance } from "fastify";
import { ZodError, type ZodTypeAny } from "zod";
import { onboardingService, OnboardingError } from "./onboarding.service.js";
import {
  addProductSchema,
  checkSubdomainSchema,
  chooseTemplateSchema,
  shopParamsSchema,
  startOnboardingSchema,
  updateAiModeSchema,
  updateShopSchema,
} from "./onboarding.validators.js";

function parse<T extends ZodTypeAny>(schema: T, value: unknown) {
  return schema.parse(value) as T["_output"];
}

function validationMessage(path: PropertyKey[]) {
  const field = path.map(String).join(".");
  const messages: Record<string, string> = {
    shopName: "Enter a shop name with at least 2 characters.",
    subdomain: "Enter a website address with at least 3 letters or numbers.",
    category: "Choose a business category.",
    country: "Choose a country.",
    currency: "Choose a currency.",
    language: "Choose a customer language.",
    "policyDefaults.deliveryArea": "Enter where you deliver, using at least 2 characters.",
    "policyDefaults.deliveryEstimate": "Enter an estimated delivery time, using at least 2 characters.",
    "policyDefaults.returnPolicy": "Explain your returns policy in at least 10 characters.",
    name: "Enter a product name with at least 2 characters.",
    price: "Enter a valid price greater than 0.",
    stock: "Enter a whole opening-stock quantity of 0 or more.",
    imageUrl: "Add a valid product image URL.",
    description: "Describe the product in at least 10 characters.",
  };
  return messages[field] ?? "Check this field and try again.";
}

function handleError(error: unknown) {
  if (error instanceof OnboardingError) {
    return {
      statusCode: error.statusCode,
      body: { code: error.code, message: error.message },
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      body: {
        code: "VALIDATION_ERROR",
        message: "Review the highlighted fields and try again.",
        issues: error.issues.map((issue) => ({
          path: issue.path.map((segment) => String(segment)),
          message: validationMessage(issue.path),
        })),
      },
    };
  }

  throw error;
}

export async function registerOnboardingRoutes(app: FastifyInstance) {
  await registerStorefrontEditorRoutes(app);
  app.get("/templates", async () => onboardingService.listTemplates());

  app.post("/subdomain/check", async (request, reply) => {
    try {
      const body = parse(checkSubdomainSchema, request.body);
      return await onboardingService.checkSubdomain(body.subdomain);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.post("/start", async (request, reply) => {
    try {
      const body = parse(startOnboardingSchema, request.body);
      return reply.code(201).send(await onboardingService.start({ ...body, ownerUserId: request.authUser!.id }));
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.get("/:shopId", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      return await onboardingService.getState(params.shopId);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.patch("/:shopId/shop", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      const body = parse(updateShopSchema, request.body);
      return await onboardingService.updateShop(params.shopId, body);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.post("/:shopId/products", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      const body = parse(addProductSchema, request.body);
      return reply
        .code(201)
        .send(await onboardingService.addProduct(params.shopId, body));
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.post("/:shopId/channels/meta/skip", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      return await onboardingService.skipMeta(params.shopId);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.patch("/:shopId/ai-mode", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      const body = parse(updateAiModeSchema, request.body);
      return await onboardingService.updateAiMode(params.shopId, body.aiMode);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.post("/:shopId/template", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      const body = parse(chooseTemplateSchema, request.body);
      return await onboardingService.chooseTemplate(
        params.shopId,
        body.templateId,
      );
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });

  app.post("/:shopId/launch", async (request, reply) => {
    try {
      const params = parse(shopParamsSchema, request.params);
      return await onboardingService.launch(params.shopId);
    } catch (error) {
      const result = handleError(error);
      return reply.code(result.statusCode).send(result.body);
    }
  });
}
