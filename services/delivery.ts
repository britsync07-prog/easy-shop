import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `delivery/${encodeURIComponent(shopId)}`;

export type CourierAccount = {
  id: string;
  provider: string;
  pickupAddress: string;
  serviceType: string;
  mode: "manual" | "api";
  status: "connected" | "disconnected";
};
export type Shipment = {
  id: string;
  orderId: string;
  provider: string;
  trackingId?: string;
  fee: number;
  codAmount: number;
  status: string;
  events: Array<{
    status: string;
    at: string;
    location?: string;
    reason?: string;
  }>;
};

export const deliveryService = {
  accounts: (shopId: string) =>
    apiRequest<{ accounts: CourierAccount[] }>(`${base(shopId)}/accounts`),
  saveAccount: (
    shopId: string,
    account: Omit<CourierAccount, "id" | "status">,
  ) =>
    apiRequest<{ account: CourierAccount; webhookSecret?: string }>(
      `${base(shopId)}/accounts`,
      {
        method: "POST",
        body: account,
      },
    ),
  rotateWebhookSecret: (shopId: string, provider: string) =>
    apiRequest<{ webhookSecret: string }>(
      `${base(shopId)}/accounts/${encodeURIComponent(provider)}/webhook-secret`,
      {
        method: "POST",
      },
    ),
  shipments: (shopId: string) =>
    apiRequest<{ shipments: Shipment[] }>(`${base(shopId)}/shipments`),
  book: (
    shopId: string,
    input: {
      orderId: string;
      provider: string;
      trackingId?: string;
      fee: number;
      pickupDate?: string;
    },
  ) =>
    apiRequest<{ shipment: Shipment }>(`${base(shopId)}/shipments`, {
      method: "POST",
      body: { ...input, requestId: crypto.randomUUID() },
    }),
  addEvent: (
    shopId: string,
    shipmentId: string,
    input: { status: string; location?: string; reason?: string },
  ) =>
    apiRequest<{ shipment: Shipment }>(
      `${base(shopId)}/shipments/${encodeURIComponent(shipmentId)}/events`,
      { method: "POST", body: input },
    ),
};
