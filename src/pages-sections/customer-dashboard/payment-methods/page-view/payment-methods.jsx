import { Fragment } from "react";

// MUI
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CreditCard from "@mui/icons-material/CreditCard";

// LOCAL CUSTOM COMPONENT
import ListCard from "../list-card";
import Pagination from "../../pagination";
import DashboardHeader from "../../dashboard-header";

// ==============================================================

// ==============================================================

export default function PaymentMethodsPageView({
  payments,
  totalPages,
  page
}) {
  return <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader Icon={CreditCard} title="Payment Methods" />

      {/* ALL PAYMENT LIST AREA */}
      {payments.length > 0 ? payments.map(item => <ListCard id={item.id} key={item.id} exp={item.exp} card_no={item.card_no} username={item.user} payment_method={item.payment_method} />) : <Card sx={{
      p: 4,
      textAlign: "center"
    }}>
          <Typography variant="body1" sx={{
        color: "grey.600"
      }}>
            You have not saved any payment methods.
          </Typography>
        </Card>}

      {/* PAGINATION AREA */}
      <Pagination count={totalPages} page={page} />
    </Fragment>;
}
