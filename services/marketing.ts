import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `marketing/${encodeURIComponent(shopId)}`;

export type Coupon = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  expiry?: string;
  usageLimit?: number;
  used: number;
  status: "active" | "inactive";
};
export type Segment = {
  id: string;
  name: string;
  filters: { tags?: string[]; source?: string; inactiveDays?: number };
};
export type Campaign = {
  id: string;
  name: string;
  channel: "messenger" | "whatsapp" | "sms";
  text: string;
  status: "draft" | "scheduled" | "sent";
  scheduledAt?: string;
};
export type CommentRule = {
  id: string;
  keywords: string[];
  publicReply: string;
  dmTemplate: string;
  delaySeconds: number;
  limitPerHour: number;
  mode: "manual" | "auto";
  enabled: boolean;
};
export type SocialComment = {
  id: string;
  platform: "facebook" | "instagram";
  text: string;
  status: "new" | "needs_review" | "auto_replied" | "queued";
  reply?: string;
  createdAt: string;
};
export type MarketingDashboard = {
  coupons: Coupon[];
  segments: Segment[];
  campaigns: Campaign[];
  commentRules: CommentRule[];
  comments: SocialComment[];
};

export const marketingService = {
  dashboard: (shopId: string) => apiRequest<MarketingDashboard>(base(shopId)),
  createCoupon: (
    shopId: string,
    input: {
      code: string;
      type: "percent" | "fixed";
      value: number;
      minOrder: number;
      expiry?: string;
      usageLimit?: number;
    },
  ) =>
    apiRequest<{ coupon: Coupon }>(`${base(shopId)}/coupons`, {
      method: "POST",
      body: input,
    }),
  updateCoupon: (shopId: string, couponId: string, status: Coupon["status"]) =>
    apiRequest<{ coupon: Coupon }>(
      `${base(shopId)}/coupons/${encodeURIComponent(couponId)}`,
      { method: "PATCH", body: { status } },
    ),
  createSegment: (
    shopId: string,
    input: { name: string; filters: Segment["filters"] },
  ) =>
    apiRequest<{ segment: Segment }>(`${base(shopId)}/segments`, {
      method: "POST",
      body: input,
    }),
  createCampaign: (
    shopId: string,
    input: {
      name: string;
      segmentId?: string;
      channel: Campaign["channel"];
      text: string;
      scheduledAt?: string;
    },
  ) =>
    apiRequest<{ campaign: Campaign }>(`${base(shopId)}/campaigns`, {
      method: "POST",
      body: input,
    }),
  createCommentRule: (
    shopId: string,
    input: {
      keywords: string[];
      publicReply: string;
      dmTemplate: string;
      delaySeconds: number;
      limitPerHour: number;
      mode: CommentRule["mode"];
    },
  ) =>
    apiRequest<{ rule: CommentRule }>(`${base(shopId)}/comment-rules`, {
      method: "POST",
      body: input,
    }),
  convertCommentToLead: (shopId: string, commentId: string) =>
    apiRequest<{ customer: { id: string }; existing: boolean }>(
      `${base(shopId)}/comments/${encodeURIComponent(commentId)}/lead`,
      { method: "POST" },
    ),
};
