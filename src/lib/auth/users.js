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

  return User.findOneAndUpdate(
    { sub },
    {
      $set: { email: email || "", name: name || "", lastLoginAt: new Date() },
      $setOnInsert: { role: bootstrapRole({ sub, email }) },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
}

export async function setUserRole(sub, role) {
  if (!sub) throw new Error("setUserRole requires a sub");

  if (!USER_ROLES.includes(role)) {
    throw new Error(`Unknown role: ${role}`);
  }

  await connectDB();

  return User.findOneAndUpdate({ sub }, { $set: { role } }, { new: true });
}
