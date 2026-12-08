import Link from "components/smart-link";

// GLOBAL CUSTOM COMPONENTS
import LazyImage from "components/LazyImage";

// LOCAL CUSTOM COMPONENTS
import HoverActions from "./hover-actions";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
import { isProductAvailable } from "lib/products/availability";

// STYLED COMPONENTS
import { Card, CardMedia, CardContent } from "./styles";

// CUSTOM DATA MODEL

// ==============================================================

// ==============================================================

export default function ProductCard8({ product }) {
  const { slug, title, price, thumbnail, categories } = product;
  const available = isProductAvailable(product);
  return (
    <Card>
      <CardMedia>
        <Link href={`/products/${slug}`}>
          <LazyImage
            width={300}
            height={300}
            src={thumbnail}
            alt="category"
            className="product-img"
          />
        </Link>

        <HoverActions product={product} />
      </CardMedia>

      <CardContent>
        {/* PRODUCT CATEGORY */}
        {categories.length > 0 ? (
          <p className="category">{categories[0]}</p>
        ) : null}

        {/* PRODUCT TITLE / NAME */}
        <p className="title">{title}</p>

        {/* PRODUCT PRICE */}
        <h4 className="price">{currency(price)}</h4>

        {/* SOLD OUT STATE */}
        {!available ? (
          <p style={{ margin: 0, fontSize: 12, color: "#9e9e9e" }}>Sold out</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
