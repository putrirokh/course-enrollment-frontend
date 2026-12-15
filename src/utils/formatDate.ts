// ISO timestamp -> a readable local date, e.g. "14 Dec 2026".
// `undefined` locale = the visitor's own locale (correct for
// international users by default).

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
