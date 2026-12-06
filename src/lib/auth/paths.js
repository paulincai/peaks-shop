// The logout route is referenced from several places: the browser navigation
// target, the id-token cookie path scope, and the dashboard/account menus. Keep
// a single source of truth so the cookie scope cannot silently drift from the
// route that reads it.
export const LOGOUT_PATH = "/api/auth/logout";

// Single source of truth for the post-login return target, so the `next` param
// name/encoding cannot drift between the server components that build it.
export function loginPath(next) {
  const target = typeof next === "string" && next.startsWith("/") ? next : "/";

  return `/login?next=${encodeURIComponent(target)}`;
}
