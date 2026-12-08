import { cache } from "react";

import { getSession } from "lib/auth/server";
import connectDB from "lib/mongodb";
import Ticket from "models/Ticket.model";

const PAGE_SIZE = 5;

// Ticket components key rows by `id`, so fall back to the Mongo `_id` when a
// document has no legacy `id` field.
function toTicket(doc) {
  const { _id, ...rest } = doc;
  return { ...rest, id: rest.id || String(_id) };
}

// Support tickets are read from the database only, scoped to the signed-in
// user so one account cannot list or open another user's tickets. The static
// demo list under src/__server__/__db__/ticket is no longer consulted. Real
// tickets store the owner under `user.sub`; `user.id` is kept as a fallback for
// documents written before the OIDC subject was recorded.
async function ownerFilter() {
  const session = await getSession();
  const sub = session?.sub;
  if (!sub) return null;
  return { $or: [{ "user.sub": sub }, { "user.id": sub }] };
}

export const getTicketList = cache(async (page = 1) => {
  const filter = await ownerFilter();
  if (!filter) return { tickets: [], totalTickets: 0, totalPages: 0 };

  await connectDB();

  const tickets = (await Ticket.find(filter).sort({ _id: -1 }).lean()).map(
    toTicket,
  );
  const totalPages = Math.ceil(tickets.length / PAGE_SIZE);

  return {
    tickets,
    totalTickets: tickets.length,
    totalPages,
  };
});

export const getTicket = cache(async (slug) => {
  const filter = await ownerFilter();
  if (!filter) return null;

  await connectDB();

  const doc = await Ticket.findOne({ slug, ...filter }).lean();
  if (!doc) return null;

  // The conversation is embedded on the ticket document; reading the shared
  // `messages` collection here would expose every user's messages.
  return { ...toTicket(doc), conversation: doc.conversation || [] };
});

export const getSlugs = cache(async () => {
  const filter = await ownerFilter();
  if (!filter) return [];

  await connectDB();

  const docs = await Ticket.find({ ...filter }, { slug: 1 }).lean();
  return docs
    .filter((doc) => doc.slug)
    .map((doc) => ({ params: { slug: doc.slug } }));
});

export default {
  getTicketList,
  getTicket,
  getSlugs,
};
