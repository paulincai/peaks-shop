import { useEffect } from "react";
import { Controller, useFormContext } from "react-hook-form";

// MUI
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Grid from "@mui/material/Grid";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { styled, alpha } from "@mui/material/styles";

// MUI ICON COMPONENTS
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import ModeEditOutline from "@mui/icons-material/ModeEditOutline";

// LOCAL CUSTOM HOOK
import useDeliveryAddresses from "./use-delivery-addresses";

// LOCAL CUSTOM COMPONENTS
import Heading from "../heading";
import DeliveryAddressForm from "./delivery-address-form";

// GLOBAL CUSTOM COMPONENTS
import Link from "components/smart-link";
import { FlexBetween, FlexBox } from "components/flex-box";

// AUTH PATHS
import { loginPath } from "lib/auth/paths";

// STYLED COMPONENTS
const AddressCard = styled(Card, {
  shouldForwardProp: (prop) => prop !== "active" && prop !== "error",
})(({ theme, active, error }) => ({
  padding: "1rem",
  boxShadow: "none",
  cursor: "pointer",
  position: "relative",
  backgroundColor: theme.palette.grey[100],
  border: `1px solid ${active ? theme.palette.primary.main : "transparent"}`,
  ...(error && {
    color: theme.palette.error.main,
    backgroundColor: alpha(theme.palette.error.light, 0.3),
  }),
  h6: {
    marginBottom: theme.spacing(0.5),
  },
  p: {
    color: theme.palette.grey[700],
  },
}));

export default function DeliveryAddresses({ deliveryAddresses, user }) {
  const {
    addresses,
    error,
    deletingId,
    openModal,
    editDeliveryAddress,
    toggleModal,
    handleAddNewAddress,
    handleEditDeliveryAddress,
    handleDeleteDeliveryAddress,
    handleSaveDeliveryAddress,
    saving,
  } = useDeliveryAddresses(deliveryAddresses);

  const { control, watch, setValue } = useFormContext();
  const selectedAddress = watch("address");

  // Keep a valid address selected: default to the newest saved address (the
  // list is returned newest-first, matching where a newly added address is
  // placed above) on first load, and move the selection when the previously
  // selected address is deleted. The selected id is what the order payload
  // carries, so it must always point at a live document.
  useEffect(() => {
    if (
      selectedAddress &&
      addresses.some((item) => item.id === selectedAddress)
    ) {
      return;
    }

    setValue("address", addresses[0]?.id || "", { shouldValidate: false });
  }, [addresses, selectedAddress, setValue]);

  const handleDelete = async (id) => {
    const deleted = await handleDeleteDeliveryAddress(id);

    if (deleted && selectedAddress === id) {
      setValue("address", "", { shouldValidate: false });
    }
  };

  return (
    <Card sx={{ p: 3, mb: 3 }}>
      {/* HEADING & BUTTON SECTION */}
      <FlexBetween mb={4}>
        <Box>
          <Heading number={1} title="Delivery Address" mb={0.5} />

          <Typography variant="body2" sx={{ color: "grey.600" }}>
            Choose where this order should be delivered.
          </Typography>
        </Box>

        {user ? (
          <Button
            color="primary"
            variant="outlined"
            onClick={handleAddNewAddress}
          >
            Add New Address
          </Button>
        ) : null}
      </FlexBetween>

      {!user ? (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              LinkComponent={Link}
              href={loginPath("/checkout-alternative")}
              sx={{ whiteSpace: "nowrap" }}
            >
              Sign in
            </Button>
          }
        >
          Guest checkout is not available. Sign in to use or save a delivery
          address before paying.
        </Alert>
      ) : null}

      {error && !openModal ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : null}

      {/* ADDRESS LIST SECTION */}
      {addresses.length === 0 ? (
        user ? (
          <Typography variant="body1" sx={{ color: "grey.600" }}>
            No saved delivery addresses yet. Add one to check out.
          </Typography>
        ) : null
      ) : (
        <Grid container spacing={3}>
          {addresses.map((item) => (
            <Grid size={{ md: 4, sm: 6, xs: 12 }} key={item.id}>
              <Controller
                name="address"
                control={control}
                render={({ field, fieldState: { error: fieldError } }) => (
                  <AddressCard
                    error={Boolean(fieldError)}
                    active={item.id === field.value}
                    onClick={() => field.onChange(item.id)}
                  >
                    <FlexBox position="absolute" top={5} right={5}>
                      <IconButton
                        size="small"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleEditDeliveryAddress(item);
                        }}
                      >
                        <ModeEditOutline fontSize="inherit" />
                      </IconButton>

                      <IconButton
                        size="small"
                        color="error"
                        disabled={deletingId === item.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDelete(item.id);
                        }}
                      >
                        <DeleteOutline fontSize="inherit" />
                      </IconButton>
                    </FlexBox>

                    <Typography noWrap variant="h6">
                      {item.name}
                    </Typography>
                    <Typography variant="body1">{item.street1}</Typography>
                    {item.street2 ? (
                      <Typography variant="body1">{item.street2}</Typography>
                    ) : null}
                    <Typography variant="body1">{item.phone}</Typography>
                    <Typography variant="body1">
                      {[item.city, item.state, item.country]
                        .filter(Boolean)
                        .join(", ")}
                    </Typography>
                  </AddressCard>
                )}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* SHOW DELIVERY ADDRESS FORM MODAL WHEN CLICK EDIT BUTTON */}
      {openModal ? (
        <DeliveryAddressForm
          deliveryAddress={editDeliveryAddress}
          handleCloseModal={toggleModal}
          handleSave={handleSaveDeliveryAddress}
          user={user}
          saving={saving}
          error={error}
        />
      ) : null}
    </Card>
  );
}
