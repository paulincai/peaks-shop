import Link from "components/smart-link";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import LazyImage from "components/LazyImage";

// LOCAL CUSTOM COMPONENTS
import DiscountChip from "../discount-chip";
import ProductTags from "./components/tags";
import AddToCartButton from "./components/add-to-cart";
import FavoriteButton from "./components/favorite-button";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

// CUSTOM DATA MODEL

// STYLED COMPONENT
import { ContentWrapper, Wrapper } from "./styles";

// ===========================================================

// ===========================================================

export default function ProductCard9({ product }) {
  const { thumbnail, title, price, originalPrice, discount, slug, tags } =
    product;
  return (
    <Wrapper>
      {/* PRODUCT FAVORITE BUTTON */}
      <FavoriteButton />

      <ContentWrapper>
        <div className="img-wrapper">
          {/* DISCOUNT PERCENT CHIP IF AVAILABLE */}
          <DiscountChip discount={discount} />

          {/* PRODUCT IMAGE / THUMBNAIL */}
          <LazyImage src={thumbnail} alt={title} width={500} height={500} />
        </div>

        <div className="content">
          <div>
            {/* PRODUCT TAG LIST */}
            <ProductTags tags={Array.isArray(tags) ? tags.slice(0, 3) : []} />

            {/* PRODUCT TITLE / NAME */}
            <Link href={`/products/${slug}`}>
              <Typography
                variant="h5"
                sx={{
                  mt: 1,
                  mb: 2,
                }}
              >
                {title}
              </Typography>
            </Link>

            {/* PRODUCT PRICE */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography color="primary" fontWeight={600}>
                {currency(price)}
              </Typography>
              {originalPrice ? (
                <Box component="del" sx={{ fontSize: 12, color: "grey.600" }}>
                  {currency(originalPrice)}
                </Box>
              ) : null}
            </Box>
          </div>

          {/* PRODUCT ADD TO CART BUTTON */}
          <AddToCartButton product={product} />
        </div>
      </ContentWrapper>
    </Wrapper>
  );
}
