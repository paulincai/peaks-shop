"use client";

import Link from "components/smart-link";
import { Fragment, useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

// GLOBAL CUSTOM CONTEXT
import { useEmbedHref, useEmbedNavigation } from "contexts/EmbedContext";

// MUI
import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import FlexBox from "components/flex-box/flex-box";

// GLOBAL CUSTOM HOOK
import useCart from "hooks/useCart";

// SHARED CHECKOUT CONSTANTS
import { MINIMUM_PAYMENT_AMOUNT } from "lib/stripe/cart";
import {
  consumePendingPurchase,
  stashPendingPurchase,
  trackPurchase,
} from "lib/analytics/events";

// LOCAL CUSTOM COMPONENTS
import FormLabel from "./form-label";

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = PUBLISHABLE_KEY ? loadStripe(PUBLISHABLE_KEY) : null;

const CHECKOUT_EMAIL_KEY = "peaks:checkout-email";

function readCheckoutEmail() {
  try {
    return window.sessionStorage.getItem(CHECKOUT_EMAIL_KEY) || "";
  } catch {
    return "";
  }
}

function clearCheckoutEmail() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_EMAIL_KEY);
  } catch {}
}

export default function PaymentForm() {
  const [paymentMethod, setPaymentMethod] = useState("credit-card");
  const { state } = useCart();

  const total = state.cart.reduce(
    (acc, item) => acc + item.price * item.qty,
    0,
  );

  const options = useMemo(
    () => ({
      mode: "payment",
      // Deferred intent creation: Elements needs the amount/currency up front
      // so it can render the available payment methods. Prices are in AED
      // (fils minor unit); Stripe's minimum for AED is 2.00 (200 fils).
      amount: Math.max(Math.round(total * 100), MINIMUM_PAYMENT_AMOUNT),
      currency: (
        process.env.NEXT_PUBLIC_STRIPE_CURRENCY || "aed"
      ).toLowerCase(),
      appearance: { theme: "stripe" },
    }),
    [total],
  );

  if (!stripePromise) {
    return (
      <Alert severity="warning">
        Stripe is not configured. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY to
        accept card payments.
      </Alert>
    );
  }

  return (
    <Elements stripe={stripePromise} options={options}>
      <PaymentMethods
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
      />
    </Elements>
  );
}

function PaymentMethods({ paymentMethod, setPaymentMethod }) {
  const { push } = useEmbedNavigation();
  const to = useEmbedHref();
  const stripe = useStripe();
  const elements = useElements();
  const { state } = useCart();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    // Only the card flow goes through Stripe.
    if (paymentMethod !== "credit-card") {
      push("/order-confirmation");
      return;
    }

    if (!stripe || !elements) {
      setError("Payment is still loading. Please try again in a moment.");
      return;
    }

    setLoading(true);

    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setError(submitError.message || "Please check your card details.");
        return;
      }

      const response = await fetch("/api/checkout/payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: readCheckoutEmail(),
          items: state.cart.map(({ id, title, price, qty, color, size }) => ({
            id,
            title,
            price,
            qty,
            color,
            size,
          })),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 409 && data.error === "insufficient_stock") {
        setError(
          "Some items are no longer available in the selected size. Please update your cart and try again.",
        );
        return;
      }

      if (!response.ok || !data.clientSecret) {
        setError(data.error || "Unable to initialize payment.");
        return;
      }

      stashPendingPurchase(state.cart);

      const { error: confirmError, paymentIntent } =
        await stripe.confirmPayment({
          elements,
          clientSecret: data.clientSecret,
          confirmParams: {
            return_url: `${window.location.origin}${to("/order-confirmation")}`,
          },
          redirect: "if_required",
        });

      if (confirmError) {
        setError(confirmError.message || "Payment failed. Please try again.");
        return;
      }

      if (paymentIntent?.status === "succeeded") {
        clearCheckoutEmail();
        const pending = consumePendingPurchase();
        if (pending) {
          trackPurchase({ ...pending, transactionId: paymentIntent.id });
        }
      }

      const query = paymentIntent?.id
        ? `?payment_intent=${paymentIntent.id}`
        : "";
      push(`/order-confirmation${query}`);
    } catch (requestError) {
      console.error("[checkout] Payment error:", requestError);
      setError("Something went wrong while processing your payment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card sx={{ padding: { sm: 3, xs: 2 }, mb: 4 }}>
        {/* CREDIT CARD OPTION */}
        <FormLabel
          name="credit-card"
          title="Pay with credit card"
          checked={paymentMethod === "credit-card"}
          handleChange={(e) => setPaymentMethod(e.target.name)}
        />

        {paymentMethod === "credit-card" && (
          <Fragment>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Your card details are handled securely by Stripe.
            </Typography>

            <PaymentElement id="payment-element" options={{ layout: "tabs" }} />
          </Fragment>
        )}

        <Divider sx={{ my: 3, mx: -4 }} />

        {/* PAYPAL CARD OPTION */}
        <FormLabel
          name="paypal"
          title="Pay with Paypal"
          checked={paymentMethod === "paypal"}
          handleChange={(e) => setPaymentMethod(e.target.name)}
        />

        {paymentMethod === "paypal" && (
          <FlexBox alignItems="center" gap={2} mt={1} mb={4}>
            <TextField
              fullWidth
              name="email"
              type="email"
              label="Paypal Email"
            />
            <Button variant="outlined" color="primary" type="button">
              Submit
            </Button>
          </FlexBox>
        )}

        <Divider sx={{ my: 3, mx: -4 }} />

        {/* CASH ON DELIVERY OPTION */}
        <FormLabel
          name="cod"
          title="Cash On Delivery"
          checked={paymentMethod === "cod"}
          handleChange={(e) => setPaymentMethod(e.target.name)}
        />

        {error && (
          <Alert severity="error" sx={{ mt: 3 }} role="alert">
            {error}
          </Alert>
        )}
      </Card>

      {/* BUTTONS SECTION */}
      <Stack direction="row" spacing={3}>
        <Button
          LinkComponent={Link}
          href="/checkout"
          variant="outlined"
          color="primary"
          type="button"
          fullWidth
        >
          Back to checkout
        </Button>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
          loading={loading}
          disabled={paymentMethod === "credit-card" && !stripe}
        >
          {paymentMethod === "credit-card" ? "Place Order" : "Review"}
        </Button>
      </Stack>
    </form>
  );
}
