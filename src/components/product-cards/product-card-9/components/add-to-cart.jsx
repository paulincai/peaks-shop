"use client";

import { useState } from "react";
import { useEmbedNavigation } from "contexts/EmbedContext";

// MUI
import Add from "@mui/icons-material/Add";
import Button from "@mui/material/Button";

// GLOBAL CUSTOM HOOKS
import useCart from "hooks/useCart";

// CUSTOM DATA MODEL

// ==============================================================

// ==============================================================

export default function AddToCartButton({ product }) {
  const { thumbnail, title, price, id, slug, sizes } = product;
  const { dispatch } = useCart();
  const { push } = useEmbedNavigation();
  const [isLoading, setLoading] = useState(false);
  const requiresSize = Array.isArray(sizes) && sizes.length > 0;
  const handleAddToCart = () => {
    if (requiresSize) {
      push(`/products/${slug}`);
      return;
    }

    setLoading(true);
    setTimeout(() => {
      dispatch({
        type: "CHANGE_CART_AMOUNT",
        payload: {
          id,
          slug,
          price,
          title,
          thumbnail,
          qty: 1,
        },
      });
      push("/mini-cart", {
        scroll: false,
      });
      setLoading(false);
    }, 500);
  };
  return (
    <Button
      color="primary"
      loading={isLoading}
      variant="contained"
      sx={{
        padding: 0.5,
        minHeight: 0,
      }}
      onClick={handleAddToCart}
    >
      <Add fontSize="small" />
    </Button>
  );
}
