"use client";

import { createContext, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";

// ============================================================
// Embed (embeddable shop) context.
//
// The standalone shop runs at "/" and the embeddable shop runs
// under "/embed". Everything below the embed layout is wrapped in an
// `EmbedProvider` with `basePath="/embed"`, so links and router calls
// rendered inside the embed stay inside the embed instead of leaking
// back to the full shop (which has the footer and full menu).
//
// Outside the embed the provider is absent, the default base path is
// "", and every helper below is a no-op, so the standalone shop is
// completely unaffected.
// ============================================================

const EmbedContext = createContext({ basePath: "" });

// Prefix an internal href with the embed base path. External links,
// hashes, protocol-relative URLs and already-prefixed hrefs are left
// untouched.
export function prefixEmbed(basePath, href) {
  if (!basePath || typeof href !== "string") return href;
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  if (href === basePath || href.startsWith(`${basePath}/`)) return href;
  return `${basePath}${href}`;
}

export function EmbedProvider({
  basePath = "",
  children
}) {
  return (
    <EmbedContext.Provider value={{ basePath }}>
      {children}
    </EmbedContext.Provider>
  );
}

// Returns the embed base path ("/embed" inside the embed, "" otherwise).
export function useEmbedBasePath() {
  return useContext(EmbedContext).basePath || "";
}

// Returns a function that resolves an internal href for the current
// context. Use it for imperative navigation, e.g.
//   const to = useEmbedHref();
//   router.push(to("/mini-cart"));
export function useEmbedHref() {
  const basePath = useEmbedBasePath();
  return useCallback(href => prefixEmbed(basePath, href), [basePath]);
}

// Returns router helpers whose push/replace resolve internal paths for
// the current context while preserving back/refresh.
//   const { push, replace, back } = useEmbedNavigation();
export function useEmbedNavigation() {
  const basePath = useEmbedBasePath();
  const router = useRouter();
  const push = useCallback(
    (href, options) => router.push(prefixEmbed(basePath, href), options),
    [router, basePath]
  );
  const replace = useCallback(
    (href, options) => router.replace(prefixEmbed(basePath, href), options),
    [router, basePath]
  );
  return { push, replace, back: router.back, refresh: router.refresh, prefetch: router.prefetch };
}
