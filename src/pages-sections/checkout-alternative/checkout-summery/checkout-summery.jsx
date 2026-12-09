"use client";

import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import FlexBetween from "components/flex-box/flex-between";

// GLOBAL CUSTOM HOOK
import useCart from "hooks/useCart";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
import { cartLineKey } from "lib/cart";
import {
  includedVatAmount,
  STORE_SETTING_DEFAULTS,
} from "lib/store-settings/shared";

export default function CheckoutSummary({
  vatRate = STORE_SETTING_DEFAULTS.vatRate,
  shippingCharge = STORE_SETTING_DEFAULTS.shippingCharge,
}) {
  const { state } = useCart();

  if (!state || !state.cart.length) {
    return (
      <div>
        <Typography variant="h6" sx={{ mb: 2, color: "secondary.900" }}>
          Your order
        </Typography>

        <Typography variant="body1" sx={{ color: "grey.600" }}>
          Your basket is empty.
        </Typography>
      </div>
    );
  }

  // The cart already stores the sale-aware unit price shown on the product
  // page, and every price is VAT inclusive, so the subtotal is simply the sum
  // of the live basket lines and VAT is extracted from it rather than added.
  const subtotal = state.cart.reduce(
    (total, item) => total + item.price * item.qty,
    0,
  );
  const shipping = Number(shippingCharge) || 0;
  const total = subtotal + shipping;
  const vat = includedVatAmount(total, vatRate);

  return (
    <div>
      <Typography
        variant="h6"
        sx={{
          mb: 2,
          color: "secondary.900",
        }}
      >
        Your order
      </Typography>

      {state.cart.map((item) => (
        <FlexBetween mb={1.5} key={cartLineKey(item)}>
          <p>
            {item.qty} x {item.title}
            {item.color || item.size
              ? ` (${[item.color, item.size ? `Size ${item.size}` : null]
                  .filter(Boolean)
                  .join(", ")})`
              : ""}
          </p>

          <p>{currency(item.price)}</p>
        </FlexBetween>
      ))}

      <Box component={Divider} borderColor="grey.300" my={3} />

      <ListItem title="Subtotal" value={subtotal} showZero />
      <ListItem title="Shipping" value={shipping} />
      <ListItem title={`VAT (${vatRate}%) included`} value={vat} showZero />
      <ListItem title="Discount" mb={3} />

      <Box component={Divider} borderColor="grey.300" mb={1} />

      <ListItem title="Total" value={total} color="inherit" showZero />

      <Typography
        variant="body2"
        sx={{ color: "grey.600", mt: 1.5, textAlign: "right" }}
      >
        All prices include {vatRate}% VAT.
      </Typography>
    </div>
  );
}

function ListItem({
  title,
  mb = 0.5,
  value = 0,
  color = "grey.600",
  showZero = false,
}) {
  return (
    <FlexBetween mb={mb}>
      <Typography
        variant="body1"
        sx={{
          color,
        }}
      >
        {title}:
      </Typography>

      <Typography variant="h6">
        {value || showZero ? currency(value) : "-"}
      </Typography>
    </FlexBetween>
  );
}
