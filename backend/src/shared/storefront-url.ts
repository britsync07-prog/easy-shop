import { config } from "./config.js";

/** Canonical public URL for a shop. Local development keeps the internal route. */
export function storefrontUrl(subdomain: string, path = "/") {
  const origin = new URL(config.appOrigin);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const encoded = encodeURIComponent(subdomain);
  if (["localhost", "127.0.0.1"].includes(origin.hostname))
    return `${origin.origin}/store/${encoded}${normalizedPath}`;
  return `${origin.protocol}//${encoded}.${origin.host}${normalizedPath}`;
}
