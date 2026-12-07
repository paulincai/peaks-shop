import Container from "@mui/material/Container";

// LOCAL CUSTOM COMPONENTS
import ProductTabs from "../product-tabs";
import ProductIntro from "../product-intro";
import ProductReviews from "../product-reviews";
import AvailableShops from "../available-shops";
import RelatedProducts from "../related-products";
import FrequentlyBought from "../frequently-bought";
import ProductDescription from "../product-description";

// CUSTOM DATA MODEL


// ==============================================================


// ==============================================================

export default function ProductDetailsPageView(props) {
  const embedded = props.embedded ?? false;
  return <Container className="mt-2 mb-2">
      {/* PRODUCT DETAILS INFO AREA */}
      <ProductIntro product={props.product} embedded={embedded} />

      {/* PRODUCT DESCRIPTION AND REVIEW */}
      <ProductTabs description={<ProductDescription />} reviews={<ProductReviews />} embedded={embedded} />

      {/* FREQUENTLY BOUGHT PRODUCTS AREA */}
      {!embedded && <FrequentlyBought products={props.frequentlyBought} />}

      {/* AVAILABLE SHOPS AREA */}
      {!embedded && <AvailableShops />}

      {/* RELATED PRODUCTS AREA */}
      <RelatedProducts products={props.relatedProducts} />
    </Container>;
}
