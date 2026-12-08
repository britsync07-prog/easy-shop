import { apiRequest } from "@/lib/api/client";

const base = (shopId: string) => `team/${encodeURIComponent(shopId)}`;
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "inactive";
  createdAt: string;
  lastActiveAt?: string;
};
export const teamService = {
  list: (shopId: string) =>
    apiRequest<{
      members: TeamMember[];
      invitations: Array<{
        id: string;
        email: string;
        role: string;
        expiresAt: string;
      }>;
    }>(base(shopId)),
  invite: (shopId: string, email: string, role: string) =>
    apiRequest(`${base(shopId)}/invitations`, {
      method: "POST",
      body: { email, role },
    }),
  update: (
    shopId: string,
    staffId: string,
    input: { role?: string; status?: "active" | "inactive" },
  ) =>
    apiRequest(`${base(shopId)}/${encodeURIComponent(staffId)}`, {
      method: "PATCH",
      body: input,
    }),
};
