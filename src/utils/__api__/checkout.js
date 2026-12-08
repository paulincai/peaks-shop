import { cache } from "react";

import { listUserAddresses } from "lib/addresses";
import { getSession } from "lib/auth/server";
import { getUserBySub, toProfile } from "lib/auth/users";

// The signed-in shopper's profile, loaded from the `users` collection. Returns
// null for guests so the page can still render the cart and prompt for login
// before saving an address.
export const getCheckoutUser = cache(async () => {
  const session = await getSession();

  if (!session) return null;

  return toProfile(await getUserBySub(session.sub));
});

// Saved delivery addresses for the signed-in shopper, read from MongoDB and
// scoped to the session subject. Guests have none.
export const getAddresses = cache(async () => {
  const session = await getSession();

  if (!session) return [];

  const user = await getUserBySub(session.sub);

  return listUserAddresses(session.sub, user);
});
