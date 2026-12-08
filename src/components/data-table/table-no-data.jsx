import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";

import { NO_DATA_MESSAGE } from "./no-data-message";

// ==============================================================
// Shown inside a table body when the list has no rows, so an empty
// table communicates "there is nothing here" instead of rendering blank.
// ==============================================================

export default function TableNoData({
  colSpan,
  message = NO_DATA_MESSAGE
}) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        align="center"
        sx={{
          py: 6,
          color: "grey.600"
        }}
      >
        {message}
      </TableCell>
    </TableRow>
  );
}
