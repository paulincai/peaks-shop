"use client";

import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import LoadingButton from "@mui/lab/LoadingButton";
import { useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// GLOBAL CUSTOM COMPONENTS
import { FormProvider } from "components/form-hook";

// LOCAL CUSTOM COMPONENTS
import Heading from "./heading";
import DeliveryEstimate from "./delivery-estimate";
import DeliveryAddresses from "./delivery-addresses";
import Voucher from "./payments/voucher";
import PaymentForm from "./payments/payment-form";

const validationSchema = yup.object().shape({
  voucher: yup.string(),
  address: yup.string().required("Delivery address is required"),
  cardHolderName: yup.string().required("Name is required"),
  cardNo: yup.string().required("Card No is required"),
  cardExpiry: yup.string().required("Expiry is required"),
  cardCVC: yup.string().required("CVC is required"),
});

export default function CheckoutForm({
  deliveryAddresses,
  storeSettings,
  user,
}) {
  const initialValues = {
    address: "",
    voucher: "",
    cardNo: "",
    cardCVC: "",
    cardExpiry: "",
    // The profile is the only real source for the shopper's name, so seed the
    // cardholder field from it instead of leaving an empty demo value.
    cardHolderName: user?.name || "",
  };
  const methods = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(validationSchema),
    mode: "onTouched",
  });
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // The address is the only step that gates payment. A shopper can fill the
  // card fields first, but the order cannot be submitted until an address has
  // been selected or saved.
  const selectedAddress = useWatch({ control, name: "address" });
  const handleSubmitForm = handleSubmit((values) => {
    alert(JSON.stringify(values, null, 2));
  });

  return (
    <FormProvider methods={methods} onSubmit={handleSubmitForm}>
      <DeliveryAddresses deliveryAddresses={deliveryAddresses} user={user} />

      <DeliveryEstimate
        deliveryAddresses={deliveryAddresses}
        storeSettings={storeSettings}
      />

      <Card
        sx={{
          p: 3,
          mb: 3,
        }}
      >
        <Heading number={3} title="Payment Details" />

        {!selectedAddress ? (
          <Alert severity="info" sx={{ mb: 3 }}>
            Select or add a complete delivery address before continuing to
            payment.
          </Alert>
        ) : null}

        <PaymentForm />

        <Voucher />

        <LoadingButton
          size="large"
          type="submit"
          color="primary"
          variant="contained"
          loading={isSubmitting}
          disabled={!selectedAddress}
        >
          Place Order
        </LoadingButton>
      </Card>
    </FormProvider>
  );
}
