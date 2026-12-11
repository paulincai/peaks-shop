import Link from "components/smart-link";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import LazyImage from "components/LazyImage";

// LOCAL CUSTOM COMPONENTS
import AddToCart from "./add-to-cart";
import DiscountChip from "../discount-chip";

// CUSTOM UTILS LIBRARY FUNCTIONS
import { currency } from "lib";

// STYLED COMPONENTS
import { PriceText, StyledRoot } from "./styles";

// CUSTOM DATA MODEL

// ==============================================================

// ==============================================================

export default function ProductCard16({ product }) {
  const { slug, title, thumbnail, price, originalPrice, discount } = product;
  return (
    <StyledRoot>
      <Link href={`/products/${slug}`}>
        <div className="img-wrapper">
          <LazyImage alt={title} width={380} height={379} src={thumbnail} />
          {discount ? (
            <DiscountChip
              discount={discount}
              sx={{
                left: 20,
                top: 20,
              }}
            />
          ) : null}
        </div>
      </Link>

      <div className="content">
        <div>
          <Link href={`/products/${slug}`}>
            <Typography
              variant="h6"
              sx={{
                mb: 1,
              }}
            >
              {title}
            </Typography>
          </Link>

          <PriceText>
            {currency(price)}
            {originalPrice ? (
              <span className="base-price">{currency(originalPrice)}</span>
            ) : null}
          </PriceText>
        </div>

        {/* ADD TO CART BUTTON */}
        <AddToCart product={product} />
      </div>
    </StyledRoot>
  );
}
