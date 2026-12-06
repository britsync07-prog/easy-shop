import { z } from "zod";
import { aiModes, languages } from "./onboarding.types.js";

const optionalText = z.string().trim().min(1).max(200).optional();
const imageValue = z
  .string()
  .trim()
  .max(10_000_000)
  .refine(
    (value) =>
      /^https?:\/\//i.test(value) ||
      /^data:image\/(png|jpeg|webp);base64,/i.test(value),
    "Use an HTTP/HTTPS image URL or a PNG, JPEG, or WebP upload.",
  );

export const checkSubdomainSchema = z.object({
  subdomain: z.string().trim().min(3).max(40),
});

export const startOnboardingSchema = z.object({
  language: z.enum(languages).default("bn-en"),
  shopName: z.string().trim().min(2).max(120),
  subdomain: z.string().trim().min(3).max(40).optional(),
  category: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  currency: z.string().trim().min(3).max(8),
});

export const updateShopSchema = z.object({
  legalName: optionalText,
  displayName: optionalText,
  subdomain: z.string().trim().min(3).max(40).optional(),
  category: optionalText,
  country: optionalText,
  currency: z.string().trim().min(3).max(8).optional(),
  address: z.string().trim().max(200).optional(),
  logoUrl: z.string().trim().url().optional(),
  supportEmail: z.string().trim().email().max(200).optional(),
  supportPhone: z.string().trim().min(6).max(30).optional(),
  language: z.enum(languages).optional(),
  policyDefaults: z
    .object({
      deliveryCharge: z.number().min(0).max(100000).optional(),
      returnDays: z.number().int().min(0).max(365).optional(),
      codAllowed: z.boolean().optional(),
      deliveryArea: z.string().trim().min(2).max(200).optional(),
      deliveryEstimate: z.string().trim().min(2).max(200).optional(),
      returnPolicy: z.string().trim().min(10).max(5000).optional(),
      advancePaymentRules: optionalText,
    })
    .optional(),
});

export const addProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  price: z.number().positive().max(100000000),
  stock: z.number().int().min(0).max(1000000),
  imageUrl: imageValue,
  description: z.string().trim().min(10).max(5000),
  variants: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  deliveryNotes: optionalText,
});

export const updateAiModeSchema = z.object({
  aiMode: z.enum(aiModes),
});

export const chooseTemplateSchema = z.object({
  templateId: z.string().trim().min(3).max(120),
});

export const shopParamsSchema = z.object({
  shopId: z.string().uuid(),
});
