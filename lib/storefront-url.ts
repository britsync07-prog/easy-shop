type StorefrontUrlOptions = {
  path?: string;
  search?: URLSearchParams | string;
};

function rootDomain() {
  return process.env.NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN?.trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, "");
}

function encodedSubdomain(subdomain: string) {
  return encodeURIComponent(subdomain.trim().toLowerCase());
}

/** Customer-facing storefront URL. Local development retains the internal route. */
export function storefrontUrl(
  subdomain: string,
  { path = "/", search }: StorefrontUrlOptions = {},
) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const query =
    typeof search === "string"
      ? search.replace(/^\?/, "")
      : (search?.toString() ?? "");
  const suffix = `${normalizedPath}${query ? `?${query}` : ""}`;
  const domain = rootDomain();

  if (!domain) return `/store/${encodedSubdomain(subdomain)}${suffix}`;

  const protocol =
    process.env.NEXT_PUBLIC_STOREFRONT_PROTOCOL?.trim() || "https";
  return `${protocol}://${encodedSubdomain(subdomain)}.${domain}${suffix}`;
}

export function storefrontDisplayUrl(subdomain: string) {
  const domain = rootDomain();
  return domain
    ? `${encodedSubdomain(subdomain)}.${domain}`
    : `/store/${encodedSubdomain(subdomain)}`;
}

export function suggestStorefrontSubdomain(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 40);
}
