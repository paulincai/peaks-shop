import { notFound } from "next/navigation";
import { TicketDetailsPageView } from "pages-sections/customer-dashboard/support-tickets/page-view";

// API FUNCTIONS
import api from "utils/__api__/ticket";

export async function generateMetadata({
  params
}) {
  const {
    slug
  } = await params;
  const ticket = await api.getTicket(slug);
  return {
    title: ticket?.title || "Support Ticket"
  };
}

export default async function SupportTicketDetails({
  params
}) {
  const {
    slug
  } = await params;
  const ticket = await api.getTicket(slug);
  if (!ticket) notFound();
  return <TicketDetailsPageView ticket={ticket} />;
}
