import { cache } from "react";

import { getSession } from "lib/auth/server";
import { getUserBySub, toProfile } from "lib/auth/users";
import { USER_TYPES } from "lib/auth/roles";
import connectDB from "lib/mongodb";
import Order from "models/Order.model";

const ORDER_SUMMARY = [
  { key: "all", subtitle: "All Orders" },
  { key: "pending", subtitle: "Awaiting Payment" },
  { key: "paid", subtitle: "Paid" },
  { key: "canceled", subtitle: "Cancelled" },
];

const ROLE_LABELS = {
  [USER_TYPES.PLATFORM_ADMIN]: "Platform Admin",
  [USER_TYPES.VENDOR_ADMIN]: "Vendor Admin",
  [USER_TYPES.CUSTOMER]: "Customer",
};

// The signed-in user's profile, loaded from the `users` collection by the
// session subject. Returns null when there is no session or the user has not
// been provisioned in the database yet.
export const getUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;

  const user = await getUserBySub(session.sub);
  return toProfile(user);
});

export const getUserAnalytics = cache(async (sub) => {
  const empty = {
    balance: 0,
    type: "Customer",
    orderSummary: ORDER_SUMMARY.map(({ subtitle }) => ({
      title: "0",
      subtitle,
    })),
  };

  if (!sub) return empty;

  await connectDB();

  const grouped = await Order.aggregate([
    { $match: { "customer.sub": sub } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        amount: { $sum: "$amount" },
      },
    },
  ]);

  const counts = { all: 0, pending: 0, paid: 0, canceled: 0 };
  let paidAmount = 0;

  for (const row of grouped) {
    if (row._id in counts) counts[row._id] += row.count;
    counts.all += row.count;
    if (row._id === "paid") paidAmount += row.amount || 0;
  }

  const user = await getUserBySub(sub);

  return {
    balance: paidAmount / 100,
    type: ROLE_LABELS[user?.role] || "Customer",
    orderSummary: ORDER_SUMMARY.map(({ key, subtitle }) => ({
      title: String(counts[key] ?? 0),
      subtitle,
    })),
  };
});

export default {
  getUser,
  getUserAnalytics,
};
