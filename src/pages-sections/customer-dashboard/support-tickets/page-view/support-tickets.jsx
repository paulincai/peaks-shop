import { Fragment } from "react";

// MUI
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";

// CUSTOM ICON COMPONENT
import CustomerService from "icons/CustomerService";

// GLOBAL CUSTOM COMPONENTS
import { NO_DATA_MESSAGE } from "components/data-table/no-data-message";

// LOCAL CUSTOM COMPONENTS
import TicketCard from "../ticket-card";
import Pagination from "../../pagination";
import DashboardHeader from "../../dashboard-header";

// CUSTOM DATA MODEL


// =============================================


// =============================================

export default function TicketsPageView({
  tickets,
  totalPages,
  page = 1
}) {
  return <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader title="Support Ticket" Icon={CustomerService} />

      {/* SUPPORT TICKET LIST AREA */}
      {tickets.length > 0 ? tickets.map(item => <TicketCard ticket={item} key={item.id} />) : <Card sx={{
      p: 4,
      textAlign: "center"
    }}>
          <Typography variant="body1" sx={{
        color: "grey.600"
      }}>
            {NO_DATA_MESSAGE}
          </Typography>
        </Card>}

      {/* PAGINATION AREA */}
      <Pagination count={totalPages} page={page} />
    </Fragment>;
}