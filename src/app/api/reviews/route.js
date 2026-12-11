import { NextResponse } from "next/server";

import { getCurrentUser } from "lib/auth/server";
import { submitProductReview } from "lib/product-reviews";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

// Storefront review submission. Identity and purchase verification are resolved
// server-side; the client only supplies the product, rating, and text.
export async function POST(request) {
  const user = await getCurrentUser().catch(() => null);

  if (!user) return json({ error: "unauthenticated" }, 401);

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return json({ error: "invalid_request" }, 400);
  }

  try {
    const result = await submitProductReview({
      productId: body.productId,
      rating: body.rating,
      title: body.title,
      comment: body.comment,
      user,
    });

    if (result.error) {
      return json({ error: result.error }, result.status || 400);
    }

    return json(result, 201);
  } catch (error) {
    console.error("[reviews] Failed to submit review:", error);

    return json({ error: "submit_failed" }, 500);
  }
}
