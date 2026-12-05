export const shopRoles = [
  "owner",
  "admin",
  "sales",
  "packer",
  "marketer",
  "accountant",
] as const;

export type ShopRole = (typeof shopRoles)[number];
