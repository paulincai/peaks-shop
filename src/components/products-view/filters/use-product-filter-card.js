import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { debounce } from "lodash";

function readArray(value) {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function useProductFilterCard({
  minPrice = 0,
  maxPrice = 300,
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [prices, setPrices] = useState(() => {
    const raw = searchParams.get("prices");

    if (!raw) return [minPrice, maxPrice];

    try {
      const parsed = JSON.parse(raw);

      if (
        Array.isArray(parsed) &&
        parsed.length === 2 &&
        parsed.every((value) => Number.isFinite(Number(value)))
      ) {
        return [Number(parsed[0]), Number(parsed[1])];
      }
    } catch {
      // Fall through to the catalogue bounds.
    }

    return [minPrice, maxPrice];
  });
  const rating = useMemo(
    () => Number(searchParams.get("rating") || 0),
    [searchParams],
  );
  const colors = useMemo(
    () => readArray(searchParams.get("colors")),
    [searchParams],
  );
  const sales = useMemo(
    () => readArray(searchParams.get("sales")),
    [searchParams],
  );
  const brands = useMemo(
    () => readArray(searchParams.get("brands")),
    [searchParams],
  );

  const handleChangeSearchParams = useCallback(
    (key, value) => {
      if (!key) return;

      const params = new URLSearchParams(searchParams);

      if (value === "" || value === null || value === undefined) {
        params.delete(key);
      } else {
        params.set(key, value);
      }

      // Any filter change starts a new result set; keeping the old offset would
      // land the shopper on an empty page after narrowing the catalogue.
      if (key !== "page") params.delete("page");

      const query = params.toString();

      router.push(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [router, pathname, searchParams],
  );

  const debouncedChangePrice = useMemo(
    () =>
      debounce((values) => {
        handleChangeSearchParams("prices", JSON.stringify(values));
      }, 500),
    [handleChangeSearchParams],
  );

  useEffect(() => () => debouncedChangePrice.cancel(), [debouncedChangePrice]);

  const handleChangePrice = useCallback(
    (values) => {
      setPrices(values);
      debouncedChangePrice(values);
    },
    [debouncedChangePrice],
  );

  const toggleArrayValue = useCallback(
    (key, values, value) => {
      const next = values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value];

      handleChangeSearchParams(key, JSON.stringify(next));
    },
    [handleChangeSearchParams],
  );

  const resetPrices = useCallback(() => {
    setPrices([minPrice, maxPrice]);
  }, [minPrice, maxPrice]);

  return {
    sales,
    brands,
    rating,
    colors,
    prices,
    handleChangePrice,
    handleChangeColor: (value) => toggleArrayValue("colors", colors, value),
    handleChangeBrand: (value) => toggleArrayValue("brands", brands, value),
    handleChangeSales: (value) => toggleArrayValue("sales", sales, value),
    handleChangeSearchParams,
    resetPrices,
  };
}
