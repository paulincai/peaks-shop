"use client";

import dynamic from "next/dynamic";

// MUI
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";

// GLOBAL CUSTOM COMPONENTS
import FlexBetween from "components/flex-box/flex-between";

// CHART OPTIONS
import { analyticsChartOptions } from "./chart-options";

const ApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => <Skeleton animation="wave" height={300} />,
});

const DEFAULT_CATEGORIES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function Analytics({ data }) {
  const theme = useTheme();

  const categories = data?.categories || DEFAULT_CATEGORIES;
  const sales = data?.sales || Array(12).fill(0);
  const profit = data?.profit || Array(12).fill(0);

  const series = [
    { name: "Sales", data: sales },
    { name: "Profit", data: profit },
  ];

  return (
    <Card
      sx={{
        p: 3,
      }}
    >
      <FlexBetween>
        <Typography variant="h5">Sales &amp; Profit</Typography>

        <Typography variant="body2" sx={{ color: "grey.600" }}>
          This year
        </Typography>
      </FlexBetween>

      <ApexChart
        type="bar"
        height={300}
        series={series}
        options={analyticsChartOptions(theme, categories)}
      />
    </Card>
  );
}
