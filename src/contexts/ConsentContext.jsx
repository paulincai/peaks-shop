"use client";

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeConsent,
  writeStoredConsent,
} from "lib/consent";

const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

export const ConsentContext = createContext(null);

export default function ConsentProvider({ children }) {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot,
  );
  // False during SSR and the hydration render, true afterwards. This keeps the
  // banner out of the server HTML so returning visitors never see it flash.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  const save = useCallback((analytics) => {
    writeStoredConsent(analytics);
    setSettingsOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      loaded: consent !== null,
      analytics: consent?.analytics === true,
      bannerOpen: hydrated && (settingsOpen || consent === null),
      acceptAll: () => save(true),
      rejectNonEssential: () => save(false),
      openSettings: () => setSettingsOpen(true),
    }),
    [consent, hydrated, settingsOpen, save],
  );

  return (
    <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
  );
}
