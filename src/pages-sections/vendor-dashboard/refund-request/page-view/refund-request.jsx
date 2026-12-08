"use client";

import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableContainer from "@mui/material/TableContainer";

// GLOBAL CUSTOM COMPONENTS
import OverlayScrollbar from "components/overlay-scrollbar";
import { TableHeader, TablePagination, TableNoData } from "components/data-table";

// GLOBAL CUSTOM HOOK
import useMuiTable from "hooks/useMuiTable";

// LOCAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";
import RefundRequestRow from "../refund-request-row";

// TABLE HEAD COLUMN DATA
import { tableHeading } from "../table-heading";

// DATA TYPES


// =============================================================================


// =============================================================================

export default function RefundRequestPageView({
  requests
}) {
  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort
  } = useMuiTable({
    listData: requests
  });
  const pageCount = Math.ceil(requests.length / rowsPerPage);
  return <PageWrapper title="Refund Request">
      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{
          minWidth: 900
        }}>
            <Table>
              <TableHeader order={order} orderBy={orderBy} heading={tableHeading} onRequestSort={handleRequestSort} />

              <TableBody>
                {filteredList.length > 0 ? filteredList.map((request, index) => <RefundRequestRow request={request} key={index} />) : <TableNoData colSpan={tableHeading.length} />}
              </TableBody>
            </Table>
          </TableContainer>
        </OverlayScrollbar>

        {pageCount > 1 && <Stack alignItems="center" my={4}>
            <TablePagination onChange={handleChangePage} count={pageCount} />
          </Stack>}
      </Card>
    </PageWrapper>;
}
