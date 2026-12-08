"use client";

import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableContainer from "@mui/material/TableContainer";

// GLOBAL CUSTOM COMPONENTS
import SearchInput from "components/SearchInput";
import OverlayScrollbar from "components/overlay-scrollbar";
import { TableHeader, TablePagination, TableNoData } from "components/data-table";

// GLOBAL CUSTOM HOOK
import useMuiTable from "hooks/useMuiTable";

// LOCAL CUSTOM COMPONENTS
import TicketRow from "../ticket-row";
import { tableHeading } from "../table-heading";

// CUSTOM DATA MODEL


// =============================================================================


// =============================================================================

export default function SupportTicketsPageView({
  tickets
}) {
  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort
  } = useMuiTable({
    listData: tickets,
    defaultSort: "date"
  });
  const pageCount = Math.ceil(tickets.length / rowsPerPage);
  return <div className="pt-2 pb-2">
      <SearchInput placeholder="Search Ticket.." sx={{
      mb: 4
    }} />

      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{
          minWidth: 800
        }}>
            <Table>
              <TableHeader order={order} orderBy={orderBy} heading={tableHeading} onRequestSort={handleRequestSort} />

              <TableBody>
                {filteredList.length > 0 ? filteredList.map((ticket, index) => <TicketRow ticket={ticket} key={index} />) : <TableNoData colSpan={tableHeading.length} />}
              </TableBody>
            </Table>
          </TableContainer>
        </OverlayScrollbar>

        {pageCount > 1 && <Stack alignItems="center" my={4}>
            <TablePagination onChange={handleChangePage} count={pageCount} />
          </Stack>}
      </Card>
    </div>;
}