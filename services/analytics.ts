import { apiRequest } from "@/lib/api/client";

export type Analytics = {
  period: { from: string; to: string };
  sales: {
    placedOrders: number;
    deliveredOrders: number;
    placedRevenue: number;
    deliveredRevenue: number;
    cancelledOrders: number;
    returnedOrders: number;
    rtoRate: number;
  };
  operations: {
    statuses: Record<string, number>;
    shipments: Record<string, number>;
    shipmentFees: number;
    availableUnits: number;
  };
  customers: {
    newCustomers: number;
    conversations: number;
    aiRepliesSent: number;
  };
  daily: Array<{
    date: string;
    placed: number;
    delivered: number;
    revenue: number;
  }>;
};

export const analyticsService = {
  get: (shopId: string, from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return apiRequest<Analytics>(
      `analytics/${encodeURIComponent(shopId)}${params.size ? `?${params}` : ""}`,
    );
  },
};
