import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `meta/${encodeURIComponent(shopId)}`;

export type MetaConnection = {
  id: string;
  pageId: string;
  pageName: string;
  instagramId?: string;
  instagramUsername?: string;
  status: "connected" | "disconnected";
  updatedAt: string;
};

export const metaService = {
  connect: (shopId: string) => apiRequest<{ url: string }>(`${base(shopId)}/connect`),
  connections: (shopId: string) => apiRequest<{ connections: MetaConnection[] }>(`${base(shopId)}/connections`),
  disconnect: (shopId: string, connectionId: string) => apiRequest<{ id: string; status: "disconnected" }>(`${base(shopId)}/connections/${encodeURIComponent(connectionId)}`, { method: "DELETE" }),
};
