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
import ReviewRow from "../review-row";
import PageWrapper from "../../page-wrapper";
import { tableHeading } from "../table-heading";

// CUSTOM DATA MODEL


// =============================================================================


// =============================================================================

export default function ReviewsPageView({
  reviews
}) {
  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort
  } = useMuiTable({
    listData: reviews
  });
  const pageCount = Math.ceil(reviews.length / rowsPerPage);
  return <PageWrapper title="Product Reviews">
      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{
          minWidth: 1000
        }}>
            <Table>
              <TableHeader order={order} orderBy={orderBy} heading={tableHeading} onRequestSort={handleRequestSort} />

              <TableBody>
                {filteredList.length > 0 ? filteredList.map((review, index) => <ReviewRow review={review} key={index} />) : <TableNoData colSpan={tableHeading.length} />}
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
