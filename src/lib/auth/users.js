import { USER_ROLES, USER_TYPES } from "lib/auth/roles";
import connectDB from "lib/mongodb";
import User from "models/User.model";

function envList(name) {
  return (process.env[name] || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function bootstrapRole({ sub, email }) {
  if (envList("TOURIEL_PLATFORM_ADMIN_SUBS").includes(sub)) {
    return USER_TYPES.PLATFORM_ADMIN;
  }

  const normalizedEmail = (email || "").toLowerCase();
  const emails = envList("TOURIEL_PLATFORM_ADMIN_EMAILS").map((value) =>
    value.toLowerCase(),
  );

  if (normalizedEmail && emails.includes(normalizedEmail)) {
    return USER_TYPES.PLATFORM_ADMIN;
  }

  return USER_TYPES.CUSTOMER;
}

export async function provisionUser({ sub, email, name }) {
  if (!sub) throw new Error("provisionUser requires a sub");

  await connectDB();

  const providerName = (name || "").trim();

  // `name` is user-editable on the profile page, so it is only seeded on insert;
  // re-provisioning from the identity provider must not overwrite an edit.
  const user = await User.findOneAndUpdate(
    { sub },
    {
      $set: { email: email || "", lastLoginAt: new Date() },
      $setOnInsert: { name: providerName, role: bootstrapRole({ sub, email }) },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  // Existing accounts provisioned before we requested the `profile` scope have an
  // empty name; fill it the first time the provider supplies one so the dashboard
  // greeting (and profile page) can use it. Never overwrite a name the user set.
  if (providerName && !user.name) {
    user.name = providerName;
    await user.save();
  }

  return user;
}

export async function setUserRole(sub, role) {
  if (!sub) throw new Error("setUserRole requires a sub");

  if (!USER_ROLES.includes(role)) {
    throw new Error(`Unknown role: ${role}`);
  }

  await connectDB();

  return User.findOneAndUpdate({ sub }, { $set: { role } }, { new: true });
}

// Single shape for the account profile across the profile page components so the
// DB document never leaks straight into the UI. `name` stays a full string
// (that is how it is provisioned from OIDC), and dates are normalized to ISO.
export function toProfile(user) {
  if (!user) return null;

  return {
    id: String(user._id || user.sub),
    sub: user.sub,
    email: user.email || "",
    name: user.name || "",
    role: user.role || USER_TYPES.CUSTOMER,
    phone: user.phone || "",
    country: user.country || "",
    city: user.city || "",
    avatar: user.avatar || "",
    cover: user.cover || "",
    dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString() : null,
    verified: Boolean(user.verified),
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt || null,
  };
}

export async function getUserBySub(sub, projection) {
  if (!sub) return null;

  await connectDB();

  return User.findOne({ sub }, projection).lean();
}

// Only the editable profile fields are accepted; `sub`, `email` and `role` are
// owned by the identity provider / admin flows and stay untouched here.
export async function updateUserProfile(
  sub,
  { name, phone, country, city, avatar, cover, dateOfBirth },
) {
  if (!sub) throw new Error("updateUserProfile requires a sub");

  const update = {};

  if (typeof name === "string") update.name = name.trim().slice(0, 120);
  if (typeof phone === "string") update.phone = phone.trim().slice(0, 40);
  if (typeof country === "string") update.country = country.trim().slice(0, 80);
  if (typeof city === "string") update.city = city.trim().slice(0, 120);
  if (typeof avatar === "string") update.avatar = avatar.trim().slice(0, 2048);
  if (typeof cover === "string") update.cover = cover.trim().slice(0, 2048);

  if (dateOfBirth !== undefined) {
    if (dateOfBirth === null || dateOfBirth === "") {
      update.dateOfBirth = null;
    } else {
      const parsed = new Date(dateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error("Invalid date of birth");
      }
      update.dateOfBirth = parsed;
    }
  }

  await connectDB();

  return User.findOneAndUpdate(
    { sub },
    { $set: update },
    { new: true, runValidators: true },
  ).lean();
}
