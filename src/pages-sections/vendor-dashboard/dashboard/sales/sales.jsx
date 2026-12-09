"use client";

import dynamic from "next/dynamic";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import { useTheme } from "@mui/material/styles";

// LOCAL CUSTOM COMPONENT
import Card2 from "./card-2";

// CHART OPTIONS
import * as options from "../chart-options";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

const ApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => <Skeleton animation="wave" height={100} width={120} />,
});

const EMPTY_SERIES = [];
const EMPTY_TOTALS = {
  gross: 0,
  profit: 0,
  transactions: 0,
  margin: 0,
  grossChange: "0%",
  profitChange: "0%",
  ordersChange: "0%",
};

function changeStatus(change, current) {
  const text = String(change || "").trim();

  // "New" has no sign to read, so fall back to the actual value (a new loss is
  // still a loss).
  if (text === "New") return Number(current) < 0 ? "down" : "up";

  return text.startsWith("-") ? "down" : "up";
}

export default function Sales({ data }) {
  const theme = useTheme();

  const sales = data?.sales || EMPTY_SERIES;
  const profit = data?.profit || EMPTY_SERIES;
  const orders = data?.orders || EMPTY_SERIES;
  const totals = { ...EMPTY_TOTALS, ...(data?.totals || {}) };

  const weeklySeries = [{ name: "Sales", data: sales }];
  const profitSeries = [{ name: "Profit", data: profit }];
  const orderSeries = [{ name: "Orders", data: orders }];
  const marginPercent = (Number(totals.margin) || 0) * 100;
  // The radial gauge cannot render a negative arc, but the label must still
  // show a loss honestly.
  const radialMargin = Math.max(0, Math.min(100, marginPercent));

  return (
    <div>
      <Grid container spacing={3}>
        {/* WEEKLY SALE CHART */}
        <Grid
          size={{
            lg: 3,
            md: 6,
            xs: 12,
          }}
        >
          <Card2
            title="Weekly Sales"
            percentage={totals.grossChange}
            status={changeStatus(totals.grossChange, totals.gross)}
            amount={currency(totals.gross, 0)}
          >
            <ApexChart
              type="bar"
              width={150}
              height={130}
              series={weeklySeries}
              options={options.weeklyChartOptions(theme)}
            />
          </Card2>
        </Grid>

        {/* WEEKLY PROFIT CHART */}
        <Grid
          size={{
            lg: 3,
            md: 6,
            xs: 12,
          }}
        >
          <Card2
            title="Weekly Profit"
            percentage={totals.profitChange}
            status={changeStatus(totals.profitChange, totals.profit)}
            amount={currency(totals.profit, 0)}
          >
            <ApexChart
              type="area"
              width={150}
              height={130}
              series={profitSeries}
              options={options.totalOrderChartOptions(theme)}
            />
          </Card2>
        </Grid>

        {/* TOTAL ORDERS CHART */}
        <Grid
          size={{
            lg: 3,
            md: 6,
            xs: 12,
          }}
        >
          <Card2
            title="Total Orders"
            percentage={totals.ordersChange}
            status={changeStatus(totals.ordersChange, totals.transactions)}
            amount={totals.transactions}
          >
            <ApexChart
              type="area"
              width={150}
              height={130}
              series={orderSeries}
              options={options.totalOrderChartOptions(theme)}
            />
          </Card2>
        </Grid>

        {/* PROFIT MARGIN CHART */}
        <Grid
          size={{
            lg: 3,
            md: 6,
            xs: 12,
          }}
        >
          <Card2
            title="Profit Margin"
            percentage="after costs"
            amount={`${marginPercent.toFixed(1)}%`}
          >
            <ApexChart
              height={300}
              width={140}
              type="radialBar"
              series={[radialMargin]}
              options={options.productShareChartOptions(theme)}
            />
          </Card2>
        </Grid>
      </Grid>
    </div>
  );
}
