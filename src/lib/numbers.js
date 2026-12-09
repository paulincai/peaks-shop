// Shared numeric helpers for the dashboard readers. Kept dependency-free so both
// the platform reader (utils/__api__/dashboard) and the vendor reader
// (lib/dashboard) round money identically and cannot drift apart.

export function num(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
}

export function round2(value) {
  return Math.round(num(value) * 100) / 100;
}

// Orders store `amount` in the smallest currency unit (fils); the UI renders
// major units (AED). Convert at the reader boundary so admin and customer views
// agree instead of showing a 100x-inflated total.
export function minorToMajor(value) {
  return round2(num(value) / 100);
}
