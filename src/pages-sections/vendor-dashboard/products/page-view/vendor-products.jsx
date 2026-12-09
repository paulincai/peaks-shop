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

// CUSTOM UTILS
import { totalStock } from "lib/products/availability";

// LOCAL CUSTOM COMPONENT
import VendorProductRow from "../vendor-product-row";
import SearchArea from "../../search-box";
import PageWrapper from "../../page-wrapper";

// TABLE HEADING DATA LIST
const tableHeading = [
  { id: "name", label: "Name", align: "left" },
  { id: "category", label: "Category", align: "left" },
  { id: "price", label: "Price", align: "left" },
  { id: "stock", label: "Stock", align: "left" },
  { id: "published", label: "Published", align: "left" },
  { id: "action", label: "Action", align: "center" },
];

export default function VendorProductsPageView({ shopSlug, products = [] }) {
  // useMuiTable sorts on the raw row key, so give each row scalar `category`
  // and `stock` values to sort by while keeping the original fields for display.
  const rows = products.map((product) => ({
    ...product,
    category: (product.categories || []).join(", "),
    stock: totalStock(product),
  }));

  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort,
  } = useMuiTable({ listData: rows });

  const pageCount = Math.ceil(products.length / rowsPerPage);

  return (
    <PageWrapper title="Products">
      <SearchArea
        buttonText="Add Product"
        url={`/vendor/${shopSlug}/products/create`}
        searchPlaceholder="Search Product..."
      />

      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{ minWidth: 900 }}>
            <Table>
              <TableHeader
                order={order}
                orderBy={orderBy}
                heading={tableHeading}
                onRequestSort={handleRequestSort}
              />

              <TableBody>
                {filteredList.length > 0 ? (
                  filteredList.map((product) => (
                    <VendorProductRow
                      key={product.id}
                      product={product}
                      shopSlug={shopSlug}
                    />
                  ))
                ) : (
                  <TableNoData colSpan={tableHeading.length} />
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </OverlayScrollbar>

        {pageCount > 1 && (
          <Stack alignItems="center" my={4}>
            <TablePagination onChange={handleChangePage} count={pageCount} />
          </Stack>
        )}
      </Card>
    </PageWrapper>
  );
}
