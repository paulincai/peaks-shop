"use client";

import Link from "next/link";

import CheckCircle from "@mui/icons-material/CheckCircleOutline";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { currency } from "lib";

const METHOD_LABELS = {
  cash: "Cash",
  card: "Card",
  other: "Other",
  giveaway: "Giveaway",
};

export default function SaleConfirmation({ shopSlug, sale, onReset }) {
  const email = sale.customerEmail;
  const isGiveaway =
    sale.channel === "giveaway" || sale.chargeMethod === "giveaway";

  return (
    <Card
      sx={{
        p: { xs: 2, sm: 4 },
        maxWidth: 520,
        mx: "auto",
        textAlign: "center",
      }}
    >
      <CheckCircle color="success" sx={{ fontSize: 56 }} />

      <Typography variant="h4" sx={{ mt: 1 }}>
        {isGiveaway ? "Giveaway recorded" : "Sale complete"}
      </Typography>

      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Sale #{sale.number}
      </Typography>

      <Typography variant="h3" sx={{ my: 2 }}>
        {isGiveaway ? "Free" : currency(sale.amount / 100)}
      </Typography>

      <Alert severity="success" icon={false} sx={{ mb: 2 }}>
        {METHOD_LABELS[sale.chargeMethod] || sale.chargeMethod}
        {email ? ` · receipt to ${email}` : ""}
      </Alert>

      <Stack
        divider={<Divider />}
        spacing={1}
        sx={{ textAlign: "left", mb: 3 }}
      >
        {sale.items.map((item, index) => (
          <Box
            key={`${item.productId}-${index}`}
            sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" noWrap>
                {item.title}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                {[item.color, item.size].filter(Boolean).join(" · ") || "—"} ×{" "}
                {item.qty}
              </Typography>
            </Box>

            <Typography variant="body2">
              {isGiveaway ? "Free" : currency(item.unitPrice * item.qty)}
            </Typography>
          </Box>
        ))}
      </Stack>

      {isGiveaway && sale.note ? (
        <Box sx={{ textAlign: "left", mb: 3 }}>
          <Typography variant="subtitle2">Giveaway note</Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ whiteSpace: "pre-wrap" }}
          >
            {sale.note}
          </Typography>
        </Box>
      ) : null}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button fullWidth variant="contained" color="info" onClick={onReset}>
          {isGiveaway ? "Record another" : "Charge another"}
        </Button>

        <Button
          fullWidth
          variant="outlined"
          component={Link}
          href={`/vendor/${shopSlug}/sales`}
        >
          View sales
        </Button>
      </Stack>
    </Card>
  );
}
