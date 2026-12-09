import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import ArrowDropUp from "@mui/icons-material/ArrowDropUp";
import ArrowDropDown from "@mui/icons-material/ArrowDropDown";

// GLOBAL CUSTOM COMPONENTS
import { FlexBetween, FlexBox } from "components/flex-box";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

// ========================================================

// ========================================================

export default function Card1(props) {
  const {
    title,
    amount1,
    amount2,
    percentage,
    money = false,
    status = "up",
    color = "info.main",
  } = props;
  return (
    <Card className="p-1">
      <Typography
        variant="h6"
        sx={{
          mb: 1,
          color: "grey.600",
        }}
      >
        {title}
      </Typography>

      <Typography
        variant="h3"
        sx={{
          mb: 0.3,
        }}
      >
        {money ? currency(amount1) : amount1}
      </Typography>

      <FlexBetween>
        <Typography
          variant="h6"
          sx={{
            color: "grey.500",
          }}
        >
          {money ? currency(amount2) : amount2}
        </Typography>

        <FlexBox alignItems="center" color={color}>
          {status === "up" && <ArrowDropUp />}
          {status === "down" && <ArrowDropDown />}
          <Typography
            variant="body1"
            sx={{
              fontSize: 12,
            }}
          >
            {percentage}
          </Typography>
        </FlexBox>
      </FlexBetween>
    </Card>
  );
}
