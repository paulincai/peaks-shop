"use client";

import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableContainer from "@mui/material/TableContainer";

// GLOBAL CUSTOM COMPONENTS
import OverlayScrollbar from "components/overlay-scrollbar";
import {
  TableHeader,
  TablePagination,
  TableNoData,
} from "components/data-table";

// GLOBAL CUSTOM HOOK
import useMuiTable from "hooks/useMuiTable";

// LOCAL CUSTOM COMPONENT
import ReviewRow from "../review-row";
import PageWrapper from "../../page-wrapper";

const tableHeading = [
  { id: "product", label: "Product", align: "left" },
  { id: "customer", label: "Customer", align: "left" },
  { id: "rating", label: "Rating", align: "left" },
  { id: "comment", label: "Review", align: "left" },
  { id: "status", label: "Status", align: "left" },
];

export default function ProductReviewsPageView({ reviews = [] }) {
  const rows = reviews.map((review) => ({
    id: review.id,
    product: review.product?.title || "Product",
    productImage: review.product?.image || "",
    customer: review.customerName || "Customer",
    rating: Number(review.rating) || 0,
    comment: review.comment || "",
    status: review.status || "pending",
  }));

  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort,
  } = useMuiTable({
    listData: rows,
    defaultSort: "product",
  });

  return (
    <PageWrapper title="Product Reviews">
      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{ minWidth: 1000 }}>
            <Table>
              <TableHeader
                order={order}
                orderBy={orderBy}
                heading={tableHeading}
                onRequestSort={handleRequestSort}
              />

              <TableBody>
                {filteredList.length > 0 ? (
                  filteredList.map((review) => (
                    <ReviewRow review={review} key={review.id} />
                  ))
                ) : (
                  <TableNoData colSpan={tableHeading.length} />
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </OverlayScrollbar>

        <Stack alignItems="center" my={4}>
          <TablePagination
            onChange={handleChangePage}
            count={Math.ceil(rows.length / rowsPerPage)}
          />
        </Stack>
      </Card>
    </PageWrapper>
  );
}
