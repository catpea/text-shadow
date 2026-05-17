// ─── Shadow Model Builder ─────────────────────────────────────────────────────
// buildShadowModel() is the core domain function.  It receives the current
// application state and returns a fully-computed model object that every
// render component can consume without further calculation.
//
// ─────────────────────────────────────────────────────────────────────────────
// HOW TO ADD AN EFFECT (CSS generation side)
// ─────────────────────────────────────────────────────────────────────────────
//
//  After registering the effect in src/domain/effects.js:
//
//  1. Find the "─── Effect builders ───" comment below.
//  2. Add a new `if (effect.id === "your-effect-id") { ... }` block.
//     Follow the same pattern: push to `shadows`, set `cssVars`, set
//     `extraCss`, push to `notes`.
//  3. If your effect does NOT want the generic ink-thickness pre-processing,
//     add its id to the TECHNICAL_EFFECTS set near the top of buildShadowModel.
//  4. If the effect needs a CSS class on .preview-text (for pseudo-elements or
//     animations), add it to styles.css — the class name is `effect-<id>`.
//
// ─────────────────────────────────────────────────────────────────────────────

import { clamp, round, lightVector, shadowEntry } from '../utils/math.js';
import { rgba, mixHex, luminance, contrastRatio, normalizeHex, hslToHex } from '../utils/color.js';
import { EFFECTS, EFFECT_BY_ID, CONTROL_TYPES } from './effects.js';
import { FONT_STACKS, createDefaultParams } from './state.js';

// ─── Internal helpers ─────────────────────────────────────────────────────────

/**
 * Reads a model-specific parameter from state.
 * Falls back to the effect's declared default, then to `fallback`.
 */
function param(state, key, fallback) {
  const effect = EFFECT_BY_ID.get(state.effect) ?? EFFECTS[0];
  const value = state.params?.[effect.id]?.[key];
  return value ?? effect.defaults?.[key] ?? fallback;
}

/**
 * Adds sub-pixel ink-thickness shadows in eight directions.
 * This fattens glyphs very slightly, simulating optical ink spread.
 * Not called for effects that manage their own edge definition (TECHNICAL_EFFECTS).
 */
function addInkThickness(shadows, state, alphaScale = 0.16) {
  const radius = clamp(Math.round(state.thickness / 3), 0, 4);
  const alpha  = clamp(state.intensity / 100 * alphaScale, 0.02, 0.22);
  const color  = rgba(state.textColor, alpha);
  const dirs   = [[1,0],[-1,0],[0,1],[0,-1],[0.7,0.7],[-0.7,0.7],[0.7,-0.7],[-0.7,-0.7]];
  for (let r = 1; r <= radius; r++) {
    for (const [dx, dy] of dirs) shadows.push(shadowEntry(dx * r, dy * r, 0, color));
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// buildShadowModel
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Computes the complete shadow model for the given state snapshot.
 *
 * Returns:
 *   effect        — the matched effect descriptor
 *   shadows       — array of CSS text-shadow tokens
 *   cssValue      — joined shadow string for style.textShadow
 *   cssRule       — complete .shadow-lab-text { ... } CSS block
 *   fontWeight    — computed numeric font weight
 *   contrast      — WCAG contrast ratio
 *   luminance     — { text, background } relative luminance values
 *   vector        — light direction unit vector
 *   away          — shadow direction unit vector (opposite of vector)
 *   notes         — explanatory strings for the science panel
 *   highlight     — computed highlight colour
 *   lowlight      — computed lowlight colour
 *   previewClass  — CSS class applied to .preview-text
 *   cssVars       — CSS custom properties required by the preview element
 *   audit         — result from buildAudit()
 *   fontFamily    — resolved font-family string
 */
export function buildShadowModel(state) {
  const effect = EFFECT_BY_ID.get(state.effect) ?? EFFECTS[0];

  // The spectral-tube effect substitutes its own core colour for the text colour
  // so that all mixing calculations use the tube's emission colour.
  const spectralCore = effect.id === "spectral-tube"
    ? (state.params?.[effect.id]?.coreColor ?? effect.defaults?.coreColor ?? state.textColor)
    : state.textColor;
  state = { ...state, textColor: spectralCore };

  // ── Resolve shared optical quantities ──────────────────────────────────────
  const vector    = lightVector(state.lightAngle);
  const away      = { x: -vector.x, y: -vector.y };
  const intensity = clamp(state.intensity, 0, 100) / 100;
  const depth     = clamp(state.depth,    0, 48);
  const softness  = clamp(state.softness, 0, 20);
  const layers    = clamp(Math.round(state.layers), 1, 36);

  const textLum = luminance(state.textColor);
  const bgLum   = luminance(state.backgroundColor);
  const lightBias = textLum >= bgLum ? 1 : 0.72;

  // Highlight and lowlight are derived from the text colour, not hard-coded,
  // so they adapt automatically when the user changes text colour.
  const highlight = mixHex(state.textColor, "#ffffff", 0.62 * lightBias);
  const lowlight  = mixHex(state.textColor, "#000000", textLum >= bgLum ? 0.74 : 0.42);
  const ambient   = bgLum >= 0.5
    ? "#000000"
    : mixHex(state.backgroundColor, "#000000", 0.75);

  // Accumulators filled by each effect builder below.
  const shadows  = [];
  const notes    = [];
  const cssVars  = {};
  let   extraCss = "";
  const previewClass = `effect-${effect.id}`;

  // Effects that define their own edge geometry skip the generic ink spread.
  const TECHNICAL_EFFECTS = new Set([
    "orthographic-terrace", "oblique-relief", "interleaved-stair",
    "chromatic-registration", "specular-rake", "atmospheric-ramp",
    "thermal-plume", "perspective-cast", "stroke-drop", "halftone-fill",
    "high-separation", "lateral-aberration", "ambient-cushion",
    "counterphase-edges", "spectral-tube", "long-shadow-ramp", "paper-flexion",
    // New effects
    "retro-chrome", "frost-halo", "vapor-wave",
  ]);
  if (!TECHNICAL_EFFECTS.has(effect.id)) addInkThickness(shadows, state);

  // ─── Effect builders ────────────────────────────────────────────────────────
  // One block per effect id.  Each block pushes to `shadows`, optionally sets
  // entries in `cssVars` and `extraCss`, and pushes a note string.

  // ── Raised Surface Models ──────────────────────────────────────────────────

  if (effect.id === "bevel") {
    const edge         = param(state, "edgeWidth",    state.thickness / 3);
    const highlightGain = param(state, "highlightGain", 78) / 100;
    const castOpacity  = param(state, "castOpacity",  54) / 100;
    shadows.push(shadowEntry(vector.x * edge,        vector.y * edge,        0,        rgba(highlight, highlightGain * intensity)));
    shadows.push(shadowEntry(away.x   * edge,        away.y   * edge,        0,        rgba(lowlight,  0.72 * intensity)));
    shadows.push(shadowEntry(away.x   * depth,       away.y   * depth,       softness, rgba(ambient,   castOpacity * intensity)));
    notes.push("Bilateral bevel: edge width controls the surface normal cue, highlight gain controls specular response, and cast opacity controls separation from the ground.");
  }

  if (effect.id === "ridge") {
    const ridgeCount = clamp(Math.round(param(state, "ridgeCount", state.thickness)), 2, 16);
    const spacing    = param(state, "ridgeSpacing", 1);
    const contrast   = param(state, "phaseContrast", 58) / 100;
    for (let i = 1; i <= ridgeCount; i++) {
      const phase = i % 2 === 0;
      const color = phase ? rgba(highlight, contrast * intensity) : rgba(lowlight, contrast * intensity);
      const sign  = phase ? 1 : -1;
      shadows.push(shadowEntry(vector.x * i * spacing * sign, vector.y * i * spacing * sign, i <= 2 ? 0 : 0.35, color));
    }
    shadows.push(shadowEntry(away.x * depth, away.y * depth, softness * 1.25, rgba(ambient, 0.42 * intensity)));
    notes.push("Double ridge interference: ridge bands, spacing, and phase contrast define whether the edge reads as machined, carved, or noisy.");
  }

  if (effect.id === "emboss") {
    const edge   = param(state, "edgeWidth",    state.thickness / 2.2);
    const lift   = param(state, "fieldLift",    45) / 100;
    const relief = param(state, "reliefOpacity", 78) / 100;
    shadows.push(shadowEntry(vector.x * edge,           vector.y * edge,           0,              rgba(highlight, relief * intensity)));
    shadows.push(shadowEntry(away.x   * edge,           away.y   * edge,           0,              rgba(lowlight,  relief * intensity)));
    shadows.push(shadowEntry(away.x   * depth * lift,   away.y   * depth * lift,   softness * 0.8, rgba(ambient,   0.32 * intensity)));
    notes.push("Raised emboss field: opposed micro-normals and field lift control the stamped-material illusion.");
  }

  if (effect.id === "letterpress") {
    const edge     = param(state, "insetEdge",    state.thickness / 2.5);
    const darkness = param(state, "innerDarkness", 88) / 100;
    const bounce   = param(state, "paperBounce",   62) / 100;
    shadows.push(shadowEntry(away.x   * edge,            away.y   * edge,            0,              rgba(highlight, bounce * intensity)));
    shadows.push(shadowEntry(vector.x * edge,            vector.y * edge,            0,              rgba(lowlight,  darkness * intensity)));
    shadows.push(shadowEntry(vector.x * depth * 0.22,    vector.y * depth * 0.22,    softness * 0.7, rgba("#000000", 0.36 * intensity)));
    notes.push("Inset letterpress inversion: inner darkness and paper bounce determine whether the glyph reads as depressed rather than raised.");
  }

  // ── Depth & Projection Models ──────────────────────────────────────────────

  if (effect.id === "extrude") {
    const taper    = param(state, "taper",            55) / 100;
    const terminal = param(state, "terminalOcclusion", 36) / 100;
    const sideBlur = param(state, "sideBlur",         22) / 100;
    shadows.push(shadowEntry(vector.x * 1.2, vector.y * 1.2, 0, rgba(highlight, 0.6 * intensity)));
    for (let i = 1; i <= layers; i++) {
      const t     = i / layers;
      const x     = away.x * depth * t;
      const y     = away.y * depth * t;
      const color = mixHex(lowlight, ambient, t * taper);
      shadows.push(shadowEntry(x, y, softness * sideBlur * t, rgba(color, (0.72 - t * 0.22) * intensity)));
    }
    shadows.push(shadowEntry(away.x * depth * 1.16, away.y * depth * 1.16, softness * 1.2, rgba(ambient, terminal * intensity)));
    notes.push("Sampled vector extrusion: sample count, sidewall taper, and terminal occlusion are the parameters that make the projected volume legible.");
  }

  if (effect.id === "float") {
    const elevation    = param(state, "elevation",    65) / 100;
    const contactSpread = param(state, "contactSpread", 85) / 100;
    const ambientSpread = param(state, "ambientSpread", 215) / 100;
    shadows.push(shadowEntry(vector.x * 0.8,                     vector.y * 0.8,                     0,                       rgba(highlight, 0.34 * intensity)));
    shadows.push(shadowEntry(away.x * depth * 0.35 * elevation,  away.y * depth * 0.35 * elevation,  softness * contactSpread, rgba(ambient,   0.34 * intensity)));
    shadows.push(shadowEntry(away.x * depth * elevation,         away.y * depth * elevation,          softness * ambientSpread, rgba(ambient,   0.42 * intensity)));
    notes.push("Diffuse elevation: elevation, contact spread, and ambient spread separate hovering type from carved type.");
  }

  if (effect.id === "orthographic-terrace") {
    const steps   = clamp(Math.round(param(state, "terraceSteps", 6)), 2, 14);
    const spacing = param(state, "dropSpacing",   1);
    const falloff = param(state, "ambientFalloff", 82) / 100;
    const materialTop  = mixHex("#ffffff",  state.textColor, 0.22);
    const materialSide = mixHex("#cfcfcf", state.textColor, 0.18);
    // Hard downward layers that form the visible sidewall
    for (let i = 1; i <= steps; i++) {
      const side = mixHex(materialTop, materialSide, i / (steps + 2));
      shadows.push(shadowEntry(0, i * spacing, 0, rgba(side, (0.92 - i * 0.045) * intensity)));
    }
    // Soft separation layers beneath the sidewall
    shadows.push(shadowEntry(0, steps * spacing + 1,  1,  rgba("#000000", 0.10 * intensity)));
    shadows.push(shadowEntry(0, 0,                    5,  rgba("#000000", 0.10 * intensity)));
    shadows.push(shadowEntry(0, 3,                    5,  rgba("#000000", 0.20 * falloff * intensity)));
    shadows.push(shadowEntry(0, 10,                   10, rgba("#000000", 0.20 * falloff * intensity)));
    shadows.push(shadowEntry(0, 20,                   20, rgba("#000000", 0.15 * falloff * intensity)));
    notes.push("Lambertian terrace extrusion: step count and spacing define the sidewall; ambient falloff defines the ground separation.");
  }

  if (effect.id === "oblique-relief") {
    const nearX       = param(state, "nearX",       -4);
    const nearY       = param(state, "nearY",        3);
    const farX        = param(state, "farX",        -14);
    const farY        = param(state, "farY",          7);
    const farDarkness = param(state, "farDarkness", 82) / 100;
    shadows.push(shadowEntry(nearX, nearY, 0,        state.backgroundColor));
    shadows.push(shadowEntry(farX,  farY,  0,        mixHex(state.backgroundColor, "#000000", farDarkness)));
    shadows.push(shadowEntry(away.x * depth, away.y * depth, softness * 0.35, rgba(ambient, 0.28 * intensity)));
    notes.push("Oblique offset relief: near plane, far plane, and far darkness are the full geometry of the slab illusion.");
  }

  if (effect.id === "atmospheric-ramp") {
    const length       = param(state, "rampLength",   depth || 22);
    const darkness     = param(state, "darkness",     86) / 100;
    const terminalBlur = param(state, "terminalBlur", 20);
    const steps        = clamp(layers, 8, 36);
    for (let i = 0; i <= steps; i++) {
      const t     = i / steps;
      const color = mixHex(state.textColor, "#000000", t * darkness);
      shadows.push(shadowEntry(length * t, length * t, 0, rgba(color, (1 - t * 0.08) * intensity)));
    }
    shadows.push(shadowEntry(length, length, terminalBlur, rgba("#000000", intensity)));
    shadows.push(shadowEntry(length, length, 1,            rgba("#000000", 0.5 * intensity)));
    shadows.push(shadowEntry(0,      0,      Math.max(6, softness * 4), rgba("#000000", 0.2 * intensity)));
    notes.push("Atmospheric depth ramp: ramp length, darkness curve, and terminal blur capture distance attenuation.");
  }

  if (effect.id === "perspective-cast") {
    const tilt        = param(state, "tilt",        42);
    const scale       = param(state, "castScale",   0.84);
    const opacity     = param(state, "castOpacity", 72) / 100;
    const blur        = param(state, "castBlur",     0.5);
    const perspective = param(state, "perspective", 240);
    shadows.push(shadowEntry(0, 1, 0, rgba(highlight,  0.4 * intensity)));
    shadows.push(shadowEntry(0, 2, 6, rgba("#000000",  0.18 * intensity)));
    cssVars["--cast-color"]       = rgba("#000000", opacity * intensity);
    cssVars["--cast-opacity"]     = round(opacity * intensity, 3);
    cssVars["--cast-blur"]        = `${blur}px`;
    cssVars["--cast-tilt"]        = `${tilt}deg`;
    cssVars["--cast-scale"]       = scale;
    cssVars["--cast-perspective"] = `${perspective}px`;
    extraCss = [
      `\n\n.shadow-lab-text { position: relative; display: inline-block; isolation: isolate; }`,
      `.shadow-lab-text::before {`,
      `  content: attr(data-text); position: absolute; inset: 0;`,
      `  color: ${rgba("#000000", opacity * intensity)}; text-shadow: none;`,
      `  opacity: ${round(opacity * intensity, 3)}; transform-origin: 50% 100%;`,
      `  transform: perspective(${perspective}px) rotateX(${tilt}deg) scale(${scale}) translateY(0.14em);`,
      `  z-index: -1; filter: blur(${blur}px);`,
      `}`,
    ].join("\n");
    notes.push("Planar perspective cast: tilt, scale, blur, opacity, and perspective fully parameterise the ground-plane projection.");
  }

  // ── Edge & Stroke Models ───────────────────────────────────────────────────

  if (effect.id === "interleaved-stair") {
    const steps      = clamp(Math.round(param(state, "stairSteps",     8)), 2, 16);
    const spacing    = param(state, "stairSpacing",   1);
    const brightness = param(state, "phaseBrightness", 95) / 100;
    const phaseA     = mixHex(lowlight,  "#808d93", 0.56);
    const phaseB     = mixHex(highlight, "#cdd2d5", 0.56);
    for (let i = 0; i < steps; i++) {
      shadows.push(shadowEntry(-i * spacing,       (i + 1) * spacing, 0, rgba(phaseA, brightness * intensity)));
      shadows.push(shadowEntry(-(i + 1) * spacing,  i * spacing,      0, rgba(phaseB, brightness * intensity)));
    }
    notes.push("Interleaved orthographic stair: step count and spacing define the stair geometry; phase brightness defines the material edge.");
  }

  if (effect.id === "chromatic-registration") {
    const steps   = clamp(Math.round(param(state, "stairSteps", 8)), 2, 16);
    const offset  = param(state, "phaseOffset", 1);
    const opacity = param(state, "inkSpread",   96) / 100;
    const inkA    = param(state, "inkA",        "#378ab4");
    const inkB    = param(state, "inkB",        "#5dabcd");
    for (let i = 0; i < steps; i++) {
      const blur = Math.max(0, Math.round(i / 3) - 1);
      shadows.push(shadowEntry( i * offset,       (i + 1) * offset, blur, rgba(inkA, opacity * intensity)));
      shadows.push(shadowEntry((i + 1) * offset,   i * offset,      blur, rgba(inkB, opacity * intensity)));
    }
    notes.push("Chromatic registration stair: two ink colors, phase offset, opacity, and step count capture the print-registration artifact.");
  }

  if (effect.id === "specular-rake") {
    const count   = clamp(Math.round(param(state, "glintCount", 8)), 2, 16);
    const spacing = param(state, "glintSpacing", 1);
    const blur    = param(state, "glintBlur",    1);
    const glintA  = mixHex(highlight, "#cccccc", 0.62);
    const glintB  = mixHex("#eeeeee", state.textColor, 0.18);
    for (let i = 1; i <= count; i++) {
      shadows.push(shadowEntry( i * spacing,       (i - 1) * spacing, blur, rgba(glintA, (0.55 - i * 0.018) * intensity)));
      shadows.push(shadowEntry((i - 1) * spacing,   i * spacing,      blur, rgba(glintB, (0.60 - i * 0.018) * intensity)));
    }
    notes.push("Specular rake stack: glint count, spacing, and blur determine whether the surface reads as glossy enamel or noisy bevelling.");
  }

  if (effect.id === "stroke-drop") {
    const s      = clamp(Math.round(param(state, "strokeWidth",  2)), 1, 10);
    const d      = param(state, "dropDistance", 6);
    const stroke = param(state, "strokeColor",  "#111827");
    const drop   = param(state, "dropColor",    "#db2777");
    // Eight signed offsets approximate a distance-field stroke
    for (const [dx, dy] of [[-s,0],[0,-s],[s,0],[0,s],[s,s],[-s,-s],[-s,s],[s,-s]]) {
      shadows.push(shadowEntry(dx, dy, 0, stroke));
    }
    shadows.push(shadowEntry(d, d, 0, drop));
    notes.push("Signed stroke drop: stroke width, drop distance, stroke color, and drop color are the necessary distance-field parameters.");
  }

  if (effect.id === "halftone-fill") {
    const s      = clamp(Math.round(param(state, "strokeWidth", 2)), 1, 10);
    const offset = param(state, "shadowOffset",  8);
    const pitch  = param(state, "dotPitch",      6);
    const dot    = param(state, "dotSize",        1);
    const color  = param(state, "halftoneColor", "#db2777");
    const stroke = "#111827";
    for (const [dx, dy] of [[-s,0],[0,-s],[s,0],[0,s],[s,s],[-s,-s],[-s,s],[s,-s]]) {
      shadows.push(shadowEntry(dx, dy, 0, stroke));
    }
    cssVars["--halftone-color"] = color;
    cssVars["--halftone-pitch"] = `${pitch}px`;
    cssVars["--halftone-dot"]   = `${dot}px`;
    cssVars["--halftone-x"]     = `${offset}px`;
    cssVars["--halftone-y"]     = `${offset}px`;
    extraCss = [
      `\n\n.shadow-lab-text { position: relative; display: inline-block; isolation: isolate; }`,
      `.shadow-lab-text::after {`,
      `  content: attr(data-text); position: absolute; inset: 0;`,
      `  color: transparent; -webkit-text-fill-color: transparent;`,
      `  background-color: ${color};`,
      `  background-image: radial-gradient(circle, rgba(255,255,255,0.86) 0 ${dot}px, transparent ${dot + 0.15}px);`,
      `  background-size: ${pitch}px ${pitch}px;`,
      `  -webkit-background-clip: text; background-clip: text;`,
      `  transform: translate(${offset}px, ${offset}px); z-index: -1;`,
      `}`,
    ].join("\n");
    notes.push("Halftone shadow fill: dot pitch, dot size, offset, and halftone color capture the print-screen model.");
  }

  if (effect.id === "counterphase-edges") {
    const offset = param(state, "edgeOffset", 2);
    shadows.push(shadowEntry(-offset, -offset, 0, param(state, "cyanEdge", "#06b6d4")));
    shadows.push(shadowEntry( offset,  offset,  0, param(state, "roseEdge", "#f43f5e")));
    notes.push("Counterphase chromatic edges: symmetry, offset, and two opposed colors generate the energised silhouette.");
  }

  // ── Glow & Emission Models ─────────────────────────────────────────────────

  if (effect.id === "neon") {
    const glow      = mixHex(state.textColor, "#ffffff", 0.36);
    const core      = param(state, "coreRadius", 1.2);
    const halo      = param(state, "haloRadius", 7.2);
    const bandCount = clamp(Math.round(param(state, "bandCount", 5)), 2, 9);
    const whiteCore = param(state, "whiteCore",  52) / 100;
    shadows.push(shadowEntry(0, 0, core, rgba("#ffffff", whiteCore * intensity)));
    for (let i = 1; i <= bandCount; i++) {
      const t = i / bandCount;
      shadows.push(shadowEntry(0, 0, halo * (i + 0.6), rgba(glow, (0.56 - t * 0.22) * intensity)));
    }
    shadows.push(shadowEntry(away.x * depth * 0.28, away.y * depth * 0.28, halo * 1.65, rgba(state.textColor, 0.18 * intensity)));
    notes.push("Volumetric glow field: core radius, halo radius, band count, and white-core strength control the readable emission volume.");
  }

  if (effect.id === "spectral-tube") {
    const core   = param(state, "coreColor",        state.textColor);
    const bands  = [
      param(state, "band1", "#daa520"),
      param(state, "band2", "#ff4500"),
      param(state, "band3", "#0000cd"),
      param(state, "band4", "#800080"),
    ];
    const radii  = [
      param(state, "radius1", 10),
      param(state, "radius2", 20),
      param(state, "radius3", 40),
      param(state, "radius4", 80),
    ];
    const saturation     = param(state, "saturation",     60) / 100;
    const flashSaturation = param(state, "flashSaturation", 200) / 100;
    const interval       = param(state, "flickerInterval",  1);
    const hueDrift       = param(state, "hueDrift",        20);
    shadows.push(...bands.map((color, i) => shadowEntry(0, 0, radii[i], color)));
    cssVars["--plasma-saturation"]       = saturation;
    cssVars["--plasma-flash-saturation"] = flashSaturation;
    cssVars["--plasma-interval"]         = `${interval}s`;
    cssVars["--plasma-hue-drift"]        = `${hueDrift}deg`;
    cssVars["--plasma-flash-color"]      = "#ffffff";
    extraCss = [
      `\n\n.shadow-lab-text {`,
      `  filter: saturate(${saturation});`,
      `  animation: shadow-lab-plasma-flicker steps(100) ${interval}s infinite alternate;`,
      `}`,
      `@keyframes shadow-lab-plasma-flicker {`,
      `  50% { color: #ffffff; filter: saturate(${flashSaturation}) hue-rotate(${hueDrift}deg); }`,
      `}`,
    ].join("\n");
    notes.push("Spectral gas-discharge tube: band colors, band radii, saturation, flicker interval, and hue drift capture the neon-sign physics.");
  }

  if (effect.id === "thermal-plume") {
    const height     = param(state, "plumeHeight",  90);
    const turbulence = param(state, "turbulence",   22);
    const interval   = param(state, "burnInterval", 0.82);
    const s          = height / 90;
    const tx         = round(20 + turbulence * 0.1, 2);  // positive turbulence x offset
    // JS shadows represent the initial static state and appear in the CSS output panel.
    // The live preview is driven by the CSS animation, which reads --thermal-s /
    // --thermal-tx / --thermal-tx-neg via calc() so parameters stay fully reactive.
    shadows.push(
      shadowEntry(0,    0,        20 * s, "#fefcc9"),
      shadowEntry(10,  -10 * s,   30 * s, "#feec85"),
      shadowEntry(-20, -20 * s,   40 * s, "#ffae34"),
      shadowEntry( tx, -40 * s,   50 * s, "#ec760c"),
      shadowEntry(-tx, -60 * s,   60 * s, "#cd4606"),
      shadowEntry(0,   -80 * s,   70 * s, "#973716"),
      shadowEntry(10,  -90 * s,   80 * s, "#451b0e"),
    );
    cssVars["--thermal-interval"] = `${interval}s`;
    cssVars["--thermal-s"]        = s;          // scale factor — drives y offsets and blurs
    cssVars["--thermal-tx"]       = `${tx}px`;  // turbulence positive x
    cssVars["--thermal-tx-neg"]   = `${-tx}px`; // turbulence negative x
    extraCss = `\n\n.shadow-lab-text { animation: shadow-lab-thermal-plume ${interval}s ease-in-out infinite alternate; }`;
    notes.push("Thermal plume emission: plume height scales the flame column height; turbulence controls horizontal sway; burn interval sets the flicker cadence.");
  }

  if (effect.id === "frost-halo") {
    const frostRadius  = param(state, "frostRadius",  12);
    const innerEdge    = param(state, "innerEdge",    1.5);
    const frostColor   = param(state, "frostColor",   "#a8d8f0");
    const frostOpacity = param(state, "frostOpacity", 65) / 100;
    // Hard inner crystal boundary
    shadows.push(shadowEntry(0, 0, innerEdge,            rgba(frostColor,                          0.92 * intensity)));
    // Mid-range diffusion zone
    shadows.push(shadowEntry(0, 0, frostRadius * 0.4,    rgba(frostColor,                          frostOpacity * 0.7 * intensity)));
    // Soft outer halo
    shadows.push(shadowEntry(0, 0, frostRadius,          rgba(mixHex(frostColor, "#ffffff", 0.4),  frostOpacity * 0.45 * intensity)));
    // Wide far-field scatter
    shadows.push(shadowEntry(0, 0, frostRadius * 2.2,    rgba("#d4eeff",                           0.10 * intensity)));
    notes.push("Frost crystal halo: inner edge controls the ice crystal boundary sharpness; frost radius controls the diffuse outer scatter extent.");
  }

  // ── Chromatic & Color Models ───────────────────────────────────────────────

  if (effect.id === "lateral-aberration") {
    const offset  = param(state, "channelOffset",  3);
    const opacity = param(state, "channelOpacity", 50) / 100;
    shadows.push(shadowEntry( offset, 0, 0, rgba(param(state, "redChannel",  "#ef4444"), opacity)));
    shadows.push(shadowEntry(-offset, 0, 0, rgba(param(state, "blueChannel", "#3b82f6"), opacity)));
    notes.push("Lateral chromatic aberration: channel offset, opacity, and channel colors reproduce lens-channel displacement.");
  }

  if (effect.id === "high-separation") {
    const d = param(state, "echoDistance", 5);
    shadows.push(shadowEntry(d,     d,     0, param(state, "echoA", "#fbbf24")));
    shadows.push(shadowEntry(d * 2, d * 2, 0, param(state, "echoB", "#f87171")));
    notes.push("High-separation chromatic echo: echo distance and two hard colors are the core poster-stack parameters.");
  }

  if (effect.id === "long-shadow-ramp") {
    const length        = param(state, "length",        96);
    const direction     = param(state, "direction",     45);
    const stride        = clamp(Math.round(param(state, "sampleStride", 2)), 1, 12);
    const sideColor     = param(state, "sideColor",     "#ff6138");
    const terminalColor = param(state, "terminalColor", state.backgroundColor);
    const v             = lightVector(direction);
    // Sample from far end back toward the face so near samples paint last (correct z-order)
    for (let d = length; d >= 0; d -= stride) {
      const t     = d / Math.max(1, length);
      const color = mixHex(sideColor, terminalColor, 1 - t);
      shadows.push(shadowEntry(v.x * d, v.y * d, 0, color));
    }
    notes.push("Parallel projection color ramp: projection length, direction, sample stride, and two endpoint colors recreate the long-shadow mixin as inspectable CSS.");
  }

  if (effect.id === "vapor-wave") {
    const length    = param(state, "vaporLength",    14);
    const primary   = param(state, "vaporPrimary",   "#ff71ce");
    const secondary = param(state, "vaporSecondary", "#01cdfe");
    const steps     = clamp(layers, 4, 24);
    // Sample the projection from far end toward face for correct painter's order
    for (let i = steps; i >= 0; i--) {
      const t     = i / steps;
      const color = mixHex(primary, secondary, 1 - t);
      const x     = vector.x * i * (length / steps);
      const y     = vector.y * i * (length / steps);
      const blur  = softness * (1 - t) * 0.5;
      shadows.push(shadowEntry(x, y, blur, rgba(color, (0.9 - (1 - t) * 0.55) * intensity)));
    }
    notes.push("Vapor wave: primary and secondary colors define the gradient stack; layers controls sampling density; projection length sets the depth.");
  }

  // ── Material & Surface Finish Models ──────────────────────────────────────

  if (effect.id === "paper-flexion") {
    const x                 = param(state, "deflectX",          -15);
    const y                 = param(state, "deflectY",            5);
    const blur              = param(state, "flexBlur",           20);
    const substrate         = param(state, "substrateColor",     "#ced0d3");
    const letterCompression = param(state, "letterCompression",  -0.05);
    shadows.push(shadowEntry(x, y, blur, substrate));
    cssVars["--paper-letter-spacing"] = `${letterCompression}em`;
    notes.push("Elastic paper flexion: deflection vector, blur, substrate color, and letter compression are the cues that make the shadow feel like bent paper.");
  }

  if (effect.id === "ambient-cushion") {
    const cy         = param(state, "contactY",       5);
    const contactBlur = param(state, "contactBlur",    5);
    const ambientBlur = param(state, "ambientBlur",   10);
    const opacity    = param(state, "contactOpacity", 30) / 100;
    shadows.push(shadowEntry(1,  cy,       contactBlur, rgba("#000000", opacity)));
    shadows.push(shadowEntry(0,  cy * 2,   ambientBlur, rgba("#000000", Math.max(0.05, opacity / 3))));
    notes.push("Ambient occlusion cushion: contact offset, contact blur, ambient blur, and opacity define the grounded softness.");
  }

  if (effect.id === "retro-chrome") {
    const count    = clamp(Math.round(param(state, "bandCount",     5)), 2, 10);
    const spacing  = param(state, "bandSpacing",   1.2);
    const contrast = param(state, "chromeContrast", 85) / 100;
    // Top specular peak — the "studio ceiling" reflection
    shadows.push(shadowEntry(0, -1, 0, rgba(mixHex(highlight, "#ffffff", 0.5), 0.95 * intensity)));
    // Alternating light/dark bands — the "hall of mirrors" chrome reflection
    for (let i = 0; i < count; i++) {
      const phase = i % 2 === 0;
      const alpha = phase
        ? (0.70 - i * 0.04) * contrast * intensity
        : (0.60 - i * 0.03) * contrast * intensity;
      const color = phase ? rgba(highlight, alpha) : rgba(lowlight, alpha);
      shadows.push(shadowEntry(0, i * spacing, 0, color));
    }
    // Bottom dark terminator — the "floor" reflection
    shadows.push(shadowEntry(0, count * spacing + 1, 1,        rgba(lowlight, 0.75 * intensity)));
    shadows.push(shadowEntry(0, count * spacing + 2, softness, rgba(ambient,  0.30 * intensity)));
    notes.push("Retro chrome: band count and spacing control the vertical reflection stripes; chrome contrast controls the peak specular response.");
  }

  // ── Fallback ──────────────────────────────────────────────────────────────
  // If no effect matched, emit a single white glow so the preview is never blank.
  if (shadows.length === 0) shadows.push(shadowEntry(1, 1, 2, rgba("#ffffff", 0.6)));

  // ─── Assemble output ───────────────────────────────────────────────────────

  const cssValue    = shadows.join(", ");
  const fontWeight  = clamp(Math.round(420 + state.thickness * 58), 400, 900);
  const contrast    = contrastRatio(state.textColor, state.backgroundColor);
  const family      = FONT_STACKS[state.fontFamily] ?? FONT_STACKS.system;

  // Build the .shadow-lab-text CSS block (used by the CSS output panel)
  const baseDeclarations = [
    `color: ${state.textColor};`,
    `background: ${state.backgroundColor};`,
    `font-family: ${family};`,
    `font-size: ${state.fontSize}px;`,
    `font-weight: ${fontWeight};`,
    `line-height: 0.95;`,
    `text-shadow:\n    ${shadows.join(",\n    ")};`,
  ];

  for (const [name, value] of Object.entries(cssVars)) {
    baseDeclarations.push(`${name}: ${value};`);
  }
  if (["thermal-plume", "spectral-tube"].includes(effect.id)) {
    baseDeclarations.push("will-change: filter, color, text-shadow;");
  }
  if (["perspective-cast", "halftone-fill"].includes(effect.id)) {
    baseDeclarations.push("position: relative;", "display: inline-block;", "isolation: isolate;");
  }
  if (effect.id === "paper-flexion") {
    baseDeclarations.push(`letter-spacing: ${param(state, "letterCompression", -0.05)}em;`);
  }

  const cssRule = `.shadow-lab-text {\n  ${baseDeclarations.join("\n  ")}\n}${extraCss}`;
  const audit   = buildAudit(effect);

  return {
    effect,
    shadows,
    cssValue,
    cssRule,
    fontWeight,
    contrast,
    luminance: { text: textLum, background: bgLum },
    vector,
    away,
    notes,
    highlight,
    lowlight,
    previewClass,
    cssVars,
    audit,
    fontFamily: family,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// buildAudit
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Scores an effect across five optical dimensions by pattern-matching its
 * parameter keys.  Returns a score from 0–5 and per-dimension booleans.
 */
export function buildAudit(effect) {
  const keys = effect.settings.map(s => s.key);
  const dimensionHits = {
    geometry:   keys.some(k => /width|depth|offset|distance|length|direction|tilt|scale|perspective|step|spacing|deflect|edge|radius/.test(k)),
    photometry: keys.some(k => /opacity|gain|saturation|darkness|brightness|core|halo|blur|falloff|emission|plume|glow|contrast/.test(k)),
    chroma:     keys.some(k => /color|ink|channel|band|edge|terminal|substrate|core|primary|secondary|vapor/.test(k)),
    sampling:   keys.some(k => /count|steps|stride|band|samples|ridge/.test(k)),
    temporal:   keys.some(k => /interval|flicker|burn|turbulence|hueDrift/.test(k)),
  };
  const score = Object.values(dimensionHits).filter(Boolean).length;
  return { dimensionHits, score, parameters: keys };
}

// ─────────────────────────────────────────────────────────────────────────────
// State normalisation helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Validates and coerces a single top-level state field value. */
export function normalizeField(field, value, previous) {
  if (field === "textColor" || field === "backgroundColor") return normalizeHex(value, previous[field]);
  if (field === "fontSize")    return clamp(Math.round(Number(value) || previous.fontSize),   28, 180);
  if (field === "thickness")   return clamp(Number(value) || previous.thickness, 1, 10);
  if (field === "depth")       return clamp(Number(value) || previous.depth,     0, 48);
  if (field === "softness")    return clamp(Number(value) || previous.softness,  0, 20);
  if (field === "lightAngle")  return clamp(Number(value) || 0,                  0, 360);
  if (field === "intensity")   return clamp(Number(value) || previous.intensity, 0, 100);
  if (field === "layers")      return clamp(Math.round(Number(value) || previous.layers), 1, 36);
  if (field === "fontFamily")  return FONT_STACKS[value] ? value : previous.fontFamily;
  return value;
}

/** Validates and coerces a model-specific parameter value. */
export function normalizeParam(effectId, key, raw, previous) {
  const effect  = EFFECT_BY_ID.get(effectId);
  const setting = effect?.settings.find(s => s.key === key);
  const fallback = previous.params?.[effectId]?.[key] ?? effect?.defaults?.[key];
  if (!setting) return raw;
  if (setting.type === CONTROL_TYPES.COLOR) return normalizeHex(raw, fallback);
  return clamp(Number(raw) || Number(fallback) || 0, setting.min, setting.max);
}

// ─────────────────────────────────────────────────────────────────────────────
// State mutation helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Deep-merges a params map into draft.params, preserving unmentioned keys. */
export function mergeParams(draft, params = {}) {
  draft.params ??= createDefaultParams();
  for (const [effectId, values] of Object.entries(params)) {
    draft.params[effectId] = { ...(draft.params[effectId] ?? {}), ...values };
  }
}

/** Applies a preset patch onto a draft state, splitting out the params sub-object. */
export function applyPatch(draft, patch) {
  const { params, ...fields } = patch;
  Object.assign(draft, fields);
  if (params) mergeParams(draft, params);
}

// ─────────────────────────────────────────────────────────────────────────────
// Random state generators
// ─────────────────────────────────────────────────────────────────────────────

/** Returns randomised model-specific params for an effect. */
export function randomEffectParams(effect) {
  const result = {};
  for (const item of effect.settings) {
    if (item.type === CONTROL_TYPES.COLOR) {
      result[item.key] = hslToHex(Math.random() * 360, 55 + Math.random() * 35, 42 + Math.random() * 28);
    } else {
      const span = item.max - item.min;
      const raw  = item.min + Math.random() * span;
      result[item.key] = item.step >= 1 ? Math.round(raw / item.step) * item.step : round(raw, 2);
    }
  }
  return result;
}

/** Returns a full random state patch. Respects locked colour fields. */
export function randomStatePatch(previous = {}) {
  const hue    = Math.floor(Math.random() * 360);
  const bgDark = Math.random() > 0.28;
  const backgroundColor = hslToHex(
    hue + Math.random() * 24 - 12,
    38 + Math.random() * 34,
    bgDark ? 8 + Math.random() * 18 : 72 + Math.random() * 14
  );
  const textColor = hslToHex(
    hue + 150 + Math.random() * 80,
    48 + Math.random() * 34,
    bgDark ? 74 + Math.random() * 18 : 12 + Math.random() * 18
  );
  const effect = EFFECTS[Math.floor(Math.random() * EFFECTS.length)];
  const patch = {
    preset:      "Randomized",
    textColor,
    backgroundColor,
    effect:      effect.id,
    fontFamily:  ["system", "impact", "serif", "script", "display"][Math.floor(Math.random() * 5)],
    thickness:   Math.floor(1 + Math.random() * 10),
    depth:       Math.floor(2 + Math.random() * 35),
    softness:    round(Math.random() * 10, 1),
    lightAngle:  Math.floor(Math.random() * 360),
    intensity:   Math.floor(38 + Math.random() * 58),
    layers:      Math.floor(6 + Math.random() * 24),
    params:      { [effect.id]: randomEffectParams(effect) },
  };
  if (previous.lockTextColor)       delete patch.textColor;
  if (previous.lockBackgroundColor) delete patch.backgroundColor;
  return patch;
}
