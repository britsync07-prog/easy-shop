import type { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> },
) {
  try {
    const { provider } = await context.params;
    if (!/^[a-zA-Z0-9 _-]{2,80}$/.test(provider))
      return Response.json(
        { code: "NOT_FOUND", message: "This webhook is not available." },
        { status: 404 },
      );
    const upstream = new URL(
      process.env.BACKEND_API_URL ?? "http://127.0.0.1:4000",
    );
    const shopId = request.headers.get("x-easy-shop-shop-id");
    const webhookSecret = request.headers.get("x-easy-shop-webhook-secret");
    const response = await fetch(
      new URL(
        `/api/delivery/webhooks/${encodeURIComponent(provider)}`,
        upstream,
      ),
      {
        method: "POST",
        headers: {
          "content-type":
            request.headers.get("content-type") ?? "application/json",
          ...(shopId ? { "x-easy-shop-shop-id": shopId } : {}),
          ...(webhookSecret
            ? { "x-easy-shop-webhook-secret": webhookSecret }
            : {}),
        },
        body: Buffer.from(await request.arrayBuffer()),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      },
    );
    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: {
        "content-type":
          response.headers.get("content-type") ?? "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Backend service temporarily unavailable" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
