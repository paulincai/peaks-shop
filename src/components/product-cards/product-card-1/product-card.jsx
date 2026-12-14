import Link from "components/smart-link";
import Rating from "@mui/material/Rating";
import IconButton from "@mui/material/IconButton";
import RemoveRedEye from "@mui/icons-material/RemoveRedEye";

// LOCAL CUSTOM COMPONENTS
import AddToCart from "./add-to-cart";
import ProductPrice from "../product-price";
import ProductTitle from "../product-title";
import DiscountChip from "../discount-chip";
import FavoriteButton from "./favorite-button";
import ProductImageGallery from "./image-gallery";

// STYLED COMPONENTS
import { ImageWrapper, ContentWrapper, StyledCard, HoverIconWrapper } from "./styles";

// CUSTOM DATA MODEL


// ========================================================


// ========================================================

export default function ProductCard1({
  product,
  showProductSize,
  showRating = true,
  sx
}) {
  const {
    slug,
    title,
    price,
    thumbnail,
    images,
    rating,
    discount
  } = product;
  return <StyledCard elevation={6} sx={sx}>
      <ImageWrapper>
        {/* DISCOUNT PERCENT CHIP IF AVAILABLE */}
        <DiscountChip discount={discount} />

        {/* HOVER ACTION ICONS */}
        <HoverIconWrapper className="hover-box">
          <Link href={`/products/${slug}/view`} scroll={false}>
            <IconButton color="inherit">
              <RemoveRedEye fontSize="small" color="inherit" />
            </IconButton>
          </Link>

          <FavoriteButton />
        </HoverIconWrapper>

        {/* PRODUCT IMAGE GALLERY / THUMBNAILS */}
        <ProductImageGallery
          href={`/products/${slug}`}
          images={images?.length ? images : [thumbnail]}
          title={title}
        />
      </ImageWrapper>

      <ContentWrapper>
        <div className="content">
          {/* PRODUCT NAME / TITLE */}
          <ProductTitle title={title} slug={slug} />

          {/* PRODUCT RATINGS IF AVAILABLE */}
          {showRating && <Rating size="small" value={rating} color="warn" readOnly />}

          {/* PRODUCT SIZE IF AVAILABLE */}
          {showProductSize ? <p className="size">Liter</p> : null}

          {/* PRODUCT PRICE WITH DISCOUNT */}
          <ProductPrice discount={discount} price={price} />
        </div>

        {/* ADD TO CART BUTTON */}
        <AddToCart product={product} />
      </ContentWrapper>
    </StyledCard>;
}