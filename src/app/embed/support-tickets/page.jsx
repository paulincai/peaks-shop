import { TicketsPageView } from "pages-sections/customer-dashboard/support-tickets/page-view";

// API FUNCTIONS
import api from "utils/__api__/ticket";

export const metadata = {
  title: "Support Tickets"
};

export default async function SupportTickets({
  searchParams
}) {
  const {
    page
  } = await searchParams;
  const data = await api.getTicketList(+page || 1);
  if (!data || data.tickets.length === 0) {
    return <div>Data not found</div>;
  }
  return <TicketsPageView tickets={data.tickets} totalPages={data.totalPages} />;
}
