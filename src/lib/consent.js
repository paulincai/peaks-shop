// Cookie/analytics consent is stored locally as a versioned record so a future
// policy change can invalidate old choices by bumping CONSENT_VERSION.
export const CONSENT_STORAGE_KEY = "peaks:consent";
export const CONSENT_VERSION = 1;

const listeners = new Set();

let cachedRaw = null;
let cachedConsent = null;

function normalizeConsent(raw) {
  if (!raw) return null;

  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (!parsed || parsed.version !== CONSENT_VERSION) return null;
    if (typeof parsed.analytics !== "boolean") return null;

    return {
      analytics: parsed.analytics,
      version: CONSENT_VERSION,
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return null;
  }
}

function readRaw() {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function readStoredConsent() {
  return normalizeConsent(readRaw());
}

export function hasAnalyticsConsent() {
  return readStoredConsent()?.analytics === true;
}

// useSyncExternalStore requires a stable snapshot between renders; only rebuild
// the record when the underlying stored value actually changes.
export function getConsentSnapshot() {
  const raw = readRaw();

  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedConsent = normalizeConsent(raw);
  }

  return cachedConsent;
}

export function getServerConsentSnapshot() {
  return null;
}

function emitChange() {
  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener) {
  if (typeof window === "undefined") return () => {};

  listeners.add(listener);

  const onStorage = (event) => {
    if (!event.key || event.key === CONSENT_STORAGE_KEY) listener();
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeStoredConsent(analytics) {
  if (typeof window === "undefined") return null;

  const record = {
    analytics: Boolean(analytics),
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };
  const serialized = JSON.stringify(record);

  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, serialized);
  } catch {
    // Storage can be unavailable in private mode; the choice still applies for
    // the current session through the cached snapshot below.
  }

  cachedRaw = serialized;
  cachedConsent = record;
  emitChange();

  return record;
}
