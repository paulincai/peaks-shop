import { Fragment } from "react";

// MUI
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import ShoppingBag from "@mui/icons-material/ShoppingBag";

// LOCAL CUSTOM COMPONENTS
import OrderRow from "../order-row";
import Pagination from "../../pagination";
import DashboardHeader from "../../dashboard-header";

// ====================================================

// ====================================================

export default function OrdersPageView({
  orders,
  totalPages,
  page
}) {
  return <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader Icon={ShoppingBag} title="My Orders" />

      {/* ORDER LIST AREA */}
      {orders.length > 0 ? orders.map(order => <OrderRow order={order} key={order.id} />) : <Card sx={{
      p: 4,
      textAlign: "center"
    }}>
          <Typography variant="body1" sx={{
        color: "grey.600"
      }}>
            You have not placed any orders yet.
          </Typography>
        </Card>}

      {/* ORDERS PAGINATION */}
      <Pagination count={totalPages} page={page} />
    </Fragment>;
}
