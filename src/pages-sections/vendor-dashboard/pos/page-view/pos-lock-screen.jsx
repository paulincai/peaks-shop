"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import LockOutlined from "@mui/icons-material/LockOutlined";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LoadingButton from "@mui/lab/LoadingButton";

import { POS_PIN_LENGTH } from "lib/store-settings/shared";

import PageWrapper from "../../page-wrapper";

const ERROR_MESSAGES = {
  invalid_pin: "Incorrect PIN. Try again.",
  invalid_pin_format: `Enter the ${POS_PIN_LENGTH}-digit PIN.`,
  pos_lock_unconfigured:
    "The POS lock has no PIN configured. Set one in Site Settings.",
  forbidden: "You do not have permission to unlock the POS.",
  unauthenticated: "Sign in again to unlock the POS.",
  unlock_failed: "The POS could not be unlocked. Please try again.",
};

export default function PosLockScreen({
  shopSlug,
  shopName,
  configured = true,
}) {
  const router = useRouter();

  const [pin, setPin] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePinChange = (event) => {
    setPin(event.target.value.replace(/\D/g, "").slice(0, POS_PIN_LENGTH));
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (pin.length !== POS_PIN_LENGTH) {
      setError(ERROR_MESSAGES.invalid_pin_format);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/pos/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopSlug, pin }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          ERROR_MESSAGES[payload?.error] ||
            "The POS could not be unlocked. Please try again.",
        );
        setPin("");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper title="Point of Sale">
      <Card
        sx={{
          mx: "auto",
          p: { xs: 2, sm: 4 },
          maxWidth: 440,
          textAlign: "center",
        }}
      >
        <LockOutlined color="info" sx={{ fontSize: 56 }} />

        <Typography variant="h4" sx={{ mt: 1 }}>
          POS locked
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {shopName
            ? `Enter the ${POS_PIN_LENGTH}-digit PIN to open ${shopName}.`
            : `Enter the ${POS_PIN_LENGTH}-digit PIN to open the Point of Sale.`}
        </Typography>

        {configured ? (
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
            <TextField
              autoFocus
              fullWidth
              type="password"
              label="POS PIN"
              value={pin}
              onChange={handlePinChange}
              autoComplete="off"
              slotProps={{
                htmlInput: {
                  inputMode: "numeric",
                  pattern: "[0-9]*",
                  maxLength: POS_PIN_LENGTH,
                  "aria-label": "POS PIN",
                },
              }}
            />

            {error ? (
              <Alert severity="error" sx={{ mt: 2 }} role="alert">
                {error}
              </Alert>
            ) : null}

            <LoadingButton
              fullWidth
              type="submit"
              color="info"
              variant="contained"
              loading={submitting}
              disabled={pin.length !== POS_PIN_LENGTH}
              sx={{ mt: 2 }}
            >
              Unlock POS
            </LoadingButton>
          </Box>
        ) : (
          <Stack spacing={2} sx={{ mt: 3 }}>
            <Alert severity="warning">
              POS lock is enabled but no PIN has been set, so the POS cannot be
              opened. Set a 4-digit PIN in Site Settings.
            </Alert>

            <Button
              component={Link}
              href={`/vendor/${shopSlug}/site-settings`}
              variant="contained"
              color="info"
            >
              Open Site Settings
            </Button>
          </Stack>
        )}
      </Card>
    </PageWrapper>
  );
}
