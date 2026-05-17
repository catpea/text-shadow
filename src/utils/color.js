// ─── Colour Utilities ─────────────────────────────────────────────────────────
// All functions accept and return lowercase 6-digit hex strings (#rrggbb)
// unless documented otherwise.
// ─────────────────────────────────────────────────────────────────────────────

import { clamp, round } from './math.js';

/**
 * Normalises any string to a lowercase 6-digit hex colour.
 * Accepts #rgb, #rrggbb, or bare hex digits; returns `fallback` on failure.
 */
export function normalizeHex(value, fallback = "#ffffff") {
  const input = String(value ?? "").trim();
  const raw = input.startsWith("#") ? input.slice(1) : input;
  if (/^[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw.split("").map(c => c + c).join("")}`.toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw}`.toLowerCase();
  return fallback;
}

/** Parses a hex colour into separate R, G, B channels (0–255 each). */
export function hexToRgb(hex) {
  const n = normalizeHex(hex);
  return {
    r: parseInt(n.slice(1, 3), 16),
    g: parseInt(n.slice(3, 5), 16),
    b: parseInt(n.slice(5, 7), 16),
  };
}

/** Converts an {r, g, b} object (0–255) back to a 6-digit hex string. */
export function rgbToHex({ r, g, b }) {
  const part = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/**
 * Linear interpolation between two hex colours.
 * amount=0 returns a, amount=1 returns b.
 */
export function mixHex(a, b, amount = 0.5) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  const t = clamp(amount, 0, 1);
  return rgbToHex({
    r: x.r + (y.r - x.r) * t,
    g: x.g + (y.g - x.g) * t,
    b: x.b + (y.b - x.b) * t,
  });
}

/** Returns a CSS rgba() string. alpha is clamped to [0, 1]. */
export function rgba(hex, alpha = 1) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${round(clamp(alpha, 0, 1), 3)})`;
}

/** Converts HSL (hue 0–360, saturation 0–100, lightness 0–100) to hex. */
export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  // Select the correct RGB sector based on the hue
  const [r1, g1, b1] =
    h < 60  ? [c, x, 0] :
    h < 120 ? [x, c, 0] :
    h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] :
    h < 300 ? [x, 0, c] :
              [c, 0, x];
  return rgbToHex({ r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 });
}

/** WCAG 2.1 relative luminance. Returns 0.0 (black) to 1.0 (white). */
export function luminance(hex) {
  const lin = v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.1 contrast ratio between two colours. Ranges from 1:1 to 21:1. */
export function contrastRatio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
