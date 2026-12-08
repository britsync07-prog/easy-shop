import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `ads/${encodeURIComponent(shopId)}`;
export type AdsDashboard = {
  tracking: {
    metaPixelId: string | null;
    enabled: boolean;
    capiConfigured: boolean;
  };
  funnel: {
    orders: number;
    delivered: number;
    placedRevenue: number;
    deliveredRevenue: number;
  };
  capi: Record<string, number>;
  catalogFeedPath: string | null;
  limitation: string;
};
export const adsService = {
  dashboard: (shopId: string) => apiRequest<AdsDashboard>(base(shopId)),
  saveTracking: (shopId: string, metaPixelId: string | null) =>
    apiRequest<{ tracking: AdsDashboard["tracking"] }>(base(shopId), {
      method: "PATCH",
      body: { metaPixelId },
    }),
  testEvent: (shopId: string) =>
    apiRequest<{ ok: true; eventId: string; testEventCodeConfigured: boolean }>(
      `${base(shopId)}/test-event`,
      { method: "POST" },
    ),
};
