// Shared empty-state copy for data tables and lists. Kept in its own module with
// no imports so server components can reuse the string without pulling in the
// MUI-based table components (which call `styled()` at module scope and cannot be
// evaluated on the server).
export const NO_DATA_MESSAGE = "No items in the table";
