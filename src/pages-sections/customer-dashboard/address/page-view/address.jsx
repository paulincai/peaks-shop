import { Fragment } from "react";

// MUI
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Place from "@mui/icons-material/Place";

// LOCAL CUSTOM COMPONENT
import Pagination from "../../pagination";
import AddressListItem from "../address-item";
import DashboardHeader from "../../dashboard-header";

// =======================================================

// =======================================================

export default function AddressPageView({
  addressList,
  totalPages,
  page
}) {
  return <Fragment>
      {/* TITLE HEADER AREA */}
      <DashboardHeader Icon={Place} title="My Addresses" buttonText="Add New Address" href="/address/new" />

      {/* ALL ADDRESS LIST AREA */}
      {addressList.length > 0 ? addressList.map(address => <AddressListItem key={address.id} address={address} />) : <Card sx={{
      p: 4,
      textAlign: "center"
    }}>
          <Typography variant="body1" sx={{
        color: "grey.600"
      }}>
            No saved addresses yet. Add one to get started.
          </Typography>
        </Card>}

      {/* PAGINATION AREA */}
      <Pagination count={totalPages} page={page} />
    </Fragment>;
}
