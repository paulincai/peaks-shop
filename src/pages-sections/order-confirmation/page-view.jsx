"use client";

import { Suspense } from "react";
import Link from "components/smart-link";
import Image from "next/image";

// MUI
import Card from "@mui/material/Card";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import { styled } from "@mui/material/styles";

// LOCAL CUSTOM COMPONENT
import PaymentStatus from "./payment-status";
import PurchaseTracker from "components/analytics/purchase-tracker";

// STYLED COMPONENT
const Wrapper = styled(Card)(({ theme }) => ({
  margin: "auto",
  padding: "3rem",
  maxWidth: "630px",
  textAlign: "center",
  h1: {
    marginTop: "1.5rem",
    lineHeight: 1.1,
    fontSize: 30,
    fontWeight: 600,
  },
  p: {
    color: theme.palette.grey[800],
    marginTop: "0.3rem",
  },
}));
const StyledButton = styled(Button)({
  marginTop: "2rem",
  padding: "11px 24px",
});
export default function OrderConfirmationPageView() {
  return (
    <Container className="mt-2 mb-5">
      <Wrapper>
        <Image
          width={116}
          height={116}
          alt="complete"
          src="/assets/images/illustrations/party-popper.svg"
        />
        <h1>Your order is completed!</h1>
        <p>You will be receiving confirmation email with order details.</p>

        <Suspense fallback={null}>
          <PaymentStatus />
        </Suspense>

        <PurchaseTracker />

        <StyledButton
          color="primary"
          disableElevation
          variant="contained"
          className="button-link"
          LinkComponent={Link}
          href="/"
        >
          Browse products
        </StyledButton>
      </Wrapper>
    </Container>
  );
}
