// Shared sale constraints used by both the server-side Sale model and the
// dependency-free client validators/UI. Keep this module free of mongoose and
// other server-only imports so it can be bundled into client components.

export const SALE_CHARGE_METHODS = ["cash", "card", "other", "giveaway"];
export const MAX_NOTE_LENGTH = 500;
