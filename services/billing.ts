import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `billing/${encodeURIComponent(shopId)}`;
export type BillingDashboard = {
  subscription: {
    id: string;
    plan: "starter" | "growth" | "scale";
    status: string;
    currentPeriodEnd?: string;
  };
  plans: Array<{
    id: "starter" | "growth" | "scale";
    name: string;
    orders: number;
    aiMessages: number;
    staff: number;
    available: boolean;
  }>;
  usage: Record<
    "orders" | "aiMessages" | "staff",
    { used: number; limit: number }
  >;
  invoices: Array<{
    id: string;
    amountDue: number;
    currency: string;
    status: string;
    hostedInvoiceUrl?: string;
    createdAt: string;
  }>;
};
export const billingService = {
  dashboard: (shopId: string) => apiRequest<BillingDashboard>(base(shopId)),
  checkout: (shopId: string, plan: "growth" | "scale") =>
    apiRequest<{ url: string }>(`${base(shopId)}/checkout`, {
      method: "POST",
      body: { plan },
    }),
  portal: (shopId: string) =>
    apiRequest<{ url: string }>(`${base(shopId)}/portal`, { method: "POST" }),
};
