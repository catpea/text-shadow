// ─── Math Utilities ───────────────────────────────────────────────────────────
// Pure functions with no side effects or external dependencies.
// ─────────────────────────────────────────────────────────────────────────────

/** Clamps value to the closed interval [min, max]. */
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Rounds value to `precision` decimal places. */
export const round = (value, precision = 2) => Number(value.toFixed(precision));

/** Converts radians to degrees. */
export const toDeg = radians => radians * 180 / Math.PI;

/**
 * Converts a compass angle (degrees) to a unit direction vector.
 *
 * Coordinate convention matches CSS: 0° = right (+x), 90° = down (+y).
 * The returned object also carries the normalised angle for display purposes.
 */
export function lightVector(angle) {
  const radians = Number(angle) * Math.PI / 180;
  return {
    x: Math.cos(radians),
    y: Math.sin(radians),
    angle: ((Number(angle) % 360) + 360) % 360,
  };
}

/**
 * Builds a single CSS text-shadow token: "Xpx Ypx BLURpx COLOR".
 * Negative blur values are clamped to 0 — CSS does not allow them.
 */
export function shadowEntry(x, y, blur, color) {
  return `${round(x)}px ${round(y)}px ${round(Math.max(0, blur))}px ${color}`;
}
