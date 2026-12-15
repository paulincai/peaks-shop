"use client";

import Add from "@mui/icons-material/Add";
import Close from "@mui/icons-material/Close";
import Remove from "@mui/icons-material/Remove";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";

import { currency } from "lib";
import { MAX_NOTE_LENGTH } from "lib/sales/constants";
import { MINIMUM_PAYMENT_AMOUNT } from "lib/stripe/cart";

function lineKey(line) {
  return `${line.productId}::${line.color}::${line.size}`;
}

export default function CartPanel({
  cart,
  cartTotal,
  cartMinor,
  cartCount,
  chargeMethod,
  onChargeMethodChange,
  customerEmail,
  onCustomerEmailChange,
  giveawayNote,
  onGiveawayNoteChange,
  onChangeQty,
  onRemove,
  onCharge,
  submitting,
}) {
  const cardTooSmall = cartMinor < MINIMUM_PAYMENT_AMOUNT;
  const isGiveaway = chargeMethod === "giveaway";

  return (
    <Card sx={{ p: 2, position: { md: "sticky" }, top: { md: 16 } }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Cart ({cartCount})
      </Typography>

      {cart.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
          Tap a product to add it to the sale.
        </Typography>
      ) : (
        <Stack divider={<Divider />} spacing={1}>
          {cart.map((line) => (
            <Box
              key={lineKey(line)}
              sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap>
                  {line.title}
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  {[line.color, line.size].filter(Boolean).join(" · ") || "—"} ·{" "}
                  {currency(line.unitPrice)}
                </Typography>
              </Box>

              <IconButton
                size="small"
                aria-label="Decrease quantity"
                onClick={() => onChangeQty(line, -1)}
                disabled={line.qty <= 1}
              >
                <Remove fontSize="small" />
              </IconButton>

              <Typography sx={{ minWidth: 22, textAlign: "center" }}>
                {line.qty}
              </Typography>

              <IconButton
                size="small"
                aria-label="Increase quantity"
                onClick={() => onChangeQty(line, 1)}
                disabled={line.qty >= line.available}
              >
                <Add fontSize="small" />
              </IconButton>

              <IconButton
                size="small"
                aria-label="Remove item"
                onClick={() => onRemove(line)}
              >
                <Close fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </Stack>
      )}

      <Divider sx={{ my: 2 }} />

      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 2 }}
      >
        <Typography variant="subtitle1">Total</Typography>

        <Box sx={{ textAlign: "right" }}>
          <Typography variant="h6">
            {isGiveaway ? "Free" : currency(cartTotal)}
          </Typography>

          {isGiveaway ? (
            <Typography variant="caption" color="text.secondary">
              Retail value {currency(cartTotal)}
            </Typography>
          ) : null}
        </Box>
      </Stack>

      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        Payment method
      </Typography>

      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={chargeMethod}
        onChange={(_, value) => value && onChargeMethodChange(value)}
        sx={{ mb: 2 }}
      >
        <ToggleButton value="cash">Cash</ToggleButton>
        <ToggleButton value="card">Card</ToggleButton>
        <ToggleButton value="other">Other</ToggleButton>
        <ToggleButton value="giveaway">Giveaway</ToggleButton>
      </ToggleButtonGroup>

      {isGiveaway ? (
        <TextField
          fullWidth
          required
          multiline
          minRows={2}
          size="small"
          label="Giveaway note"
          placeholder="What happened to these items? e.g. Raffle prize at Dubai Marathon"
          value={giveawayNote}
          onChange={(event) => onGiveawayNoteChange(event.target.value)}
          slotProps={{ htmlInput: { maxLength: MAX_NOTE_LENGTH } }}
          helperText="Required. Stock is deducted and no revenue is recorded."
          sx={{ mb: 2 }}
        />
      ) : null}

      <TextField
        fullWidth
        size="small"
        type="email"
        label="Customer email (optional)"
        value={customerEmail}
        onChange={(event) => onCustomerEmailChange(event.target.value)}
        sx={{ mb: 2 }}
      />

      {chargeMethod === "card" && cardTooSmall ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Card payments require at least{" "}
          {currency(MINIMUM_PAYMENT_AMOUNT / 100)}.
        </Alert>
      ) : null}

      {isGiveaway ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Giveaways deduct stock, record no revenue, and appear in Sales with
          your note.
        </Alert>
      ) : null}

      <Button
        fullWidth
        size="large"
        variant="contained"
        color="info"
        loading={submitting}
        disabled={
          cart.length === 0 ||
          (chargeMethod === "card" && cardTooSmall) ||
          (isGiveaway && !giveawayNote.trim())
        }
        onClick={onCharge}
      >
        {isGiveaway ? "Record giveaway" : `Charge ${currency(cartTotal)}`}
      </Button>
    </Card>
  );
}
