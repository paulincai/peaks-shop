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
import CategoryRow from "../category-row";
import SearchArea from "../../search-box";
import PageWrapper from "../../page-wrapper";

// TABLE HEAD COLUMN DATA
import { tableHeading } from "../table-heading";

// =============================================================================


// =============================================================================

const VendorCategoriesPageView = ({
  shopSlug,
  categories = []
}) => {
  // RESHAPE THE CATEGORY LIST BASED TABLE HEAD CELL ID
  const filteredCategories = categories.map(item => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    image: item.image,
    featured: item.featured,
    level: item.parent ? 2 : 1
  }));
  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort
  } = useMuiTable({
    listData: filteredCategories
  });
  const pageCount = Math.ceil(categories.length / rowsPerPage);
  return <PageWrapper title="Product Categories">
      <SearchArea buttonText="Add Category" url={`/vendor/${shopSlug}/categories/create`} searchPlaceholder="Search Category..." />

      <Card>
        <OverlayScrollbar>
          <TableContainer sx={{
          minWidth: 900
        }}>
            <Table>
              <TableHeader order={order} orderBy={orderBy} heading={tableHeading} onRequestSort={handleRequestSort} />

              <TableBody>
                {filteredList.length > 0 ? filteredList.map(category => <CategoryRow key={category.id} category={category} apiBase="/api/categories" editPathBase={`/vendor/${shopSlug}/categories`} />) : <TableNoData colSpan={tableHeading.length} />}
              </TableBody>
            </Table>
          </TableContainer>
        </OverlayScrollbar>

        {pageCount > 1 && <Stack alignItems="center" my={4}>
            <TablePagination onChange={handleChangePage} count={pageCount} />
          </Stack>}
      </Card>
    </PageWrapper>;
};
export default VendorCategoriesPageView;
