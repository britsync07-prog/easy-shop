import type { NextRequest } from "next/server";

export async function forwardMetaRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  const path = segments.join("/");
  const method = request.method;

  const upstream = new URL(
    process.env.BACKEND_API_URL ?? "http://127.0.0.1:4000",
  );

  const destination = new URL(`/api/meta/${path}`, upstream);
  destination.search = request.nextUrl.search;

  try {
    const isGetOrHead = method === "GET" || method === "HEAD";
    const body = isGetOrHead ? undefined : await request.arrayBuffer();

    const headers = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);

    const sig = request.headers.get("x-hub-signature-256");
    if (sig) headers.set("x-hub-signature-256", sig);

    const userAgent = request.headers.get("user-agent");
    if (userAgent) headers.set("user-agent", userAgent);

    const response = await fetch(destination, {
      method,
      headers,
      body: body ? Buffer.from(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const responseBody = await response.arrayBuffer();
    const responseHeaders = new Headers();

    const resContentType = response.headers.get("content-type");
    if (resContentType) {
      responseHeaders.set("content-type", resContentType);
    }
    responseHeaders.set("cache-control", "no-store");

    return new Response(responseBody, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return new Response(
      JSON.stringify({ error: "Backend service temporarily unavailable" }),
      {
        status: 503,
        headers: {
          "content-type": "application/json",
          "cache-control": "no-store",
        },
      },
    );
  }
}

export const GET = forwardMetaRequest;
export const POST = forwardMetaRequest;
