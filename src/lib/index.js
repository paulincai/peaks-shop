import { createElement } from "react";
import { formatDistanceStrict } from "date-fns";

import DirhamSymbol from "icons/DirhamSymbol";

/**
 * GET THE DIFFERENCE DATE FORMAT
 * @param  DATE | NUMBER | STRING
 * @returns FORMATTED DATE STRING
 */

export function getDateDifference(date) {
  const distance = formatDistanceStrict(new Date(), new Date(date));
  return distance + " ago";
}

/**
 * RENDER THE PRODUCT PAGINATION INFO
 * @param page - CURRENT PAGE NUMBER
 * @param perPageProduct - PER PAGE PRODUCT LIST
 * @param totalProduct - TOTAL PRODUCT NUMBER
 * @returns
 */

export function renderProductCount(page, perPageProduct, totalProduct) {
  let startNumber = (page - 1) * perPageProduct;
  let endNumber = page * perPageProduct;
  if (endNumber > totalProduct) {
    endNumber = totalProduct;
  }
  return `Showing ${startNumber + 1}-${endNumber} of ${totalProduct} products`;
}

/**
 * CALCULATE PRICE WITH PRODUCT DISCOUNT THEN RETURN NEW PRODUCT PRICES
 * @param  price - PRODUCT PRICE
 * @param  discount - DISCOUNT PERCENT
 * @returns - RETURN NEW PRICE
 */

export function calculateDiscount(price, discount) {
  const afterDiscount = Number((price - price * (discount / 100)).toFixed(2));
  return currency(afterDiscount);
}

/**
 * FORMAT A PRICE IN AED, PREFIXED WITH THE OFFICIAL UAE DIRHAM SYMBOL
 * (U+20C3). RETURNS A REACT ELEMENT RATHER THAN A STRING BECAUSE THE SYMBOL
 * IS VECTOR ARTWORK: SYSTEM FONTS DO NOT YET RENDER U+20C3, SO AN INLINE SVG
 * IS THE ONLY WAY TO SHOW IT RELIABLY ON EVERY DEVICE.
 * @param  price - PRODUCT PRICE
 * @param  fraction - HOW MANY FRACTION WANT TO SHOW
 * @returns - PRICE ELEMENT WITH THE DIRHAM SYMBOL
 */

export function currency(price, fraction = 2) {
  return createElement(
    "span",
    { style: { whiteSpace: "nowrap" } },
    createElement(DirhamSymbol, { key: "symbol" }),
    formatAmount(price, fraction)
  );
}

/**
 * FORMAT A NUMERIC AMOUNT WITH GROUPING AND A FIXED NUMBER OF DECIMALS.
 * @param  price - AMOUNT TO FORMAT
 * @param  fraction - HOW MANY FRACTION WANT TO SHOW
 * @returns - FORMATTED NUMBER STRING, E.G. "1,234.50"
 */

function formatAmount(price, fraction = 2) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction
  }).format(price);
}

/**
 * BUILD THE INITIALS SHOWN IN AN AVATAR FROM A FULL NAME
 * @param name - FULL NAME STRING
 * @returns - ONE OR TWO UPPERCASE LETTERS, OR "?" WHEN EMPTY
 */

export function initials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}