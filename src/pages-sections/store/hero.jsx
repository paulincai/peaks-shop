"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import ArrowOutwardIcon from "@mui/icons-material/ArrowOutward";
import InstagramIcon from "@mui/icons-material/Instagram";

// GLOBAL CUSTOM COMPONENTS

// Peaks Sports style hero, reused on the storefront home page. It mirrors the
// branding on peaks-sports.com: full-bleed dark canvas, display headline with a
// serif accent, and a steel call to action.
export default function StoreHero() {
  return (
    <Box
      component="section"
      sx={{
        position: "relative",
        backgroundColor: "#07131C",
        color: "common.bone",
        overflow: "hidden",
        mb: { xs: 5, md: 8 },
      }}
    >
      <Box
        component="img"
        src="/hero-merc-marketing.png"
        alt=""
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: { xs: "50% center", md: "center" },
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(5,12,20,0.94) 0%, rgba(5,12,20,0.86) 26%, rgba(5,12,20,0.7) 42%, rgba(5,12,20,0.42) 53%, rgba(5,12,20,0.12) 64%, rgba(5,12,20,0.02) 74%, rgba(5,12,20,0) 82%)",
        }}
      />

      <Container
        maxWidth="xl"
        sx={{
          position: "relative",
          zIndex: 1,
          pt: { xs: 4.5, sm: 6, md: 8 },
          pb: { xs: 9, sm: 12, md: 16 },
          minHeight: { xs: 460, md: 620 },
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <Box sx={{ maxWidth: 980 }}>
          <Box
            sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}
          >
            <Box
              sx={{ width: 36, height: 1, backgroundColor: "secondary.main" }}
            />
            <Typography
              className="pk-eyebrow"
              sx={{ color: "rgba(243,240,230,0.72)" }}
            >
              Peaks Sports Store
            </Typography>
          </Box>

          <Typography
            component="h1"
            className="pk-display"
            sx={{
              fontSize: {
                xs: "3rem",
                sm: "4.6rem",
                md: "6.4rem",
                lg: "7.6rem",
              },
              lineHeight: 0.88,
              maxWidth: 980,
              color: "common.bone",
              textShadow: "0 12px 50px rgba(4,11,18,0.3)",
            }}
          >
            Born in the mountains.
          </Typography>

          <Typography
            component="span"
            className="pk-serif"
            sx={{
              display: "block",
              mt: 1,
              fontSize: { xs: "2.4rem", sm: "3.6rem", md: "4.8rem" },
              lineHeight: 1,
              fontStyle: "italic",
              color: "#B56E80",
            }}
          >
            Made for everywhere.
          </Typography>

          <Typography
            className="pk-serif"
            sx={{
              mt: 3,
              fontSize: { xs: "1.15rem", md: "1.6rem" },
              lineHeight: 1.4,
              fontStyle: "italic",
              color: "rgba(243,240,230,0.86)",
              maxWidth: 620,
            }}
          >
            Official Peaks Sports apparel and gear, built for the trail and
            ready for the everyday.
          </Typography>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1.5,
              mt: { xs: 4, md: 5 },
            }}
          >
            <Button
              size="large"
              endIcon={<ArrowOutwardIcon />}
              onClick={() =>
                document
                  .getElementById("catalog")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              sx={{
                backgroundColor: "secondary.main",
                color: "common.ink",
                "&:hover": { backgroundColor: "#B8C9DE" },
              }}
            >
              Shop the collection
            </Button>
            <Box
              component="a"
              href="https://www.instagram.com/peaks_sports/"
              target="_blank"
              rel="noreferrer"
              aria-label="Peaks Sports on Instagram"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                ml: { xs: 0, sm: 1 },
                color: "rgba(243,240,230,0.7)",
                textDecoration: "none",
                fontSize: "0.68rem",
                fontWeight: 800,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                "&:hover": { color: "common.bone" },
              }}
            >
              <InstagramIcon sx={{ fontSize: 17 }} />
              @peaks_sports
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
