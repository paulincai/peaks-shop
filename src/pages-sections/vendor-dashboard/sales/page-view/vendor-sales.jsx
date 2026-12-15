"use client";

import { useMemo } from "react";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import OverlayScrollbar from "components/overlay-scrollbar";
import {
  TableHeader,
  TableNoData,
  TablePagination,
} from "components/data-table";

// GLOBAL CUSTOM HOOK
import useMuiTable from "hooks/useMuiTable";

// CUSTOM UTILS
import { currency } from "lib";

// LOCAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";

const tableHeading = [
  { id: "createdAt", label: "Date", align: "left" },
  { id: "number", label: "Sale", align: "left" },
  { id: "items", label: "Items", align: "left" },
  { id: "chargeMethod", label: "Method", align: "left" },
  { id: "status", label: "Status", align: "left" },
  { id: "note", label: "Note", align: "left" },
  { id: "amount", label: "Total", align: "right" },
];

const METHOD_LABELS = {
  cash: "Cash",
  card: "Card",
  other: "Other",
  giveaway: "Giveaway",
};

const STATUS_COLORS = {
  paid: "success",
  recorded: "info",
  pending: "warning",
  canceled: "error",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function itemLabel(items = []) {
  return items
    .map((item) => {
      const qty = Number(item.qty) || 0;

      return qty > 1 ? `${item.title} ×${qty}` : item.title;
    })
    .filter(Boolean)
    .join(", ");
}

export default function VendorSalesPageView({ sales = [] }) {
  // Give the table scalar sort keys. `items` becomes the total quantity so the
  // column sorts numerically while the text list stays in `itemLabel`.
  const rows = useMemo(
    () =>
      sales.map((sale) => ({
        ...sale,
        itemLabel: itemLabel(sale.items),
        items: (sale.items || []).reduce(
          (count, item) => count + (Number(item.qty) || 0),
          0,
        ),
      })),
    [sales],
  );

  const {
    order,
    orderBy,
    rowsPerPage,
    filteredList,
    handleChangePage,
    handleRequestSort,
  } = useMuiTable({
    listData: rows,
    defaultSort: "createdAt",
    defaultOrder: "desc",
  });

  const pageCount = Math.ceil(rows.length / rowsPerPage);

  return (
    <PageWrapper title="Sales">
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        In-person sales and recorded giveaways from the Point of Sale.
      </Typography>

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
                  filteredList.map((sale) => (
                    <TableRow key={sale.id} hover>
                      <TableCell align="left">
                        {formatDate(sale.createdAt)}
                      </TableCell>

                      <TableCell align="left">#{sale.number}</TableCell>

                      <TableCell align="left">
                        <Typography
                          variant="body2"
                          noWrap
                          title={sale.itemLabel}
                          sx={{ maxWidth: 220 }}
                        >
                          {sale.itemLabel || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell align="left">
                        {METHOD_LABELS[sale.chargeMethod] || sale.chargeMethod}
                      </TableCell>

                      <TableCell align="left">
                        <Chip
                          size="small"
                          variant="outlined"
                          color={STATUS_COLORS[sale.status] || "default"}
                          label={sale.status}
                        />
                      </TableCell>

                      <TableCell align="left">
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          noWrap
                          title={sale.note}
                          sx={{ maxWidth: 220 }}
                        >
                          {sale.note || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Box>
                          <Typography variant="body2" component="span">
                            {sale.channel === "giveaway"
                              ? "Free"
                              : currency(sale.amount / 100)}
                          </Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableNoData
                    colSpan={tableHeading.length}
                    message="No sales recorded yet."
                  />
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
