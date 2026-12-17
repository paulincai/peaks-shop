"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import LockOutlined from "@mui/icons-material/LockOutlined";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import Button from "@mui/material/Button";

import { getSizeStock } from "lib/products/availability";
import { MAX_NOTE_LENGTH } from "lib/sales/constants";
import { MAX_POS_ITEMS } from "lib/sales/fields";
import { toMinorUnits } from "lib/stripe/cart";

import PageWrapper from "../../page-wrapper";
import ProductGrid from "./product-grid";
import SizePicker from "./size-picker";
import CartPanel from "./cart-panel";
import CardPayment from "./card-payment";
import SaleConfirmation from "./sale-confirmation";

const ERROR_MESSAGES = {
  invalid_items: "Add at least one valid item to the sale.",
  invalid_qty: "One or more quantities are invalid.",
  invalid_method: "Choose a payment method.",
  invalid_email: "Enter a valid customer email or leave it blank.",
  invalid_note: "Enter a valid giveaway note.",
  note_required: "Add a note explaining what happened to these items.",
  note_too_long: `The giveaway note is too long. Keep it under ${MAX_NOTE_LENGTH} characters.`,
  insufficient_stock:
    "Some items are no longer in stock. Update the cart and try again.",
  sale_failed: "The sale could not be recorded. Please try again.",
  pos_locked: "The POS is locked. Refresh the page and enter your PIN.",
  pos_lock_unconfigured:
    "The POS lock is not configured. Set a PIN in Site Settings.",
  unauthenticated: "Sign in again to use the POS.",
  forbidden: "You do not have permission to use the POS.",
};

function lineKey(line) {
  return `${line.productId}::${line.color}::${line.size}`;
}

function availableFor(product, size) {
  if (size) return getSizeStock(product, size);

  return Number(product?.stock) || 0;
}

function unitPriceFor(product) {
  const sale = product.salePrice;

  return sale !== null && sale !== undefined && sale < product.price
    ? sale
    : product.price;
}

export default function PosPageView({
  shopSlug,
  products = [],
  lockEnabled = false,
}) {
  const router = useRouter();

  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [chargeMethod, setChargeMethod] = useState("cash");
  const [customerEmail, setCustomerEmail] = useState("");
  const [giveawayNote, setGiveawayNote] = useState("");
  const [pickerProduct, setPickerProduct] = useState(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [sale, setSale] = useState(null);
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [locking, setLocking] = useState(false);

  const cartTotal = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPrice * line.qty, 0),
    [cart],
  );
  const cartCount = useMemo(
    () => cart.reduce((count, line) => count + line.qty, 0),
    [cart],
  );
  // Minor-unit total computed line by line, exactly matching the server's
  // calculateSaleAmount, so the Elements amount and the captured intent agree.
  const cartMinor = useMemo(
    () =>
      cart.reduce(
        (sum, line) => sum + toMinorUnits(line.unitPrice) * line.qty,
        0,
      ),
    [cart],
  );
  const itemsPayload = useMemo(
    () =>
      cart.map((line) => ({
        productId: line.productId,
        title: line.title,
        color: line.color,
        size: line.size,
        qty: line.qty,
      })),
    [cart],
  );

  const addLine = (product, size) => {
    setStatus(null);

    const available = availableFor(product, size);

    if (available <= 0) {
      setStatus({
        severity: "warning",
        message: `${product.name} is out of stock${size ? ` in ${size}` : ""}.`,
      });
      return;
    }

    const line = {
      productId: product.id,
      title: product.name,
      color: product.color || "",
      size: size || "",
      unitPrice: unitPriceFor(product),
      qty: 1,
      available,
    };
    const key = lineKey(line);

    setCart((current) => {
      const existing = current.find((entry) => lineKey(entry) === key);

      if (existing) {
        if (existing.qty >= existing.available) return current;

        return current.map((entry) =>
          lineKey(entry) === key
            ? { ...entry, qty: entry.qty + 1, available }
            : entry,
        );
      }

      if (current.length >= MAX_POS_ITEMS) return current;

      return [...current, line];
    });
  };

  const handleSelect = (product) => {
    if ((product.sizes || []).length > 0) {
      setPickerProduct(product);
      return;
    }

    addLine(product, "");
  };

  const handlePickSize = (size) => {
    if (pickerProduct) addLine(pickerProduct, size);

    setPickerProduct(null);
  };

  const changeQty = (line, delta) => {
    setCart((current) =>
      current.map((entry) => {
        if (lineKey(entry) !== lineKey(line)) return entry;

        const next = Math.min(Math.max(entry.qty + delta, 1), entry.available);

        return { ...entry, qty: next };
      }),
    );
  };

  const removeLine = (line) => {
    setCart((current) =>
      current.filter((entry) => lineKey(entry) !== lineKey(line)),
    );
  };

  const resetCart = () => {
    setCart([]);
    setCustomerEmail("");
    setGiveawayNote("");
    setStatus(null);
  };

  const applyStockFailures = (failures) => {
    if (!Array.isArray(failures) || failures.length === 0) {
      setStatus({
        severity: "error",
        message: ERROR_MESSAGES.insufficient_stock,
      });
      return;
    }

    const described = failures.map((failure) => {
      const line = cart.find(
        (entry) =>
          entry.productId === failure.productId &&
          (!failure.size || entry.size === failure.size),
      );
      const name = line?.title || "Item";
      const size = failure.size ? ` (${failure.size})` : "";
      const available =
        typeof failure.available === "number"
          ? ` Only ${failure.available} left.`
          : "";

      return `${name}${size}${available}`;
    });

    setStatus({
      severity: "error",
      message: `Stock conflict: ${described.join("; ")} Update the cart and try again.`,
    });
  };

  const handleCharge = async () => {
    if (cart.length === 0) return;

    setStatus(null);

    if (chargeMethod === "card") {
      setCardOpen(true);
      return;
    }

    if (chargeMethod === "giveaway" && !giveawayNote.trim()) {
      setStatus({
        severity: "error",
        message: ERROR_MESSAGES.note_required,
      });
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/pos/sale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug,
          chargeMethod,
          items: itemsPayload,
          customerEmail: customerEmail.trim() || undefined,
          note:
            chargeMethod === "giveaway" ? giveawayNote.trim() : undefined,
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (data?.error === "insufficient_stock") {
          applyStockFailures(data.items);
          return;
        }

        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[data?.error] ||
            "The sale could not be completed. Please try again.",
        });
        return;
      }

      setSale(data.sale);
      resetCart();
      router.refresh();
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCardSuccess = (completedSale) => {
    setCardOpen(false);
    setSale(completedSale);
    resetCart();
    router.refresh();
  };

  const handleLock = async () => {
    setStatus(null);
    setLocking(true);

    try {
      const response = await fetch("/api/pos/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopSlug }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message:
            ERROR_MESSAGES[data?.error] ||
            "The POS could not be locked. Please try again.",
        });
        return;
      }

      router.refresh();
    } catch {
      setStatus({
        severity: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setLocking(false);
    }
  };

  if (sale) {
    return (
      <SaleConfirmation
        shopSlug={shopSlug}
        sale={sale}
        onReset={() => {
          setSale(null);
          setChargeMethod("cash");
          setGiveawayNote("");
        }}
      />
    );
  }

  return (
    <PageWrapper
      title="Point of Sale"
      action={
        lockEnabled ? (
          <Button
            size="small"
            variant="outlined"
            color="info"
            startIcon={<LockOutlined />}
            loading={locking}
            onClick={handleLock}
          >
            Lock POS
          </Button>
        ) : null
      }
    >
      {status ? (
        <Alert
          severity={status.severity}
          onClose={() => setStatus(null)}
          sx={{ mb: 2 }}
        >
          {status.message}
        </Alert>
      ) : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <ProductGrid
            products={products}
            search={search}
            onSearchChange={setSearch}
            onSelect={handleSelect}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <CartPanel
            cart={cart}
            cartTotal={cartTotal}
            cartMinor={cartMinor}
            cartCount={cartCount}
            chargeMethod={chargeMethod}
            onChargeMethodChange={setChargeMethod}
            customerEmail={customerEmail}
            onCustomerEmailChange={setCustomerEmail}
            giveawayNote={giveawayNote}
            onGiveawayNoteChange={setGiveawayNote}
            onChangeQty={changeQty}
            onRemove={removeLine}
            onCharge={handleCharge}
            submitting={submitting}
          />
        </Grid>
      </Grid>

      <SizePicker
        product={pickerProduct}
        onPick={handlePickSize}
        onClose={() => setPickerProduct(null)}
      />

      {cardOpen ? (
        <CardPayment
          shopSlug={shopSlug}
          items={itemsPayload}
          total={cartTotal}
          amountMinor={cartMinor}
          customerEmail={customerEmail.trim()}
          onSuccess={handleCardSuccess}
          onCancel={() => setCardOpen(false)}
        />
      ) : null}
    </PageWrapper>
  );
}
