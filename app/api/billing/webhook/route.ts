import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const upstream = new URL(
      process.env.BACKEND_API_URL ?? "http://127.0.0.1:4000",
    );
    const signature = request.headers.get("stripe-signature");
    const response = await fetch(new URL("/api/billing/webhook", upstream), {
      method: "POST",
      headers: {
        "Content-Type":
          request.headers.get("content-type") ?? "application/json",
        ...(signature ? { "Stripe-Signature": signature } : {}),
      },
      body: Buffer.from(await request.arrayBuffer()),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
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
