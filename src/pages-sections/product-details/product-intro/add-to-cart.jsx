"use client";

import { useState } from "react";
import LoadingButton from "@mui/lab/LoadingButton";

// GLOBAL CUSTOM CONTEXT
import { useEmbedNavigation } from "contexts/EmbedContext";

// GLOBAL CUSTOM HOOK
import useCart from "hooks/useCart";

// CUSTOM UTILS
import { isProductAvailable, normalizeSizes } from "lib/products/availability";

// ================================================================

// ================================================================

export default function AddToCart({ product, selectedSize = "" }) {
  const { id, price, title, slug, thumbnail, color } = product;
  const { push } = useEmbedNavigation();
  const [isLoading, setLoading] = useState(false);
  const { dispatch } = useCart();

  // A sized product needs an in-stock size chosen before it can be added; a
  // legacy product without size rows falls back to its scalar stock.
  const hasSizes = normalizeSizes(product).length > 0;
  const available = isProductAvailable(product);
  const canAdd = available && (!hasSizes || Boolean(selectedSize));

  const handleAddToCart = () => {
    if (!canAdd) return;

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
          color: color || "",
          size: selectedSize || "",
          qty: 1,
        },
      });
      push("/mini-cart", {
        scroll: false,
      });
      setLoading(false);
    }, 500);
  };

  let label = "Add to Cart";

  if (!available) {
    label = "Not available";
  } else if (hasSizes && !selectedSize) {
    label = "Select a size";
  }

  return (
    <LoadingButton
      color="primary"
      variant="contained"
      loading={isLoading}
      disabled={!canAdd}
      onClick={handleAddToCart}
      sx={{
        mb: 4.5,
        px: "1.75rem",
        height: 40,
      }}
    >
      {label}
    </LoadingButton>
  );
}
