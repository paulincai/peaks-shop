import { NextResponse } from "next/server";

import { getCurrentUser } from "lib/auth/server";
import { USER_TYPES } from "lib/auth/roles";
import { getStoreSettings, updateStoreSettings } from "lib/store-settings";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function errorResponse(error, status) {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

function canManageSettings(user) {
  return (
    user?.userType === USER_TYPES.PLATFORM_ADMIN ||
    user?.userType === USER_TYPES.VENDOR_ADMIN
  );
}

export async function GET() {
  const settings = await getStoreSettings();

  return NextResponse.json({ settings }, { headers: NO_STORE });
}

export async function PUT(request) {
  const user = await getCurrentUser();

  if (!user) return errorResponse("unauthenticated", 401);
  if (!canManageSettings(user)) return errorResponse("forbidden", 403);

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return errorResponse("invalid_request", 400);
  }

  try {
    const settings = await updateStoreSettings(body);

    return NextResponse.json({ settings }, { headers: NO_STORE });
  } catch (error) {
    if (typeof error?.code === "string") {
      return errorResponse(error.code, 400);
    }

    console.error("[store-settings] Failed to update settings:", error);

    return errorResponse("update_failed", 500);
  }
}
