// Dependency-free store settings values and helpers, shared by the server
// loader, the settings API and the checkout client components.

export const STORE_SETTING_DEFAULTS = Object.freeze({
  localDeliveryDays: 2,
  nationalDeliveryDays: 5,
  vatRate: 5,
  shippingCharge: 0,
});

export const POS_PIN_LENGTH = 4;
export const POS_PIN_PATTERN = /^\d{4}$/;

export function isValidPosPin(value) {
  return typeof value === "string" && POS_PIN_PATTERN.test(value);
}

const FIELD_LIMITS = {
  localDeliveryDays: { min: 0, max: 60 },
  nationalDeliveryDays: { min: 0, max: 120 },
  vatRate: { min: 0, max: 100 },
  shippingCharge: { min: 0, max: 10000 },
};

function numberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

// Normalizes a settings payload for persistence. Every field is optional so a
// partial update cannot reset values the form did not send, but any supplied
// field must be a number inside its configured range.
export function normalizeStoreSettingInput(body) {
  if (!body || typeof body !== "object") return { error: "invalid_request" };

  const fields = {};

  for (const [field, limits] of Object.entries(FIELD_LIMITS)) {
    if (body[field] === undefined) continue;

    const value = numberOrNull(body[field]);

    if (value === null) return { error: `${field}_invalid` };
    if (value < limits.min || value > limits.max) {
      return { error: `${field}_out_of_range` };
    }

    fields[field] = value;
  }

  if (body.posLockEnabled !== undefined) {
    if (typeof body.posLockEnabled !== "boolean") {
      return { error: "posLockEnabled_invalid" };
    }

    fields.posLockEnabled = body.posLockEnabled;
  }

  let posPin;

  if (body.posPin !== undefined && body.posPin !== null && body.posPin !== "") {
    if (!isValidPosPin(body.posPin)) return { error: "posPin_invalid" };

    posPin = body.posPin;
  }

  return { fields, posPin };
}

// Projects a stored document (or a missing one) into the plain shape the
// checkout page and settings form consume.
export function toClientStoreSettings(doc) {
  return {
    localDeliveryDays:
      numberOrNull(doc?.localDeliveryDays) ??
      STORE_SETTING_DEFAULTS.localDeliveryDays,
    nationalDeliveryDays:
      numberOrNull(doc?.nationalDeliveryDays) ??
      STORE_SETTING_DEFAULTS.nationalDeliveryDays,
    vatRate: numberOrNull(doc?.vatRate) ?? STORE_SETTING_DEFAULTS.vatRate,
    shippingCharge:
      numberOrNull(doc?.shippingCharge) ??
      STORE_SETTING_DEFAULTS.shippingCharge,
    posLockEnabled: doc?.posLockEnabled === true,
    hasPosPin: Boolean(doc?.posPinHash),
  };
}

// Dubai deliveries use the local estimate; every other UAE address uses the
// national estimate. City is the field shoppers usually fill in, so state is
// accepted as a fallback.
export function isDubaiAddress(address) {
  const value = `${address?.city || ""} ${address?.state || ""}`
    .toLowerCase()
    .trim();

  return value.includes("dubai");
}

export function getDeliveryEstimate(address, settings) {
  const local = isDubaiAddress(address);
  const days = local
    ? (settings?.localDeliveryDays ?? STORE_SETTING_DEFAULTS.localDeliveryDays)
    : (settings?.nationalDeliveryDays ??
      STORE_SETTING_DEFAULTS.nationalDeliveryDays);

  return {
    local,
    days,
    label: local ? "Local delivery (Dubai)" : "National delivery (UAE)",
  };
}

// VAT is already baked into the shelf prices, so the tax portion is extracted
// from the gross total instead of being added on top.
export function includedVatAmount(grossAmount, vatRate) {
  const rate = Number(vatRate);

  if (!Number.isFinite(rate) || rate <= 0) return 0;

  return Number((grossAmount - grossAmount / (1 + rate / 100)).toFixed(2));
}
