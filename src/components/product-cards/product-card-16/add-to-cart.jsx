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

export default function AddToCart({ product }) {
  const { slug, title, thumbnail, price, id, sizes } = product;
  const { dispatch } = useCart();
  const { push } = useEmbedNavigation();
  const [isLoading, setIsLoading] = useState(false);
  const requiresSize = Array.isArray(sizes) && sizes.length > 0;
  const handleAddToCart = () => {
    if (requiresSize) {
      push(`/products/${slug}`);
      return;
    }

    setIsLoading(true);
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
      setIsLoading(false);
    }, 1000);
  };
  return (
    <Button
      color="primary"
      variant="outlined"
      loading={isLoading}
      onClick={handleAddToCart}
      sx={{
        padding: "3px",
      }}
    >
      <Add fontSize="small" />
    </Button>
  );
}
