import { NextResponse } from "next/server";

import { USER_ROLES, USER_TYPES } from "lib/auth/roles";
import { getCurrentUser } from "lib/auth/server";
import { setUserRole } from "lib/auth/users";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request) {
  const actor = await getCurrentUser();

  if (!actor || actor.userType !== USER_TYPES.PLATFORM_ADMIN) {
    return NextResponse.json(
      { error: "forbidden" },
      { status: 403, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => null);
  const sub = typeof body?.sub === "string" ? body.sub : null;
  const role = typeof body?.role === "string" ? body.role : null;

  if (!sub || !USER_ROLES.includes(role)) {
    return NextResponse.json(
      { error: "invalid_request" },
      { status: 400, headers: NO_STORE },
    );
  }

  const user = await setUserRole(sub, role);

  if (!user) {
    return NextResponse.json(
      { error: "not_found" },
      { status: 404, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    { sub: user.sub, role: user.role },
    { headers: NO_STORE },
  );
}
