import Grid from "@mui/material/Grid";

// LOCAL CUSTOM COMPONENTS
import Sales from "../sales";
import Card1 from "../card-1";
import Analytics from "../analytics";
import WelcomeCard from "../welcome-card";
import Profitability from "../profitability";
import RecentPurchase from "../recent-purchase";
import StockOutProducts from "../stock-out-products";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

export default function DashboardPageView({ data }) {
  const {
    cards = [],
    today = { transactions: 0, gross: 0 },
    weekly,
    analytics,
    profitability,
    recentPurchases = [],
    stockOutProducts = [],
  } = data || {};

  return (
    <div className="pt-2 pb-2">
      <Grid container spacing={3}>
        {/* WELCOME CARD SECTION */}
        <Grid
          size={{
            md: 6,
            xs: 12,
          }}
        >
          <WelcomeCard
            primaryLabel="Today's Orders"
            primaryValue={today.transactions}
            secondaryLabel="Today's Total Sales"
            secondaryValue={currency(today.gross)}
          />
        </Grid>

        {/* ALL TRACKING CARDS */}
        <Grid
          container
          spacing={3}
          size={{
            md: 6,
            xs: 12,
          }}
        >
          {cards.map((item) => (
            <Grid
              size={{
                sm: 6,
                xs: 12,
              }}
              key={item.id}
            >
              <Card1
                title={item.title}
                color={item.color}
                amount1={item.amount1}
                amount2={item.amount2}
                money={item.money}
                percentage={item.percentage}
                status={item.status === "down" ? "down" : "up"}
              />
            </Grid>
          ))}
        </Grid>

        {/* SALES AREA */}
        <Grid size={12}>
          <Sales data={weekly} />
        </Grid>

        {/* MONTHLY SALES / PROFIT AND THE COST BREAKDOWN */}
        <Grid
          size={{
            md: 8,
            xs: 12,
          }}
        >
          <Analytics data={analytics} />
        </Grid>

        <Grid
          size={{
            md: 4,
            xs: 12,
          }}
        >
          <Profitability data={profitability} />
        </Grid>

        {/* RECENT PURCHASE AREA */}
        <Grid
          size={{
            md: 7,
            xs: 12,
          }}
        >
          <RecentPurchase dataList={recentPurchases} />
        </Grid>

        {/* STOCK OUT PRODUCTS */}
        <Grid
          size={{
            md: 5,
            xs: 12,
          }}
        >
          <StockOutProducts dataList={stockOutProducts} />
        </Grid>
      </Grid>
    </div>
  );
}
