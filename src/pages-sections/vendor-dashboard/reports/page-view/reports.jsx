"use client";

import { useRouter } from "next/navigation";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";

const CHANNEL_LABELS = { online: "Online", pos: "In-person (POS)" };

function formatMoney(value, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Number(value) || 0);
}

function formatPercent(ratio) {
  return `${((Number(ratio) || 0) * 100).toFixed(1)}%`;
}

function percentChange(current, previous) {
  const now = Number(current) || 0;
  const before = Number(previous) || 0;
  if (before === 0) return now === 0 ? "0%" : "New";
  const change = ((now - before) / Math.abs(before)) * 100;
  return `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
}

function KpiCard({ title, subtitle, children }) {
  return (
    <Card sx={{ p: 3, flex: 1, minWidth: 280 }}>
      <Typography variant="h6" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      {children}
    </Card>
  );
}

function MetricRow({ label, value, hint }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2} sx={{ py: 0.5 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Box textAlign="right">
        <Typography variant="body2" fontWeight={600} fontFamily="monospace">
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

function TotalsTable({ rows, currency }) {
  return (
    <TableContainer>
      <Table size="small" sx={{ minWidth: 720 }}>
        <TableHead>
          <TableRow>
            <TableCell>Period</TableCell>
            <TableCell align="right">Gross sales</TableCell>
            <TableCell align="right">Discounts</TableCell>
            <TableCell align="right">Net revenue</TableCell>
            <TableCell align="right">VAT</TableCell>
            <TableCell align="right">Units</TableCell>
            <TableCell align="right">Transactions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={row.highlight ? 700 : 400}>
                  {row.label}
                </Typography>
              </TableCell>
              <TableCell align="right">{formatMoney(row.grossSales, currency)}</TableCell>
              <TableCell align="right">{formatMoney(row.discount, currency)}</TableCell>
              <TableCell align="right">{formatMoney(row.netRevenue, currency)}</TableCell>
              <TableCell align="right">{formatMoney(row.vat, currency)}</TableCell>
              <TableCell align="right">{formatNumber(row.units)}</TableCell>
              <TableCell align="right">{formatNumber(row.transactions)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function VendorReportsPageView({
  shopSlug,
  year,
  years,
  report,
  previousYear,
  currency,
}) {
  const router = useRouter();
  const currentMonth = report.currentMonth;
  const bestMonth =
    !currentMonth && report.months.some((month) => month.transactions > 0)
      ? [...report.months].sort((a, b) => b.grossSales - a.grossSales)[0]
      : null;
  const focusMonth = currentMonth || bestMonth;
  const isCurrentMonth = Boolean(currentMonth);
  const priorTotals = previousYear || null;
  const hasPriorData = Boolean(priorTotals && priorTotals.transactions > 0);

  return (
    <PageWrapper
      title="Reports"
      action={
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button component="a" href={`/vendor/${shopSlug}/sales`} variant="outlined" size="small">
            POS Sales
          </Button>
          <Button component="a" href={`/vendor/${shopSlug}/api-keys`} variant="outlined" size="small">
            API Keys
          </Button>
          <Button component="a" href={`/vendor/${shopSlug}/dashboard`} variant="outlined" size="small">
            Dashboard
          </Button>
        </Stack>
      }
    >
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        <Typography variant="body2" color="text.secondary">
          Sales across online orders and in-person POS sales, with list prices, discounts and
          VAT-exclusive net revenue. Business days use the Asia/Dubai timezone.
        </Typography>
        <TextField
          select
          size="small"
          label="Year"
          value={String(year)}
          onChange={(event) => router.push(`/vendor/${shopSlug}/reports?year=${event.target.value}`)}
          sx={{ minWidth: 120, ml: { sm: "auto" } }}
        >
          {years.map((option) => (
            <MenuItem key={option} value={String(option)}>
              {option}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }}>
        <KpiCard
          title={isCurrentMonth ? `This month · ${focusMonth?.label ?? ""}` : focusMonth ? `Best month · ${focusMonth.label}` : "This month"}
          subtitle={
            currentMonth
              ? `Compared with ${currentMonth.previousMonth?.label ?? "previous month"}`
              : "Selected year has no current month"
          }
        >
          {focusMonth ? (
            <>
              <MetricRow
                label="Gross sales"
                value={formatMoney(focusMonth.grossSales, currency)}
                hint={
                  isCurrentMonth && currentMonth?.previousMonth
                    ? `${percentChange(focusMonth.grossSales, currentMonth.previousMonth.grossSales)} vs previous month`
                    : undefined
                }
              />
              <MetricRow
                label="Net revenue (ex VAT)"
                value={formatMoney(focusMonth.netRevenue, currency)}
                hint={
                  isCurrentMonth && currentMonth?.previousMonth
                    ? `${percentChange(focusMonth.netRevenue, currentMonth.previousMonth.netRevenue)} vs previous month`
                    : undefined
                }
              />
              <MetricRow label="Discounts" value={formatMoney(focusMonth.discount, currency)} />
              <MetricRow label="Units" value={formatNumber(focusMonth.units)} />
              <MetricRow label="Transactions" value={formatNumber(focusMonth.transactions)} />
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No transactions recorded in {year}.
            </Typography>
          )}
        </KpiCard>

        <KpiCard
          title={`Total ${year}`}
          subtitle={
            report.yearToDate
              ? `Year to date through ${report.yearToDate.to}`
              : "Full selected year"
          }
        >
          <MetricRow
            label="Gross sales"
            value={formatMoney(report.totals.grossSales, currency)}
            hint={hasPriorData ? `${percentChange(report.totals.grossSales, priorTotals.grossSales)} vs ${year - 1}` : undefined}
          />
          <MetricRow
            label="Net revenue (ex VAT)"
            value={formatMoney(report.totals.netRevenue, currency)}
            hint={hasPriorData ? `${percentChange(report.totals.netRevenue, priorTotals.netRevenue)} vs ${year - 1}` : undefined}
          />
          <MetricRow
            label="Discounts"
            value={formatMoney(report.totals.discount, currency)}
            hint={`${formatPercent(report.totals.discountRate)} of list value`}
          />
          <MetricRow label="VAT" value={formatMoney(report.totals.vat, currency)} />
          <MetricRow label="Units" value={formatNumber(report.totals.units)} />
          <MetricRow label="Transactions" value={formatNumber(report.totals.transactions)} />
          <MetricRow label="Average order value" value={formatMoney(report.totals.averageOrderValue, currency)} />
        </KpiCard>
      </Stack>

      <Card sx={{ mb: 2 }}>
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h6">Month by month · {year}</Typography>
          <Typography variant="caption" color="text.secondary">
            All figures are gross of nothing but VAT is shown separately; net revenue excludes VAT.
          </Typography>
        </Box>
        <TotalsTable
          currency={currency}
          rows={report.months.map((month) => ({
            ...month,
            highlight: Boolean(currentMonth && month.key === currentMonth.key),
          }))}
        />
      </Card>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="h6">Channel split</Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Channel</TableCell>
                  <TableCell align="right">Gross sales</TableCell>
                  <TableCell align="right">Net revenue</TableCell>
                  <TableCell align="right">Units</TableCell>
                  <TableCell align="right">Transactions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.byChannel.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <Typography variant="body2" color="text.secondary">
                        No sales in this range.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  report.byChannel.map((row) => (
                    <TableRow key={row.channel} hover>
                      <TableCell>
                        <Chip size="small" label={CHANNEL_LABELS[row.channel] || row.channel} variant="outlined" />
                      </TableCell>
                      <TableCell align="right">{formatMoney(row.grossSales, currency)}</TableCell>
                      <TableCell align="right">{formatMoney(row.netRevenue, currency)}</TableCell>
                      <TableCell align="right">{formatNumber(row.units)}</TableCell>
                      <TableCell align="right">{formatNumber(row.transactions)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        <Card sx={{ flex: 1 }}>
          <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="h6">Top products</Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell align="right">Units</TableCell>
                  <TableCell align="right">Gross sales</TableCell>
                  <TableCell align="right">Discounts</TableCell>
                  <TableCell align="right">Net revenue</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.byProduct.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <Typography variant="body2" color="text.secondary">
                        No product sales in this range.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  report.byProduct.slice(0, 10).map((row) => (
                    <TableRow key={row.productId || row.title} hover>
                      <TableCell>
                        <Typography variant="body2">{row.title || "Untitled product"}</Typography>
                        {row.sku && (
                          <Typography variant="caption" color="text.secondary">
                            {row.sku}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">{formatNumber(row.units)}</TableCell>
                      <TableCell align="right">{formatMoney(row.grossSales, currency)}</TableCell>
                      <TableCell align="right">{formatMoney(row.discount, currency)}</TableCell>
                      <TableCell align="right">{formatMoney(row.netRevenue, currency)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Stack>
    </PageWrapper>
  );
}
