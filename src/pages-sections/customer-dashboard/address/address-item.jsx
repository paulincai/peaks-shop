"use client";

import Link from "components/smart-link";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";

// LOCAL CUSTOM COMPONENT
import TableRow from "../table-row";

// CUSTOM DATA MODEL


// ==============================================================


// ==============================================================

export default function AddressListItem({
  address
}) {
  const {
    title,
    street,
    city,
    phone,
    id
  } = address;

  
// HANDLE ADDRESS DELETE
  const handleAddressDelete = id => {
    console.log(id);
  };
  return <Link href={`/address/${id}`}>
      <TableRow>
        <Typography noWrap variant="body1">
          {title}
        </Typography>

        <Typography noWrap variant="body1">
          {`${street}, ${city}`}
        </Typography>

        <Typography noWrap variant="body1">
          {phone}
        </Typography>

        <Typography noWrap variant="body1" sx={{
        color: "grey.600"
      }}>
          <IconButton>
            <Edit fontSize="small" color="inherit" />
          </IconButton>

          <IconButton onClick={e => {
          e.stopPropagation();
          handleAddressDelete(id);
        }}>
            <Delete fontSize="small" color="inherit" />
          </IconButton>
        </Typography>
      </TableRow>
    </Link>;
}