import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import FlexBetween from "components/flex-box/flex-between";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
import {
  CARD_FEE_RATE,
  SHIPPING_COST_PER_PACKAGE,
} from "lib/dashboard/profitability";

function deduction(value) {
  return Number(value) > 0 ? -Number(value) : 0;
}

function Line({ label, value, emphasis = false, color }) {
  return (
    <FlexBetween gap={2} sx={{ py: 0.75 }}>
      <Typography
        variant="body1"
        sx={{
          color: emphasis ? "text.primary" : "grey.600",
          fontWeight: emphasis ? 600 : 400,
          fontSize: 14,
        }}
      >
        {label}
      </Typography>

      <Typography
        variant="body1"
        sx={{
          color: color || (emphasis ? "text.primary" : "text.secondary"),
          fontWeight: emphasis ? 600 : 500,
          fontSize: 14,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </Typography>
    </FlexBetween>
  );
}

const EMPTY = {
  gross: 0,
  vat: 0,
  netRevenue: 0,
  cardFees: 0,
  shipping: 0,
  profit: 0,
  margin: 0,
  vatRate: 0,
  cardFeeRate: CARD_FEE_RATE,
  shippingPerPackage: SHIPPING_COST_PER_PACKAGE,
};

export default function Profitability({ data }) {
  const values = { ...EMPTY, ...(data || {}) };
  const margin = Number(values.margin) || 0;
  const profitable = Number(values.profit) >= 0;

  return (
    <Card sx={{ p: 3, height: "100%" }}>
      <FlexBetween mb={1}>
        <Typography variant="h5">Profitability</Typography>

        <Typography variant="body2" sx={{ color: "grey.500" }}>
          This month
        </Typography>
      </FlexBetween>

      <Typography variant="body2" sx={{ color: "grey.500", mb: 2 }}>
        After VAT, card fees and shipping.
      </Typography>

      <Line
        label={`Gross sales (incl. ${values.vatRate}% VAT)`}
        value={currency(values.gross)}
      />
      <Line
        label={`VAT (${values.vatRate}%)`}
        value={currency(deduction(values.vat))}
      />
      <Line
        label="Net revenue (ex-VAT)"
        value={currency(values.netRevenue)}
        emphasis
      />
      <Line
        label={`Card fees (${(values.cardFeeRate * 100).toFixed(0)}%)`}
        value={currency(deduction(values.cardFees))}
      />
      <Line
        label={`Shipping (AED ${values.shippingPerPackage}/package)`}
        value={currency(deduction(values.shipping))}
      />

      <Divider sx={{ my: 1.5 }} />

      <Line
        label="Net profit"
        value={currency(values.profit)}
        emphasis
        color={profitable ? "success.main" : "error.main"}
      />

      <Box mt={2}>
        <Chip
          size="small"
          color={profitable ? "success" : "error"}
          label={`Net margin ${(margin * 100).toFixed(1)}%`}
        />
      </Box>

      <Typography
        variant="body2"
        sx={{ color: "grey.500", mt: 2, fontSize: 12 }}
      >
        Product cost (COGS) is not tracked yet, so profit is contribution after
        the costs above.
      </Typography>
    </Card>
  );
}
