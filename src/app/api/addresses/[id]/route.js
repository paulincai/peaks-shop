import { NextResponse } from "next/server";

import { deleteUserAddress, updateUserAddress } from "lib/addresses";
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

export async function PUT(request, { params }) {
  const actor = await currentUser();

  if (!actor) return errorResponse("unauthenticated", 401);

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("invalid_request", 400);
  }

  const { id } = await params;

  try {
    const address = await updateUserAddress(actor.sub, actor.user, id, body);

    if (!address) return errorResponse("not_found", 404);

    return NextResponse.json({ address }, { headers: NO_STORE });
  } catch (error) {
    if (typeof error?.code === "string") return errorResponse(error.code, 400);

    console.error("[addresses] Failed to update address:", error);

    return errorResponse("update_failed", 500);
  }
}

export async function DELETE(_request, { params }) {
  const actor = await currentUser();

  if (!actor) return errorResponse("unauthenticated", 401);

  const { id } = await params;

  try {
    const deleted = await deleteUserAddress(actor.sub, actor.user, id);

    if (!deleted) return errorResponse("not_found", 404);

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("[addresses] Failed to delete address:", error);

    return errorResponse("delete_failed", 500);
  }
}
