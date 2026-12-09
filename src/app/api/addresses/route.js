import { NextResponse } from "next/server";

import { createUserAddress, listUserAddresses } from "lib/addresses";
import { getSession } from "lib/auth/server";
import { getUserBySub } from "lib/auth/users";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function errorResponse(error, status) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

async function currentUser() {
  const session = await getSession();

  if (!session) return null;

  const user = await getUserBySub(session.sub);

  return user ? { sub: session.sub, user } : null;
}

export async function GET() {
  const actor = await currentUser();

  if (!actor) return errorResponse("unauthenticated", 401);

  const addresses = await listUserAddresses(actor.sub, actor.user);

  return NextResponse.json({ addresses }, { headers: NO_STORE });
}

export async function POST(request) {
  const actor = await currentUser();

  if (!actor) return errorResponse("unauthenticated", 401);

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("invalid_request", 400);
  }

  try {
    const address = await createUserAddress(actor.sub, actor.user, body);
    return NextResponse.json({ address }, { headers: NO_STORE });
  } catch (error) {
    if (typeof error?.code === "string") return errorResponse(error.code, 400);

    console.error("[addresses] Failed to create address:", error);

    return errorResponse("create_failed", 500);
  }
}
