import Image from "next/image";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
export default function WelcomeCard({
  title = "Good Morning, Maruf!",
  subtitle = "Here's what happening with your store today!",
  primaryLabel = "Today's Visit",
  primaryValue = "15,350.25",
  secondaryLabel = "Today's total sales",
  secondaryValue = currency(10360.66),
}) {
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
        sx={{
          mb: 0.5,
        }}
      >
        {title}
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
