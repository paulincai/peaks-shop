import connectDB from "lib/mongodb";
import { hashPosPin } from "lib/pos/pin";
import StoreSetting from "models/StoreSetting.model";

import { normalizeStoreSettingInput, toClientStoreSettings } from "./shared";

const SETTINGS_KEY = "default";

// Missing settings are not an error: checkout and the settings form both fall
// back to the defaults so a fresh database still renders a complete page.
export async function getStoreSettings() {
  await connectDB();

  const doc = await StoreSetting.findOne({ key: SETTINGS_KEY }).lean();

  return toClientStoreSettings(doc);
}

export async function updateStoreSettings(input) {
  const normalized = normalizeStoreSettingInput(input);

  if (normalized.error) {
    const error = new Error(normalized.error);
    error.code = normalized.error;
    throw error;
  }

  await connectDB();

  const existing = await StoreSetting.findOne({ key: SETTINGS_KEY })
    .select("posPinHash")
    .lean();

  if (
    normalized.fields.posLockEnabled === true &&
    !normalized.posPin &&
    !existing?.posPinHash
  ) {
    const error = new Error("pos_pin_required");
    error.code = "pos_pin_required";
    throw error;
  }

  const fields = { ...normalized.fields };

  if (normalized.posPin) {
    fields.posPinHash = await hashPosPin(normalized.posPin);
  }

  const update = {
    $set: fields,
    $setOnInsert: { key: SETTINGS_KEY },
  };

  if (normalized.posPin || normalized.fields.posLockEnabled !== undefined) {
    update.$inc = { posPinVersion: 1 };
  }

  const doc = await StoreSetting.findOneAndUpdate(
    { key: SETTINGS_KEY },
    update,
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    },
  ).lean();

  return toClientStoreSettings(doc);
}

export async function getPosLockState() {
  await connectDB();

  const doc = await StoreSetting.findOne({ key: SETTINGS_KEY })
    .select("posLockEnabled posPinHash posPinVersion")
    .lean();

  return {
    enabled: Boolean(doc?.posLockEnabled),
    hasPin: Boolean(doc?.posPinHash),
    pinHash: doc?.posPinHash || "",
    version: Number(doc?.posPinVersion) || 0,
  };
}

export {
  getDeliveryEstimate,
  includedVatAmount,
  isDubaiAddress,
  STORE_SETTING_DEFAULTS,
  toClientStoreSettings,
} from "./shared";
