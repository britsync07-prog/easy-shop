import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `payments/${encodeURIComponent(shopId)}`;

export type Payment = {
  id: string;
  orderId: string;
  kind: "advance_request" | "payment" | "refund";
  method: string;
  expectedAmount: number;
  paidAmount: number;
  status: string;
  transactionId?: string;
  proofUrl?: string;
  note?: string;
  updatedAt: string;
};
export type PaymentDashboard = {
  summary: { collected: number; pending: number; refunded: number };
  payments: Payment[];
  settlements: Array<{
    id: string;
    courier: string;
    settlementDate: string;
    entries: Array<{ match: string }>;
  }>;
};

export const paymentsService = {
  dashboard: (shopId: string) => apiRequest<PaymentDashboard>(base(shopId)),
  record: (
    shopId: string,
    input: {
      orderId: string;
      kind: "advance_request" | "payment" | "refund";
      method:
        | "cod"
        | "bkash"
        | "nagad"
        | "easypaisa"
        | "jazzcash"
        | "bank"
        | "manual";
      amount: number;
      transactionId?: string;
      proofUrl?: string;
      note?: string;
    },
  ) =>
    apiRequest<{ payment: Payment }>(base(shopId), {
      method: "POST",
      body: { ...input, requestId: crypto.randomUUID() },
    }),
  updateStatus: (
    shopId: string,
    paymentId: string,
    status: "verified" | "refunded" | "disputed",
    note?: string,
  ) =>
    apiRequest<{ payment: Payment }>(
      `${base(shopId)}/${encodeURIComponent(paymentId)}`,
      { method: "PATCH", body: { status, note } },
    ),
};
