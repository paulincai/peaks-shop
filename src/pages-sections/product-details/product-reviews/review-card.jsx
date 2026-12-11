"use client";

import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Rating from "@mui/material/Rating";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

function initials(name) {
  return String(name || "Customer")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function ReviewCard({ review }) {
  return (
    <Box
      sx={{
        p: { xs: 2, md: 2.5 },
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2.5,
        backgroundColor: "background.paper",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 1, sm: 2 }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            src={review.customerAvatar || undefined}
            alt={review.customerName}
            sx={{ width: 42, height: 42, bgcolor: "primary.main" }}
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
                  label="Verified purchase"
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
        <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 1.5 }}>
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
            mt: 2,
            p: 1.5,
            borderLeft: "3px solid",
            borderColor: "primary.main",
            borderRadius: 1,
            backgroundColor: "action.hover",
          }}
        >
          <Typography variant="caption" fontWeight={700} color="primary.main">
            Response from {review.vendorReply.byName || "the shop"}
            {review.vendorReply.date ? ` · ${review.vendorReply.date}` : ""}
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
    </Box>
  );
}
