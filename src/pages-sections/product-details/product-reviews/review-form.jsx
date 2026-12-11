"use client";

import { useState } from "react";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

const RATING_LABELS = {
  1: "Not for me",
  2: "Could be better",
  3: "Solid",
  4: "Really good",
  5: "Perfect",
};

export default function ReviewForm({
  productId,
  initialReview = null,
  verifiedPurchase = false,
  onSubmitted,
  onCancel,
}) {
  const [rating, setRating] = useState(Number(initialReview?.rating) || 0);
  const [title, setTitle] = useState(initialReview?.title || "");
  const [comment, setComment] = useState(initialReview?.comment || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = rating > 0 && comment.trim().length >= 3 && !busy;

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          title,
          comment,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const messages = {
          unauthenticated: "Please sign in again to review this product.",
          already_reviewed: "You have already reviewed this product.",
          rating_invalid: "Choose a rating from 1 to 5 stars.",
          comment_required: "Add a few words about the product.",
          product_not_reviewable: "This product cannot be reviewed yet.",
        };

        setError(
          messages[data.error] || "Could not save your review. Try again.",
        );
        return;
      }

      onSubmitted?.(data);
    } catch {
      setError(
        "Could not save your review. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        p: { xs: 2, md: 3 },
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2.5,
        backgroundColor: "background.paper",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
      >
        <Typography variant="h6">
          {initialReview ? "Update your review" : "Write a review"}
        </Typography>

        {verifiedPurchase ? (
          <Typography variant="caption" color="success.main" fontWeight={700}>
            Verified purchase
          </Typography>
        ) : null}
      </Stack>

      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 2 }}>
        <Rating
          value={rating}
          onChange={(_, value) => setRating(value || 0)}
          size="large"
          sx={{ color: "warning.main" }}
        />
        <Typography variant="body2" color="text.secondary">
          {RATING_LABELS[rating] || "Select a rating"}
        </Typography>
      </Stack>

      <TextField
        label="Headline (optional)"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        inputProps={{ maxLength: 120 }}
        fullWidth
        size="small"
        sx={{ mt: 2 }}
      />

      <TextField
        label="Your review"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="How does it fit, feel, and perform on the trail?"
        multiline
        minRows={4}
        inputProps={{ maxLength: 2000 }}
        helperText={`${comment.length}/2000`}
        fullWidth
        sx={{ mt: 2 }}
      />

      {error ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Stack
        direction="row"
        spacing={1.5}
        justifyContent="flex-end"
        sx={{ mt: 2 }}
      >
        <Button
          type="button"
          color="inherit"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={!canSubmit}>
          {busy ? "Saving…" : initialReview ? "Update review" : "Submit review"}
        </Button>
      </Stack>
    </Box>
  );
}
