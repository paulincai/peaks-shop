import { NextResponse } from "next/server";

import { getSession } from "lib/auth/server";
import { getUserBySub, toProfile, updateUserProfile } from "lib/auth/users";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { error: "unauthenticated" },
      { status: 401, headers: NO_STORE },
    );
  }

  const user = await getUserBySub(session.sub);

  if (!user) {
    return NextResponse.json(
      { error: "not_found" },
      { status: 404, headers: NO_STORE },
    );
  }

  return NextResponse.json(toProfile(user), { headers: NO_STORE });
}

export async function PUT(request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json(
      { error: "unauthenticated" },
      { status: 401, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "invalid_request" },
      { status: 400, headers: NO_STORE },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : undefined;

  if (name !== undefined && !name) {
    return NextResponse.json(
      { error: "name_required" },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const updated = await updateUserProfile(session.sub, {
      name,
      phone: typeof body.phone === "string" ? body.phone : undefined,
      country: typeof body.country === "string" ? body.country : undefined,
      city: typeof body.city === "string" ? body.city : undefined,
      avatar: typeof body.avatar === "string" ? body.avatar : undefined,
      cover: typeof body.cover === "string" ? body.cover : undefined,
      dateOfBirth:
        body.dateOfBirth === undefined ? undefined : body.dateOfBirth,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "not_found" },
        { status: 404, headers: NO_STORE },
      );
    }

    return NextResponse.json(toProfile(updated), { headers: NO_STORE });
  } catch (error) {
    if (error?.message === "Invalid date of birth") {
      return NextResponse.json(
        { error: "invalid_date_of_birth" },
        { status: 400, headers: NO_STORE },
      );
    }

    console.error("[profile] Failed to update profile:", error);

    return NextResponse.json(
      { error: "update_failed" },
      { status: 500, headers: NO_STORE },
    );
  }
}
