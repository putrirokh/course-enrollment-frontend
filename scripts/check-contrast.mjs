// WCAG contrast validator for the design tokens (Task 9).
//
// Usage:   node scripts/check-contrast.mjs
// Exit 0 = every declared pair meets its required minimum.
// Exit 1 = at least one pair fails (the failing ratio is printed).
//
// This is the automation behind "the palette is contrast-checked":
// instead of trusting eyeballs, every color pair used for text or
// meaningful UI is verified with the official WCAG relative
// luminance formula. Update PAIRS whenever tokens.css changes - the
// hex values are duplicated here on purpose, so the script runs on
// plain Node with no CSS parser or dependencies.
//
// WCAG minimums used (WCAG 2.2, criteria 1.4.3 and 1.4.11):
//   4.5:1  normal-size text
//   3:1    "non-text" UI that carries meaning (focus rings, borders
//          that identify components)

const PAIRS = [
  // Core reading surfaces
  { fg: "#1d2733", bg: "#ffffff", min: 4.5, why: "body text on page background" },
  { fg: "#55606c", bg: "#ffffff", min: 4.5, why: "muted text on page background" },
  { fg: "#1d2733", bg: "#f4f6f8", min: 4.5, why: "body text on surface (cards, rows)" },
  { fg: "#55606c", bg: "#f4f6f8", min: 4.5, why: "muted text on surface" },
  { fg: "#1d2733", bg: "#e8f0f7", min: 4.5, why: "body text on accent-soft (hover/selected)" },
  { fg: "#2c5f8a", bg: "#f4f6f8", min: 4.5, why: "accent link text on surface (course card titles)" },

  // Accent as link/button text and as a button background
  { fg: "#2c5f8a", bg: "#ffffff", min: 4.5, why: "accent as link text on background" },
  { fg: "#ffffff", bg: "#2c5f8a", min: 4.5, why: "text on accent (active nav, primary button)" },

  // Feedback colors used as text and as banner backgrounds
  { fg: "#b42318", bg: "#ffffff", min: 4.5, why: "error as text on background" },
  { fg: "#ffffff", bg: "#b42318", min: 4.5, why: "text on error (error banner)" },
  { fg: "#226b36", bg: "#ffffff", min: 4.5, why: "success as text on background" },

  // Non-text contrast: the focus ring against the page background
  { fg: "#2c5f8a", bg: "#ffffff", min: 3, why: "focus ring vs background (WCAG 1.4.11)" },
];

/** sRGB channel -> linear light value (WCAG 2.2 formula). */
function linearize(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrast(fg, bg) {
  const [lighter, darker] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

let failed = 0;
for (const { fg, bg, min, why } of PAIRS) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  if (!ok) {
    failed += 1;
  }
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${ratio.toFixed(2)}:1  (min ${min}:1)  ${fg} on ${bg}  - ${why}`,
  );
}

console.log(
  failed === 0
    ? `\nAll ${PAIRS.length} pairs pass.`
    : `\n${failed} pair(s) FAILED - fix the palette in src/styles/tokens.css.`,
);
process.exit(failed === 0 ? 0 : 1);
