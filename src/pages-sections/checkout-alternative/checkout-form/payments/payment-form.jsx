import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import { withMask } from "use-mask-input";

// MUI ICON COMPONENTS
import LockOutlined from "@mui/icons-material/LockOutlined";

// GLOBAL CUSTOM COMPONENTS
import { FlexBox } from "components/flex-box";
import { TextField } from "components/form-hook";

const ACCEPTED_CARDS = [
  { alt: "Visa", src: "/assets/images/payment-methods/Visa.svg" },
  { alt: "Mastercard", src: "/assets/images/payment-methods/Mastercard.svg" },
  { alt: "American Express", src: "/assets/images/payment-methods/Amex.svg" },
];

export default function PaymentForm() {
  return (
    <Box mb={3}>
      <Typography variant="body1">Enter Card Information</Typography>

      <Grid container spacing={2} mt={1.5}>
        <Grid
          size={{
            sm: 4,
            xs: 12,
          }}
        >
          <TextField
            fullWidth
            label="Name"
            size="medium"
            name="cardHolderName"
          />
        </Grid>

        <Grid
          size={{
            sm: 4,
            xs: 12,
          }}
        >
          <TextField
            fullWidth
            size="medium"
            label="Card No"
            name="cardNo"
            inputRef={withMask("9999 9999 9999 9999")}
          />
        </Grid>

        <Grid
          size={{
            sm: 2,
            xs: 6,
          }}
        >
          <TextField
            fullWidth
            label="Expiry"
            size="medium"
            name="cardExpiry"
            inputRef={withMask("99/9999")}
          />
        </Grid>

        <Grid
          size={{
            sm: 2,
            xs: 6,
          }}
        >
          <TextField
            fullWidth
            label="CVC"
            size="medium"
            name="cardCVC"
            inputRef={withMask("999")}
          />
        </Grid>

        <Grid size={12}>
          <FlexBox alignItems="center" gap={1.5} flexWrap="wrap" mt={1}>
            <Typography variant="body2" sx={{ color: "grey.600" }}>
              We accept
            </Typography>

            {ACCEPTED_CARDS.map((card) => (
              <Box
                component="img"
                key={card.alt}
                alt={card.alt}
                src={card.src}
                sx={{
                  height: 22,
                  width: "auto",
                  display: "block",
                }}
              />
            ))}
          </FlexBox>

          <FlexBox alignItems="flex-start" gap={1} mt={2}>
            <LockOutlined
              fontSize="small"
              sx={{ color: "grey.600", mt: 0.25 }}
            />

            <Typography variant="body2" sx={{ color: "grey.600" }}>
              Your payment details are encrypted and processed securely by
              Stripe. We never store your card information.
            </Typography>
          </FlexBox>
        </Grid>
      </Grid>
    </Box>
  );
}
