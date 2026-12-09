import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import ArrowDropUp from "@mui/icons-material/ArrowDropUp";
import ArrowDropDown from "@mui/icons-material/ArrowDropDown";

// GLOBAL CUSTOM COMPONENTS
import FlexBox from "components/flex-box/flex-box";

export default function Card2({
  children,
  title,
  amount,
  percentage,
  status = "up",
}) {
  const down = status === "down";

  return (
    <Card
      sx={{
        gap: 2,
        padding: 0,
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        "& .content": {
          flex: 1,
          alignSelf: "center",
        },
      }}
    >
      <FlexBox py={3} pl={2.5} flexShrink={0} flexDirection="column">
        <Typography
          variant="h6"
          sx={{
            color: "grey.600",
            mb: 2,
          }}
        >
          {title}
        </Typography>

        <div>
          <Typography variant="h3">{amount}</Typography>

          <FlexBox
            mt={0.3}
            alignItems="center"
            color={down ? "error.main" : "success.main"}
          >
            {down ? <ArrowDropDown /> : <ArrowDropUp />}
            <Typography
              variant="body1"
              sx={{
                fontSize: 12,
              }}
            >
              {percentage}
            </Typography>
          </FlexBox>
        </div>
      </FlexBox>

      <div className="content">{children}</div>
    </Card>
  );
}
