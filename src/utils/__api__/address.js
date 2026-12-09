import { cache } from "react";

import { listUserAddresses } from "lib/addresses";
import { getSession } from "lib/auth/server";
import { getUserBySub } from "lib/auth/users";

const PAGE_SIZE = 5;

// The session subject is the only identifier trusted to scope addresses; the
// matching `users` document is passed along so legacy documents owned under the
// old `user.id` shape are still listed. The static demo list under
// src/__server__/__db__/address is no longer consulted.
async function currentContext() {
  const session = await getSession();

  if (!session) return null;

  const user = await getUserBySub(session.sub);

  return { sub: session.sub, user };
}

export const getAddressList = cache(async (page = 1) => {
  const context = await currentContext();

  if (!context) {
    return { addressList: [], totalAddresses: 0, totalPages: 0, page: 1 };
  }

  const addressList = await listUserAddresses(context.sub, context.user);
  const totalAddresses = addressList.length;
  const totalPages = Math.ceil(totalAddresses / PAGE_SIZE);

  // Clamp the requested page so a stale `?page=` after deleting addresses still
  // renders the last available page instead of an empty list.
  const currentPage = Math.min(
    Math.max(Math.trunc(Number(page)) || 1, 1),
    Math.max(totalPages, 1),
  );
  const currentAddressList = addressList.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return {
    addressList: currentAddressList,
    totalAddresses,
    totalPages,
    page: currentPage,
  };
});

export const getAddress = cache(async (id) => {
  if (!id) return null;

  const context = await currentContext();

  if (!context) return null;

  const addressList = await listUserAddresses(context.sub, context.user);

  return addressList.find((item) => item.id === String(id)) || null;
});

export const getIds = cache(async () => {
  const context = await currentContext();

  if (!context) return [];

  const addressList = await listUserAddresses(context.sub, context.user);

  return addressList.map((item) => ({ params: { id: item.id } }));
});

export default {
  getAddressList,
  getAddress,
  getIds
};
