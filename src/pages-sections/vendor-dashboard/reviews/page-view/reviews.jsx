"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import Link from "components/smart-link";

import PageWrapper from "../../page-wrapper";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
];

const STATUS_COLORS = {
  published: "success",
  pending: "warning",
  hidden: "default",
};

function initials(name) {
  return String(name || "Customer")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function StatCard({ label, value, hint }) {
  return (
    <Card
      variant="outlined"
      sx={{ p: 2, borderRadius: 2.5, boxShadow: "none", height: "100%" }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" sx={{ mt: 0.25 }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
    </Card>
  );
}

export default function ReviewsPageView({
  shopSlug,
  reviews = [],
  summary = {},
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [replyingId, setReplyingId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    if (filter === "all") return reviews;

    return reviews.filter((review) => review.status === filter);
  }, [filter, reviews]);

  async function updateReview(review, payload) {
    setBusyId(review.id);
    setNotice("");
    setError("");

    try {
      const response = await fetch(`/api/vendor/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopSlug, ...payload }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "update_failed");
      }

      if (payload.reply !== undefined) {
        setNotice("Reply saved.");
        setReplyingId("");
        setReplyText("");
      } else {
        setNotice(
          payload.status === "published"
            ? "Review published to the storefront."
            : "Review hidden from the storefront.",
        );
      }

      router.refresh();
    } catch {
      setError("Could not update this review. Please try again.");
    } finally {
      setBusyId("");
    }
  }

  function toggleReply(review) {
    if (replyingId === review.id) {
      setReplyingId("");
      setReplyText("");
      return;
    }

    setReplyingId(review.id);
    setReplyText(review.vendorReply?.text || "");
  }

  return (
    <PageWrapper
      title="Product Reviews"
      action={
        Number(summary.pending) > 0 ? (
          <Chip
            color="warning"
            label={`${summary.pending} awaiting approval`}
            size="small"
          />
        ) : null
      }
    >
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Average rating"
            value={summary.average ? Number(summary.average).toFixed(1) : "—"}
            hint={`${summary.published || 0} published review${
              summary.published === 1 ? "" : "s"
            }`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Total reviews"
            value={summary.total || 0}
            hint={`${summary.pending || 0} awaiting moderation`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Published"
            value={summary.published || 0}
            hint="Visible in the storefront"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Hidden"
            value={summary.hidden || 0}
            hint="Not visible to shoppers"
          />
        </Grid>
      </Grid>

      <Stack
        direction="row"
        spacing={1}
        flexWrap="wrap"
        useFlexGap
        sx={{ mb: 2 }}
      >
        {FILTERS.map((item) => (
          <Button
            key={item.value}
            size="small"
            variant={filter === item.value ? "contained" : "outlined"}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </Stack>

      {notice ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          {notice}
        </Alert>
      ) : null}

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Stack spacing={2}>
        {filtered.length === 0 ? (
          <Card
            variant="outlined"
            sx={{
              p: 4,
              borderRadius: 2.5,
              boxShadow: "none",
              textAlign: "center",
            }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              {reviews.length === 0 ? "No reviews yet" : `No ${filter} reviews`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Customer reviews for your products will appear here for
              moderation.
            </Typography>
          </Card>
        ) : (
          filtered.map((review) => {
            const isBusy = busyId === review.id;
            const isReplying = replyingId === review.id;
            const productHref = review.product.slug
              ? `/products/${review.product.slug}`
              : "";

            return (
              <Card
                key={review.id}
                variant="outlined"
                sx={{
                  p: { xs: 2, md: 2.5 },
                  borderRadius: 2.5,
                  boxShadow: "none",
                }}
              >
                <Stack direction={{ xs: "column", md: "row" }} spacing={2.5}>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    sx={{ width: { md: 220 }, flexShrink: 0 }}
                  >
                    {review.product.image ? (
                      <Image
                        src={review.product.image}
                        alt={review.product.title}
                        width={64}
                        height={64}
                        style={{ objectFit: "cover", borderRadius: 10 }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: 64,
                          height: 64,
                          borderRadius: 2.5,
                          backgroundColor: "action.hover",
                        }}
                      />
                    )}

                    <Box sx={{ minWidth: 0 }}>
                      {productHref ? (
                        <Link
                          href={productHref}
                          style={{ fontWeight: 700, color: "inherit" }}
                        >
                          {review.product.title || "Product"}
                        </Link>
                      ) : (
                        <Typography fontWeight={700}>
                          {review.product.title || "Product"}
                        </Typography>
                      )}

                      <Chip
                        size="small"
                        label={review.status}
                        color={STATUS_COLORS[review.status] || "default"}
                        sx={{ mt: 0.75, textTransform: "capitalize" }}
                      />
                    </Box>
                  </Stack>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      justifyContent="space-between"
                    >
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Avatar
                          src={review.customerAvatar || undefined}
                          alt={review.customerName}
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: "primary.main",
                          }}
                        >
                          {initials(review.customerName)}
                        </Avatar>

                        <Box>
                          <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            flexWrap="wrap"
                          >
                            <Typography variant="subtitle2" fontWeight={700}>
                              {review.customerName}
                            </Typography>

                            {review.verifiedPurchase ? (
                              <Chip
                                label="Verified"
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ height: 22, fontSize: 11 }}
                              />
                            ) : null}
                          </Stack>

                          <Typography variant="caption" color="text.secondary">
                            {review.date}
                          </Typography>
                        </Box>
                      </Stack>

                      <Rating
                        value={review.rating}
                        readOnly
                        size="small"
                        sx={{ color: "warning.main" }}
                      />
                    </Stack>

                    {review.title ? (
                      <Typography
                        variant="subtitle1"
                        fontWeight={700}
                        sx={{ mt: 1.5 }}
                      >
                        {review.title}
                      </Typography>
                    ) : null}

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.75, whiteSpace: "pre-line" }}
                    >
                      {review.comment}
                    </Typography>

                    {review.vendorReply ? (
                      <Box
                        sx={{
                          mt: 1.5,
                          p: 1.25,
                          borderLeft: "3px solid",
                          borderColor: "primary.main",
                          borderRadius: 1,
                          backgroundColor: "action.hover",
                        }}
                      >
                        <Typography
                          variant="caption"
                          fontWeight={700}
                          color="primary.main"
                        >
                          Your reply
                          {review.vendorReply.date
                            ? ` · ${review.vendorReply.date}`
                            : ""}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mt: 0.5, whiteSpace: "pre-line" }}
                        >
                          {review.vendorReply.text}
                        </Typography>
                      </Box>
                    ) : null}

                    <Stack
                      direction="row"
                      spacing={1}
                      flexWrap="wrap"
                      useFlexGap
                      sx={{ mt: 2 }}
                    >
                      <Button
                        size="small"
                        variant="contained"
                        color={
                          review.status === "published" ? "inherit" : "success"
                        }
                        disabled={isBusy}
                        onClick={() =>
                          updateReview(review, {
                            status:
                              review.status === "published"
                                ? "hidden"
                                : "published",
                          })
                        }
                      >
                        {review.status === "published" ? "Hide" : "Publish"}
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        disabled={isBusy}
                        onClick={() => toggleReply(review)}
                      >
                        {isReplying
                          ? "Close reply"
                          : review.vendorReply
                            ? "Edit reply"
                            : "Reply"}
                      </Button>
                    </Stack>

                    {isReplying ? (
                      <Box sx={{ mt: 1.5 }}>
                        <TextField
                          value={replyText}
                          onChange={(event) => setReplyText(event.target.value)}
                          placeholder="Write a public reply to this customer…"
                          multiline
                          minRows={2}
                          inputProps={{ maxLength: 1000 }}
                          fullWidth
                          size="small"
                        />

                        <Stack
                          direction="row"
                          spacing={1}
                          justifyContent="flex-end"
                          sx={{ mt: 1 }}
                        >
                          {review.vendorReply ? (
                            <Button
                              size="small"
                              color="inherit"
                              disabled={isBusy}
                              onClick={() =>
                                updateReview(review, { reply: "" })
                              }
                            >
                              Remove reply
                            </Button>
                          ) : null}

                          <Button
                            size="small"
                            variant="contained"
                            disabled={isBusy || replyText.trim().length === 0}
                            onClick={() =>
                              updateReview(review, { reply: replyText })
                            }
                          >
                            {isBusy ? "Saving…" : "Save reply"}
                          </Button>
                        </Stack>
                      </Box>
                    ) : null}
                  </Box>
                </Stack>
              </Card>
            );
          })
        )}
      </Stack>
    </PageWrapper>
  );
}
