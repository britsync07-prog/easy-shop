import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `ai-studio/${encodeURIComponent(shopId)}`;
export type AiStudioDraft = {
  id: string;
  brief: string;
  channel: "facebook" | "instagram" | "website";
  productIds: string[];
  content: { headline: string; body: string; cta: string; safetyNote: string };
  provider: "openai";
  status: "draft" | "archived";
  createdAt: string;
};
export const aiStudioService = {
  list: (shopId: string) =>
    apiRequest<{ drafts: AiStudioDraft[] }>(base(shopId)),
  create: (
    shopId: string,
    input: {
      brief: string;
      channel: AiStudioDraft["channel"];
      productIds: string[];
    },
  ) =>
    apiRequest<{ draft: AiStudioDraft }>(`${base(shopId)}/drafts`, {
      method: "POST",
      body: input,
    }),
};
