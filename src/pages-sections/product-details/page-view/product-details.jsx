import Container from "@mui/material/Container";

// LOCAL CUSTOM COMPONENTS
import ProductIntro from "../product-intro";
import ProductReviews from "../product-reviews";
import RelatedProducts from "../related-products";
import FrequentlyBought from "../frequently-bought";

// ==============================================================

// ==============================================================

export default function ProductDetailsPageView(props) {
  const embedded = props.embedded ?? false;
  return (
    <Container className="mt-2 mb-2">
      {/* PRODUCT DETAILS INFO AREA */}
      <ProductIntro
        product={props.product}
        reviewSummary={props.reviewSummary}
      />

      {/* CUSTOMER REVIEWS */}
      <ProductReviews
        product={props.product}
        reviews={props.reviews}
        summary={props.reviewSummary}
        viewer={props.reviewViewer}
      />

      {/* FREQUENTLY BOUGHT PRODUCTS AREA */}
      {!embedded && <FrequentlyBought products={props.frequentlyBought} />}

      {/* RELATED PRODUCTS AREA */}
      <RelatedProducts products={props.relatedProducts} />
    </Container>
  );
}
