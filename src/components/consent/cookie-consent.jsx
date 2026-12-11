"use client";

import { usePathname } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

import useConsent from "hooks/useConsent";
import { isPrivatePath } from "lib/analytics/events";

const PEAKS_SITE = "https://www.peakssports.com";

export default function CookieConsent() {
  const pathname = usePathname();
  const { bannerOpen, acceptAll, rejectNonEssential } = useConsent();

  // Admin, vendor, embed and POS surfaces only need strictly necessary
  // cookies, so they never prompt for analytics consent.
  if (!bannerOpen || isPrivatePath(pathname)) return null;

  return (
    <Box
      role="region"
      aria-label="Cookie consent"
      aria-live="polite"
      sx={{
        position: "fixed",
        insetInline: 0,
        bottom: 0,
        zIndex: 1400,
        backgroundColor: "common.bone",
        borderTop: "1px solid rgba(16, 19, 14, 0.14)",
        boxShadow: "0 -18px 40px rgba(7, 19, 28, 0.16)",
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            py: { xs: 3, md: 2.5 },
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "stretch", md: "center" },
            justifyContent: "space-between",
            gap: { xs: 2.5, md: 4 },
          }}
        >
          <Box sx={{ maxWidth: 760 }}>
            <Typography
              sx={{
                fontSize: "0.64rem",
                fontWeight: 800,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "text.secondary",
                mb: 0.75,
              }}
            >
              Privacy
            </Typography>
            <Typography sx={{ fontSize: "0.9rem", lineHeight: 1.65 }}>
              We use strictly necessary cookies to run the store. With your
              permission we also use analytics cookies to understand how the
              store is used. See our{" "}
              <Box
                component="a"
                href={`${PEAKS_SITE}/cookies`}
                target="_blank"
                rel="noreferrer"
                sx={{
                  color: "primary.main",
                  fontWeight: 700,
                  textDecoration: "underline",
                  textUnderlineOffset: "2px",
                }}
              >
                Cookie Policy
              </Box>
              .
            </Typography>
          </Box>

          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              gap: 1.5,
              flexShrink: 0,
            }}
          >
            <Button
              type="button"
              variant="outlined"
              size="large"
              onClick={rejectNonEssential}
              sx={{
                borderColor: "rgba(16, 19, 14, 0.35)",
                color: "common.ink",
                "&:hover": {
                  borderColor: "common.ink",
                  backgroundColor: "rgba(16, 19, 14, 0.04)",
                },
              }}
            >
              Reject non-essential
            </Button>
            <Button
              type="button"
              variant="contained"
              size="large"
              onClick={acceptAll}
              sx={{
                backgroundColor: "common.ink",
                color: "common.bone",
                "&:hover": { backgroundColor: "common.navy" },
              }}
            >
              Accept all
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
