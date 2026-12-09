"use client";

import { createContext, useContext } from "react";

// The dashboard navigation is fetched on the server (it needs the shopper's
// session and database counts) and handed to the client tree once. Both the
// desktop sidebar in the layout and the mobile drawer in DashboardHeader read
// the same groups from here, so the client bundle never imports the
// server-only user-dashboard reader.
const NavigationContext = createContext(null);

export function NavigationProvider({
  groups,
  children
}) {
  return <NavigationContext.Provider value={groups}>{children}</NavigationContext.Provider>;
}

export function useNavigationGroups() {
  return useContext(NavigationContext);
}
