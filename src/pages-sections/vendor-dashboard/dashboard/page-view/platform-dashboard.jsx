import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import { FlexBetween, FlexBox } from "components/flex-box";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

// LOCAL CUSTOM COMPONENTS
import RecentPurchase from "../recent-purchase";
import WelcomeCard from "../welcome-card";

// API FUNCTIONS
import api from "utils/__api__/dashboard";

const payoutStatusColor = {
  Accepted: "success.main",
  Rejected: "error.main",
  Processing: "warning.main",
};

function MetricCard({ label, value, helper }) {
  return (
    <Card
      sx={{
        p: 3,
        height: "100%",
      }}
    >
      <Typography
        variant="h6"
        sx={{
          mb: 1,
          color: "grey.600",
        }}
      >
        {label}
      </Typography>

      <Typography variant="h3">{value}</Typography>

      <Typography
        variant="body1"
        sx={{
          mt: 1,
          color: "grey.500",
        }}
      >
        {helper}
      </Typography>
    </Card>
  );
}

export default async function PlatformDashboardPageView() {
  const summary = await api.getPlatformSummary();

  const metrics = [
    {
      label: "Total Sellers",
      value: summary.totalSellers,
      helper: `${summary.activeProducts} of ${summary.totalProducts} products live`,
    },
    {
      label: "Gross Sales",
      value: currency(summary.grossSales),
      helper: (
        <>
          {currency(summary.commissionEarned)} platform commission
        </>
      ),
    },
    {
      label: "Customers",
      value: summary.totalCustomers,
      helper: "Registered shoppers",
    },
    {
      label: "Pending Payouts",
      value: summary.pendingPayouts,
      helper: "Awaiting admin review",
    },
  ];

  return (
    <div className="pt-2 pb-2">
      <Grid container spacing={3}>
        <Grid size={12}>
          <WelcomeCard
            title="Platform Overview"
            subtitle="Here's what's happening across your marketplace today."
            primaryLabel="Active sellers"
            primaryValue={summary.totalSellers}
            secondaryLabel="Marketplace gross sales"
            secondaryValue={currency(summary.grossSales)}
          />
        </Grid>

        {metrics.map((metric) => (
          <Grid
            key={metric.label}
            size={{
              sm: 6,
              lg: 3,
            }}
          >
            <MetricCard {...metric} />
          </Grid>
        ))}

        <Grid
          size={{
            md: 7,
            xs: 12,
          }}
        >
          <Card
            sx={{
              p: 3,
              height: "100%",
            }}
          >
            <FlexBetween mb={2}>
              <Typography variant="h5">Top Sellers</Typography>

              <Button
                size="small"
                color="info"
                variant="outlined"
                href="/admin/sellers"
              >
                Manage Sellers
              </Button>
            </FlexBetween>

            <Stack spacing={2}>
              {summary.topSellers.map((seller) => (
                <FlexBox key={seller.shopName} alignItems="center" gap={2}>
                  <Avatar src={seller.image} alt={seller.name} />

                  <Box flex={1} minWidth={0}>
                    <Typography variant="h6" noWrap>
                      {seller.shopName}
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        color: "grey.600",
                        fontSize: 13,
                      }}
                    >
                      {seller.name} · {seller.plan}
                    </Typography>
                  </Box>

                  <Typography variant="h6">
                    {currency(seller.balance)}
                  </Typography>
                </FlexBox>
              ))}
            </Stack>
          </Card>
        </Grid>

        <Grid
          size={{
            md: 5,
            xs: 12,
          }}
        >
          <Card
            sx={{
              p: 3,
              height: "100%",
            }}
          >
            <FlexBetween mb={2}>
              <Typography variant="h5">Payout Requests</Typography>

              <Button
                size="small"
                color="info"
                variant="outlined"
                href="/admin/payout-requests"
              >
                View All
              </Button>
            </FlexBetween>

            <Stack spacing={2}>
              {summary.recentPayouts.map((payout, index) => (
                <FlexBetween key={`${payout.shopName}-${index}`} gap={2}>
                  <Box minWidth={0}>
                    <Typography variant="h6" noWrap>
                      {payout.shopName}
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        color: "grey.600",
                        fontSize: 13,
                      }}
                    >
                      {payout.seller}
                    </Typography>
                  </Box>

                  <Box textAlign="right">
                    <Typography variant="h6">
                      {currency(payout.amount)}
                    </Typography>

                    <Typography
                      variant="body1"
                      sx={{
                        color: payoutStatusColor[payout.status] || "grey.600",
                        fontSize: 13,
                      }}
                    >
                      {payout.status}
                    </Typography>
                  </Box>
                </FlexBetween>
              ))}
            </Stack>
          </Card>
        </Grid>

        <Grid size={12}>
          <RecentPurchase />
        </Grid>
      </Grid>
    </div>
  );
}
