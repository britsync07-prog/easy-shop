import { NextResponse, type NextRequest } from "next/server";

const reservedHosts = new Set([
  "www",
  "app",
  "api",
  "admin",
  "mail",
  "support",
  "help",
  "assets",
]);

function hostname(value: string | null) {
  return (value ?? "").toLowerCase().replace(/:\d+$/, "");
}

function shopSubdomain(request: NextRequest) {
  const domain = process.env.NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN?.trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, "");
  if (!domain) return null;

  const host = hostname(request.headers.get("host"));
  const suffix = `.${domain}`;
  if (!host.endsWith(suffix)) return null;

  const candidate = host.slice(0, -suffix.length);
  if (
    !/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/.test(candidate) ||
    reservedHosts.has(candidate)
  )
    return null;
  return candidate;
}

export function proxy(request: NextRequest) {
  const subdomain = shopSubdomain(request);
  if (!subdomain) {
    const domain = process.env.NEXT_PUBLIC_STOREFRONT_ROOT_DOMAIN?.trim()
      .toLowerCase()
      .replace(/^\.+|\.+$/g, "");
    const host = hostname(request.headers.get("host"));
    if (domain && host === `www.${domain}`) {
      const destination = request.nextUrl.clone();
      destination.hostname = domain;
      destination.protocol = "https:";
      destination.port = "";
      return NextResponse.redirect(destination);
    }
    const legacy = request.nextUrl.pathname.match(
      /^\/store\/([a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?)(\/.*)?$/,
    );
    if (domain && [domain, `www.${domain}`].includes(host) && legacy) {
      const destination = request.nextUrl.clone();
      destination.hostname = `${legacy[1]}.${domain}`;
      destination.pathname = legacy[2] || "/";
      destination.protocol = "https:";
      destination.port = "";
      return NextResponse.redirect(destination);
    }
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml"
  )
    return NextResponse.next();

  const destination = request.nextUrl.clone();
  destination.pathname = `/store/${subdomain}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
