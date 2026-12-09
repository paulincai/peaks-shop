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

const METHOD_LABELS = { cash: "Cash", card: "Card", other: "Other" };

export default function SaleConfirmation({ shopSlug, sale, onReset }) {
  const email = sale.customerEmail;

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
        Sale complete
      </Typography>

      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Sale #{sale.number}
      </Typography>

      <Typography variant="h3" sx={{ my: 2 }}>
        {currency(sale.amount / 100)}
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
              {currency(item.unitPrice * item.qty)}
            </Typography>
          </Box>
        ))}
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button fullWidth variant="contained" color="info" onClick={onReset}>
          Charge another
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
