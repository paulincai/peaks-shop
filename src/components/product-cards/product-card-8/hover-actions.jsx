"use client";

import { Fragment, useState } from "react";

// GLOBAL CUSTOM CONTEXT
import { useEmbedNavigation } from "contexts/EmbedContext";

// MUI ICON COMPONENTS
import Favorite from "@mui/icons-material/Favorite";
import FavoriteBorder from "@mui/icons-material/FavoriteBorder";
import AddShoppingCart from "@mui/icons-material/AddShoppingCart";

// CUSTOM COMPONENTS
import { FavoriteButton, AddToCartButton, QuickViewButton } from "./styles";

// CUSTOM DATA MODEL

// ==============================================================

// ==============================================================

export default function HoverActions({ product }) {
  const { slug } = product;
  const { push } = useEmbedNavigation();
  const [isFavorite, setFavorite] = useState(false);
  const handleFavorite = () => {
    setFavorite((state) => !state);
  };

  // Sizes now drive stock, so a card cannot pick a line by itself. Send the
  // shopper to the product page to choose an available size.
  const handleAddToCart = () => {
    push(`/products/${slug}`);
  };
  return (
    <Fragment>
      {/* ADD TO CART BUTTON */}
      <AddToCartButton className="product-actions" onClick={handleAddToCart}>
        <AddShoppingCart className="icon" fontSize="small" />
      </AddToCartButton>

      {/* PRODUCT FAVORITE BUTTON */}
      <FavoriteButton className="product-actions" onClick={handleFavorite}>
        {isFavorite ? (
          <Favorite className="icon" fontSize="small" color="primary" />
        ) : (
          <FavoriteBorder className="icon" fontSize="small" />
        )}
      </FavoriteButton>

      {/* PRODUCT QUICK VIEW BUTTON */}
      <div className="quick-view-btn">
        <QuickViewButton
          fullWidth
          size="large"
          color="dark"
          variant="contained"
          className="product-view-action"
          onClick={() =>
            push(`/products/${slug}/view`, {
              scroll: false,
            })
          }
        >
          Quick View
        </QuickViewButton>
      </div>
    </Fragment>
  );
}
