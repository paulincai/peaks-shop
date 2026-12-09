"use client";

import { useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import LoadingButton from "@mui/lab/LoadingButton";

import { currency } from "lib";
import { MINIMUM_PAYMENT_AMOUNT } from "lib/stripe/cart";

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const STRIPE_CURRENCY = (
  process.env.NEXT_PUBLIC_STRIPE_CURRENCY || "aed"
).toLowerCase();
const stripePromise = PUBLISHABLE_KEY ? loadStripe(PUBLISHABLE_KEY) : null;

const ERROR_MESSAGES = {
  insufficient_stock:
    "Some items went out of stock during payment. No charge was captured - update the cart and try again.",
  amount_mismatch: "The cart total changed. Review the cart and try again.",
  below_minimum: "The card total is below the minimum charge amount.",
  payment_not_ready: "The payment is not ready yet. Please try again.",
  payment_canceled: "This payment was canceled.",
  sale_canceled: "This sale was canceled. Start a new card payment to retry.",
  capture_failed:
    "The card could not be captured, so the sale was not completed and no charge was kept.",
  stripe_unavailable: "Card payments are not configured on this server.",
  intent_failed: "Unable to start the card payment. Please try again.",
  finalize_failed: "The sale could not be completed. Please try again.",
  pos_locked: "The POS is locked. Close this dialog and enter your PIN.",
  pos_lock_unconfigured:
    "The POS lock is not configured. Set a PIN in Site Settings.",
};

// Card entry for a POS sale using the deferred-intent Payment Element: submit
// the element, create a manual-capture intent on the server, confirm the card,
// then finalize (which secures stock, writes the Sale, and captures). This
// mirrors src/pages-sections/payment/payment-form.jsx but never redirects on
// success, because the vendor needs the on-screen confirmation.
//
// Tap to Pay is not available in a browser (Stripe only exposes it through its
// native iOS/Android/React Native SDKs), so this ships manual card entry. The
// finalize endpoint is the seam a future native or network-reader integration
// can reuse without changing the Sale model.
export default function CardPayment({
  shopSlug,
  items,
  total,
  amountMinor,
  customerEmail,
  onSuccess,
  onCancel,
}) {
  const amount = Math.max(amountMinor, MINIMUM_PAYMENT_AMOUNT);

  const options = useMemo(
    () => ({
      mode: "payment",
      amount,
      currency: STRIPE_CURRENCY,
      appearance: { theme: "stripe" },
    }),
    [amount],
  );

  return (
    <Dialog open onClose={onCancel} fullWidth maxWidth="xs">
      <DialogTitle>Card payment</DialogTitle>

      <DialogContent>
        {!stripePromise ? (
          <Alert severity="warning">
            Card payments are not configured. Set
            NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY to accept cards.
          </Alert>
        ) : (
          <Elements stripe={stripePromise} options={options}>
            <CheckoutForm
              shopSlug={shopSlug}
              items={items}
              total={total}
              customerEmail={customerEmail}
              onSuccess={onSuccess}
              onCancel={onCancel}
            />
          </Elements>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CheckoutForm({
  shopSlug,
  items,
  total,
  customerEmail,
  onSuccess,
  onCancel,
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handlePay = async () => {
    setError(null);

    if (!stripe || !elements) {
      setError("Payment is still loading. Please try again in a moment.");
      return;
    }

    setLoading(true);

    try {
      const { error: submitError } = await elements.submit();

      if (submitError) {
        setError(submitError.message || "Please check the card details.");
        return;
      }

      const email = customerEmail || undefined;

      const intentResponse = await fetch("/api/pos/card/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopSlug, items, customerEmail: email }),
      });
      const intentData = await intentResponse.json().catch(() => null);

      if (!intentResponse.ok || !intentData?.clientSecret) {
        setError(
          ERROR_MESSAGES[intentData?.error] ||
            "Unable to start the card payment.",
        );
        return;
      }

      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        clientSecret: intentData.clientSecret,
        confirmParams: { return_url: window.location.href },
        redirect: "if_required",
      });

      if (confirmError) {
        setError(confirmError.message || "The card payment failed.");
        return;
      }

      const finalizeResponse = await fetch("/api/pos/card/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug,
          paymentIntentId: intentData.paymentIntentId,
          items,
          customerEmail: email,
        }),
      });
      const finalizeData = await finalizeResponse.json().catch(() => null);

      if (!finalizeResponse.ok) {
        setError(
          ERROR_MESSAGES[finalizeData?.error] ||
            "The card was authorized but the sale could not be completed.",
        );
        return;
      }

      onSuccess(finalizeData.sale);
    } catch (requestError) {
      console.error("[pos] Card payment error:", requestError);
      setError("Something went wrong while processing the card.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <Typography variant="body2" color="text.secondary">
        Amount due: {currency(total)}
      </Typography>

      <PaymentElement options={{ layout: "tabs" }} />

      {error ? (
        <Alert severity="error" role="alert">
          {error}
        </Alert>
      ) : null}

      <Stack direction="row" spacing={2}>
        <Button
          fullWidth
          variant="outlined"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </Button>

        <LoadingButton
          fullWidth
          variant="contained"
          color="info"
          loading={loading}
          onClick={handlePay}
          disabled={!stripe}
        >
          Charge
        </LoadingButton>
      </Stack>
    </Stack>
  );
}
