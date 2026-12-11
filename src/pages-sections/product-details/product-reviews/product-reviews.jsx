"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import Link from "components/smart-link";
import { loginPath } from "lib/auth/paths";

import ReviewCard from "./review-card";
import ReviewForm from "./review-form";

const STAR_ROWS = [5, 4, 3, 2, 1];
const INITIAL_VISIBLE = 6;

function reviewStatusMessage(status) {
  if (status === "pending") {
    return "Your review is awaiting shop approval. It will appear here once published.";
  }
  if (status === "hidden") {
    return "Your review is currently hidden by the shop.";
  }
  return "";
}

export default function ProductReviews({
  product,
  reviews = [],
  summary = {},
  viewer = {},
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [visible, setVisible] = useState(INITIAL_VISIBLE);
  const [notice, setNotice] = useState("");

  const count = Number(summary.count) || 0;
  const average = Number(summary.average) || 0;
  const distribution = summary.distribution || {};
  const shown = reviews.slice(0, visible);
  const hasReviewed = Boolean(viewer.hasReviewed);
  const statusMessage = hasReviewed
    ? reviewStatusMessage(viewer.review?.status)
    : "";

  function handleSubmitted(result) {
    setNotice(result?.message || "Thanks for your review.");
    setShowForm(false);
    router.refresh();
  }

  return (
    <Box component="section" id="reviews" sx={{ mt: { xs: 5, md: 7 } }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Stack
          direction="row"
          spacing={1.25}
          alignItems="center"
          flexWrap="wrap"
        >
          <Typography variant="h3">Customer reviews</Typography>
          <Chip
            size="small"
            label={`${count} review${count === 1 ? "" : "s"}`}
            variant="outlined"
          />
        </Stack>

        {viewer.signedIn ? (
          <Button
            variant={hasReviewed ? "outlined" : "contained"}
            onClick={() => {
              setNotice("");
              setShowForm((open) => !open);
            }}
          >
            {hasReviewed ? "Edit your review" : "Write a review"}
          </Button>
        ) : (
          <Button
            variant="contained"
            component={Link}
            href={loginPath(`/products/${product.slug}`)}
          >
            Sign in to review
          </Button>
        )}
      </Stack>

      <Card
        variant="outlined"
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 3,
          boxShadow: "none",
        }}
      >
        <Grid container spacing={{ xs: 2.5, md: 4 }} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
            <Box sx={{ textAlign: { xs: "left", md: "center" } }}>
              <Typography
                variant="h1"
                sx={{ fontSize: { xs: 42, md: 56 }, lineHeight: 1 }}
              >
                {count ? average.toFixed(1) : "—"}
              </Typography>

              <Rating
                value={average}
                precision={0.1}
                readOnly
                sx={{ color: "warning.main", mt: 1 }}
              />

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.75 }}
              >
                {count
                  ? `Based on ${count} published review${count === 1 ? "" : "s"}`
                  : "No reviews yet"}
              </Typography>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            {count ? (
              <Stack spacing={1}>
                {STAR_ROWS.map((star) => {
                  const total = Number(distribution[star]) || 0;
                  const percent = count ? Math.round((total / count) * 100) : 0;

                  return (
                    <Stack
                      key={star}
                      direction="row"
                      spacing={1.5}
                      alignItems="center"
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ width: 34 }}
                      >
                        {star} star
                      </Typography>

                      <LinearProgress
                        variant="determinate"
                        value={percent}
                        sx={{
                          flex: 1,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: "action.hover",
                          "& .MuiLinearProgress-bar": {
                            borderRadius: 4,
                            backgroundColor: "warning.main",
                          },
                        }}
                      />

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ width: 36, textAlign: "right" }}
                      >
                        {total}
                      </Typography>
                    </Stack>
                  );
                })}
              </Stack>
            ) : (
              <Typography variant="body1" color="text.secondary">
                Be the first to review this piece. Share how it fits, feels, and
                performs on the trail.
              </Typography>
            )}
          </Grid>
        </Grid>
      </Card>

      {notice ? (
        <Alert severity="success" sx={{ mt: 2 }}>
          {notice}
        </Alert>
      ) : null}

      {statusMessage ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          {statusMessage}
        </Alert>
      ) : null}

      {showForm ? (
        <Box sx={{ mt: 2 }}>
          <ReviewForm
            productId={product.id}
            initialReview={viewer.review}
            verifiedPurchase={viewer.verifiedPurchase}
            onSubmitted={handleSubmitted}
            onCancel={() => setShowForm(false)}
          />
        </Box>
      ) : null}

      <Stack spacing={2} sx={{ mt: 2.5 }}>
        {shown.length > 0 ? (
          shown.map((review) => <ReviewCard key={review.id} review={review} />)
        ) : (
          <Card
            variant="outlined"
            sx={{
              p: 3,
              borderRadius: 2.5,
              boxShadow: "none",
              textAlign: "center",
            }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              No reviews yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {viewer.signedIn
                ? "Verified buyers publish instantly. Other reviews appear after the shop approves them."
                : "Sign in to leave the first review."}
            </Typography>
          </Card>
        )}

        {reviews.length > visible ? (
          <Button
            variant="text"
            onClick={() => setVisible((current) => current + INITIAL_VISIBLE)}
            sx={{ alignSelf: "center" }}
          >
            Show more reviews
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}
