"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import Link from "components/smart-link";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";

// LOCAL CUSTOM COMPONENT
import TableRow from "../table-row";

// ==============================================================

// ==============================================================

export default function AddressListItem({
  address
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const {
    name,
    title,
    street1,
    city,
    phone,
    id
  } = address;

  // HANDLE ADDRESS DELETE
  const handleAddressDelete = async () => {
    if (typeof window !== "undefined" && !window.confirm("Delete this address?")) return;

    setDeleting(true);

    try {
      const response = await fetch(`/api/addresses/${id}`, {
        method: "DELETE"
      });

      if (response.ok) router.refresh();
    } finally {
      setDeleting(false);
    }
  };
  return <Link href={`/address/${id}`}>
      <TableRow>
        <Typography noWrap variant="body1">
          {name || title}
        </Typography>

        <Typography noWrap variant="body1">
          {[street1, city].filter(Boolean).join(", ")}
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

          <IconButton disabled={deleting} onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          handleAddressDelete();
        }}>
            <Delete fontSize="small" color="inherit" />
          </IconButton>
        </Typography>
      </TableRow>
    </Link>;
}
