"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutward";

// GLOBAL CUSTOM COMPONENTS
import Link from "components/smart-link";

// HOOKS
import useConsent from "hooks/useConsent";

// Ported from the Peaks Sports marketing site footer. The storefront shares the
// same footer branding: a steel call-to-action band followed by the dark
// mountain footer with the white logo, menu columns and the oversized wordmark.
const PEAKS_SITE = "https://www.peakssports.com";

const socialLinks = [
  { label: "Instagram", href: "https://www.instagram.com/peaks_sports/" },
  { label: "Email", href: "mailto:info@peakssports.com" },
];

const menus = [
  {
    title: "Races & Events",
    items: [
      { label: "Races", href: `${PEAKS_SITE}/races` },
      { label: "Events", href: `${PEAKS_SITE}/events` },
    ],
  },
  {
    title: "About",
    items: [
      { label: "About Us", href: `${PEAKS_SITE}/about` },
      { label: "Social Groups", href: `${PEAKS_SITE}/social/groups` },
    ],
  },
  {
    title: "Register",
    items: [
      { label: "Volunteers", href: `${PEAKS_SITE}/volunteers` },
      { label: "Partners", href: `${PEAKS_SITE}/partners` },
      { label: "Sponsors", href: `${PEAKS_SITE}/sponsors` },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Terms & Conditions", href: `${PEAKS_SITE}/terms` },
      { label: "Privacy Policy", href: `${PEAKS_SITE}/privacy` },
      { label: "Cookies", href: `${PEAKS_SITE}/cookies` },
    ],
  },
];

export default function FooterPeaks() {
  const date = new Date().getFullYear();
  const { openSettings } = useConsent();

  return (
    <Box component="footer" sx={{ color: "common.bone" }}>
      {/* CALL TO ACTION BAND */}
      <Box className="on-steel" sx={{ backgroundColor: "secondary.main", color: "common.ink" }}>
        <Container maxWidth="xl">
          <Box
            sx={{
              py: { xs: 5, md: 6 },
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              alignItems: { xs: "flex-start", md: "center" },
              justifyContent: "space-between",
              gap: 3,
            }}
          >
            <Box>
              <Typography className="pk-eyebrow" sx={{ mb: 1.5, opacity: 0.7 }}>
                Season 2026 / 27
              </Typography>
              <Typography
                className="pk-display"
                sx={{
                  fontSize: { xs: "2.3rem", sm: "3.4rem", md: "4.6rem" },
                  lineHeight: 0.92,
                  maxWidth: 820,
                }}
              >
                Your next start line is waiting
              </Typography>
            </Box>
            <Button
              component="a"
              href={`${PEAKS_SITE}/races`}
              target="_blank"
              rel="noreferrer"
              size="large"
              endIcon={<ArrowOutwardIcon />}
              sx={{
                backgroundColor: "common.ink",
                color: "common.bone",
                flexShrink: 0,
                "&:hover": { backgroundColor: "common.navy" },
              }}
            >
              Explore races
            </Button>
          </Box>
        </Container>
      </Box>

      {/* DARK FOOTER */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          backgroundColor: "#07131C",
        }}
      >
        <Box
          component="img"
          src="https://d1hi0tbu2kom2c.cloudfront.net/img/mount.png"
          alt=""
          aria-hidden="true"
          sx={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            opacity: 0.22,
            pointerEvents: "none",
            userSelect: "none",
          }}
        />
        <Container maxWidth="xl" sx={{ position: "relative", zIndex: 1 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr 1fr",
                sm: "1fr 1fr",
                md: "1.6fr repeat(4, 1fr)",
              },
              gap: { xs: 5, md: 4 },
              pt: { xs: 7, md: 9 },
              pb: { xs: 6, md: 8 },
            }}
          >
            <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
              <Box
                component={Link}
                href="/"
                sx={{ display: "inline-block", mb: 3 }}
              >
                <Box
                  component="img"
                  src="/peaks-logo-white.png"
                  alt="Peaks Sports"
                  sx={{
                    width: { xs: 120, md: 150 },
                    height: "auto",
                    display: "block",
                  }}
                />
              </Box>
              <Typography
                sx={{
                  fontSize: "0.88rem",
                  lineHeight: 1.7,
                  color: "rgba(243,240,230,0.58)",
                  maxWidth: 300,
                }}
              >
                Official Peaks Sports store. Built in the wild landscapes of the
                UAE and made for the trail and everywhere after.
              </Typography>
              <Box sx={{ display: "flex", gap: 2.5, mt: 3 }}>
                {socialLinks.map(({ label, href }) => (
                  <Box
                    key={label}
                    component="a"
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    sx={{
                      color: "rgba(243,240,230,0.8)",
                      fontSize: "0.68rem",
                      fontWeight: 800,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      textDecoration: "none",
                      borderBottom: "1px solid transparent",
                      "&:hover": { borderColor: "currentColor" },
                    }}
                  >
                    {label}
                  </Box>
                ))}
              </Box>
            </Box>

            {menus.map(({ title, items }) => (
              <Box key={title}>
                <Typography
                  sx={{
                    fontSize: "0.64rem",
                    fontWeight: 800,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "secondary.main",
                    mb: 2.5,
                  }}
                >
                  {title}
                </Typography>
                <Box
                  component="ul"
                  sx={{
                    p: 0,
                    m: 0,
                    listStyle: "none",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                  }}
                >
                  {items.map(({ label, href }) => (
                    <Box key={label} component="li" sx={{ p: 0, m: 0 }}>
                      <Box
                        component="a"
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        sx={{
                          color: "rgba(243,240,230,0.66)",
                          textDecoration: "none",
                          fontSize: "0.88rem",
                          "&:hover": { color: "common.bone" },
                        }}
                      >
                        {label}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            ))}
          </Box>

          <Typography
            aria-hidden="true"
            className="pk-display"
            sx={{
              fontSize: "clamp(3.5rem, 12.5vw, 12rem)",
              lineHeight: 0.78,
              color: "rgba(243,240,230,0.055)",
              whiteSpace: "nowrap",
              userSelect: "none",
              ml: { xs: "-2px", md: "-6px" },
              mb: "-0.08em",
            }}
          >
            Peaks Sports
          </Typography>

          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              gap: 1.5,
              borderTop: "1px solid rgba(243,240,230,0.12)",
              py: 3,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Typography
                sx={{ fontSize: "0.72rem", color: "rgba(243,240,230,0.42)" }}
              >
                All rights reserved. © {date} Peaks Sports.
              </Typography>
              <Box
                component="button"
                type="button"
                onClick={openSettings}
                sx={{
                  background: "none",
                  border: 0,
                  p: 0,
                  cursor: "pointer",
                  font: "inherit",
                  fontSize: "0.68rem",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "rgba(243,240,230,0.42)",
                  "&:hover": { color: "common.bone" },
                }}
              >
                Cookie settings
              </Box>
            </Box>
            <Typography
              sx={{
                fontSize: "0.68rem",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "rgba(243,240,230,0.42)",
              }}
            >
              Ras Al Khaimah · United Arab Emirates
            </Typography>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
