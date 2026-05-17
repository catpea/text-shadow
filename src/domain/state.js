// ─── Application State ────────────────────────────────────────────────────────
// Defines the shape of the global state tree and the factory functions that
// produce a fresh copy of it.  Model-specific parameter defaults live in
// effects.js; this file only owns the global fields.
// ─────────────────────────────────────────────────────────────────────────────

import { EFFECTS } from './effects.js';

// ─── Font stacks ──────────────────────────────────────────────────────────────
// Keys are the values used in state.fontFamily.
// To add a new font, add an entry here and an <option> in ShadowControls.

export const FONT_STACKS = {
  system:  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  impact:  "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",
  serif:   "Georgia, 'Times New Roman', serif",
  script:  "'Brush Script MT', 'Segoe Script', cursive",
  mono:    "'SFMono-Regular', Consolas, 'Liberation Mono', monospace",
  display: "'Arial Black', 'Arial Bold', Gadget, sans-serif",
};

// ─── Global defaults ──────────────────────────────────────────────────────────
// These are the values the editor resets to when the user clicks "Reset".
// model-specific params (state.params[effectId]) are built separately.

export const BASE_STATE = Object.freeze({
  preset:          "Ivory Bevel",
  text:            "Shadow Lab",
  textColor:       "#f4efe2",
  backgroundColor: "#17130e",
  lockTextColor:       false,
  lockBackgroundColor: false,
  effect:      "bevel",
  fontSize:    86,
  fontFamily:  "system",
  thickness:   6,
  depth:       12,
  softness:    2.8,
  lightAngle:  315,
  intensity:   72,
  layers:      14,
});

// ─── Factory functions ────────────────────────────────────────────────────────

/** Returns a fresh params object with every effect initialised to its defaults. */
export function createDefaultParams() {
  return Object.fromEntries(
    EFFECTS.map(effect => [effect.id, structuredClone(effect.defaults ?? {})])
  );
}

/** Returns a complete default state object ready for use as the initial signal value. */
export function createDefaultState() {
  return { ...structuredClone(BASE_STATE), params: createDefaultParams() };
}
