"use client";

import Grid from "@mui/material/Grid";

// GLOBAL CUSTOM HOOK
import useCart from "hooks/useCart";

// CUSTOM UTILS
import { cartLineKey } from "lib/cart";

// LOCAL CUSTOM COMPONENTS
import CartItem from "../cart-item";
import CheckoutForm from "../checkout-form";
export default function CartPageView() {
  const { state } = useCart();
  return (
    <Grid container spacing={3}>
      {/* CART PRODUCT LIST */}
      <Grid
        size={{
          md: 8,
          xs: 12,
        }}
      >
        {state.cart.map((item) => (
          <CartItem key={cartLineKey(item)} item={item} />
        ))}
      </Grid>

      {/* CHECKOUT FORM */}
      <Grid
        size={{
          md: 4,
          xs: 12,
        }}
      >
        <CheckoutForm />
      </Grid>
    </Grid>
  );
}
