"use client";

import { useWatch } from "react-hook-form";

// MUI
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";

// MUI ICON COMPONENTS
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";

// GLOBAL CUSTOM COMPONENTS
import { FlexBetween, FlexBox } from "components/flex-box";

// SHARED STORE SETTINGS HELPERS
import { getDeliveryEstimate } from "lib/store-settings/shared";

// LOCAL CUSTOM COMPONENT
import Heading from "../heading";

export default function DeliveryEstimate({
  deliveryAddresses = [],
  storeSettings,
}) {
  const selectedId = useWatch({ name: "address" });
  const selectedAddress = deliveryAddresses.find(
    (address) => address.id === selectedId,
  );
  const estimate = selectedAddress
    ? getDeliveryEstimate(selectedAddress, storeSettings)
    : null;

  return (
    <Card sx={{ p: 3, mb: 3 }}>
      <Heading number={2} title="Delivery Estimate" />

      {!selectedAddress ? (
        <Typography variant="body1" sx={{ color: "grey.600" }}>
          Select or add a delivery address to see your estimated delivery time.
        </Typography>
      ) : (
        <Box>
          <FlexBetween flexWrap="wrap" gap={2}>
            <FlexBox alignItems="center" gap={1.5}>
              <Box
                sx={{
                  display: "grid",
                  placeItems: "center",
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  color: "primary.main",
                  backgroundColor: "grey.100",
                }}
              >
                <LocalShippingOutlined />
              </Box>

              <Box>
                <Typography variant="body2" sx={{ color: "grey.600" }}>
                  {estimate.label}
                </Typography>

                <Typography variant="h5">
                  {formatEstimate(estimate.days)}
                </Typography>
              </Box>
            </FlexBox>

            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={`${selectedAddress.city || "UAE"}${
                selectedAddress.country ? `, ${selectedAddress.country}` : ""
              }`}
            />
          </FlexBetween>

          <Typography variant="body2" sx={{ color: "grey.600", mt: 2 }}>
            Estimates start from dispatch and may vary during busy periods.
          </Typography>
        </Box>
      )}
    </Card>
  );
}

function formatEstimate(days) {
  const count = Number(days) || 0;

  if (count <= 0) return "Same-day delivery";
  if (count === 1) return "Estimated delivery in 1 business day";

  return `Estimated delivery in ${count} business days`;
}
