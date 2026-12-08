"use client";

import Image from "next/image";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

// LOCAL CUSTOM HOOK
import { useLayout } from "components/layouts/vendor-dashboard/dashboard-layout-context";

function getTimeOfDayGreeting(date) {
  const hour = date.getHours();

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// Accounts created before the `profile` scope was requested have no name, so fall
// back to the email local-part (e.g. "paul.smith@..." -> "Paul") to keep the
// greeting personal instead of leaving it nameless.
function firstNameFromEmail(email) {
  const localPart = String(email || "").split("@")[0];
  const token = localPart.split(/[._+-]+/).filter(Boolean)[0];

  if (!token) return "";

  return token.charAt(0).toUpperCase() + token.slice(1);
}

export default function WelcomeCard({
  title,
  subtitle = "Here's what happening with your store today!",
  primaryLabel = "Today's Visit",
  primaryValue = "15,350.25",
  secondaryLabel = "Today's total sales",
  secondaryValue = currency(10360.66),
}) {
  const { user } = useLayout();
  const firstName =
    user?.name?.trim().split(/\s+/)[0] || firstNameFromEmail(user?.email);
  const heading = title || `${getTimeOfDayGreeting(new Date())}${firstName ? `, ${firstName}` : ""}!`;

  return (
    <Card
      sx={{
        p: 3,
        height: "100%",
        display: "flex",
        position: "relative",
        flexDirection: "column",
        justifyContent: "center",
        "& p": {
          color: "grey.600",
        },
      }}
    >
      <Typography
        variant="h5"
        color="info"
        suppressHydrationWarning
        sx={{
          mb: 0.5,
        }}
      >
        {heading}
      </Typography>

      <p>{subtitle}</p>

      <Typography
        variant="h3"
        sx={{
          mt: 3,
        }}
      >
        {primaryValue}
      </Typography>
      <p>{primaryLabel}</p>

      <Typography
        variant="h3"
        sx={{
          mt: 1.5,
        }}
      >
        {secondaryValue}
      </Typography>
      <p>{secondaryLabel}</p>

      <Box
        sx={{
          right: 24,
          bottom: 0,
          position: "absolute",
          display: {
            xs: "none",
            sm: "block",
          },
        }}
      >
        <Image
          width={195}
          height={171}
          alt="Welcome"
          src="/assets/images/illustrations/dashboard/welcome.svg"
        />
      </Box>
    </Card>
  );
}
