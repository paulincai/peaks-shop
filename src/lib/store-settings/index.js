import connectDB from "lib/mongodb";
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

  const doc = await StoreSetting.findOneAndUpdate(
    { key: SETTINGS_KEY },
    { $set: normalized.fields, $setOnInsert: { key: SETTINGS_KEY } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      runValidators: true,
    },
  ).lean();

  return toClientStoreSettings(doc);
}

export {
  getDeliveryEstimate,
  includedVatAmount,
  isDubaiAddress,
  STORE_SETTING_DEFAULTS,
  toClientStoreSettings,
} from "./shared";
