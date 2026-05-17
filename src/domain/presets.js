// ─── Shadow Lab Presets ───────────────────────────────────────────────────────
//
// Each preset is a named snapshot of application state.
// `patch` is merged on top of the current state via applyPatch() — you only
// need to include the fields that differ from defaults.
//
// ─────────────────────────────────────────────────────────────────────────────
// HOW TO ADD A PRESET
// ─────────────────────────────────────────────────────────────────────────────
//
//  1. Paste the template below into the PRESETS array.
//  2. Give it a unique `name` — this is the display label and identifier.
//  3. Set `effect` to one of the ids in src/domain/effects.js.
//  4. Override only the fields you need; omitted fields stay at their defaults.
//  5. Model-specific params go inside `params: { "<effect-id>": { ... } }`.
//
//  Template — copy, paste, fill in:
//
//  {
//    name:        "My Preset Name",
//    description: "One sentence describing the visual result.",
//    patch: {
//      textColor:       "#ffffff",
//      backgroundColor: "#000000",
//      effect:          "bevel",       // effect id from effects.js
//      fontFamily:      "display",     // system | display | impact | serif | script | mono
//      fontSize:        86,
//      thickness:       5,
//      depth:           12,
//      softness:        2,
//      lightAngle:      315,
//      intensity:       80,
//      layers:          14,
//      // Optional: model-specific parameters
//      params: {
//        bevel: { edgeWidth: 2.2, highlightGain: 78, castOpacity: 54 },
//      },
//    },
//  },
//
// ─────────────────────────────────────────────────────────────────────────────

export const PRESETS = [

  // ─── Bevel & Surface ───────────────────────────────────────────────────────

  {
    name:        "Ivory Bevel",
    description: "Warm ceramic face, hard upper highlight, soft lower cast.",
    patch: {
      textColor: "#f4efe2", backgroundColor: "#17130e",
      effect: "bevel", fontFamily: "display",
      thickness: 6, depth: 12, softness: 2.8, lightAngle: 315, intensity: 72, layers: 14,
      params: { bevel: { edgeWidth: 2.2, highlightGain: 78, castOpacity: 54 } },
    },
  },

  {
    name:        "Paytone Incised Relief",
    description: "Cream face, warm material falloff, hard top specular ridge.",
    patch: {
      textColor: "#f1ebe5", backgroundColor: "#ece5da",
      effect: "bevel", fontFamily: "display",
      fontSize: 86, thickness: 5, depth: 14, softness: 8.9, lightAngle: 270, intensity: 76, layers: 10,
      params: { bevel: { edgeWidth: 2, highlightGain: 90, castOpacity: 62 } },
    },
  },

  // ─── Depth & Projection ────────────────────────────────────────────────────

  {
    name:        "Lambertian Terrace",
    description: "Stacked downward samples model a classic poster extrusion.",
    patch: {
      textColor: "#ffffff", backgroundColor: "#0e8dbc",
      effect: "orthographic-terrace", fontFamily: "display",
      fontSize: 86, thickness: 7, depth: 22, softness: 4.8, lightAngle: 270, intensity: 82, layers: 20,
      params: { "orthographic-terrace": { terraceSteps: 6, dropSpacing: 1, ambientFalloff: 84 } },
    },
  },

  {
    name:        "Oblique Relief Slab",
    description: "Two hard offset planes create a dimensional editorial slab.",
    patch: {
      textColor: "#e0eff2", backgroundColor: "#3a50d9",
      effect: "oblique-relief", fontFamily: "serif",
      fontSize: 96, thickness: 8, depth: 18, softness: 0, lightAngle: 338, intensity: 84, layers: 8,
      params: { "oblique-relief": { nearX: -4, nearY: 3, farX: -14, farY: 7, farDarkness: 90 } },
    },
  },

  {
    name:        "Interleaved Orthographic Stair",
    description: "Alternating samples form a precise stepped side wall.",
    patch: {
      textColor: "#202c2d", backgroundColor: "#ffffff",
      effect: "interleaved-stair", fontFamily: "display",
      fontSize: 82, thickness: 7, depth: 8, softness: 0, lightAngle: 315, intensity: 72, layers: 8,
    },
  },

  {
    name:        "Atmospheric Depth Ramp",
    description: "Long diagonal layers darken with distance and finish in ambient occlusion.",
    patch: {
      textColor: "#92a5de", backgroundColor: "#c01622",
      effect: "atmospheric-ramp", fontFamily: "display",
      fontSize: 82, thickness: 8, depth: 22, softness: 1.3, lightAngle: 225, intensity: 92, layers: 22,
    },
  },

  {
    name:        "Planar Perspective Cast",
    description: "A pseudo-element projects the word onto a receding ground plane.",
    patch: {
      textColor: "#ffffff", backgroundColor: "#757575",
      effect: "perspective-cast", fontFamily: "impact",
      fontSize: 96, thickness: 4, depth: 24, softness: 1, lightAngle: 270, intensity: 70, layers: 8,
    },
  },

  // ─── Edge & Stroke ─────────────────────────────────────────────────────────

  {
    name:        "Chromatic Registration Stair",
    description: "Printer-like cyan phase offsets turn the sidewall into registration layers.",
    patch: {
      textColor: "#bc2e1e", backgroundColor: "#edde9c",
      effect: "chromatic-registration", fontFamily: "display",
      fontSize: 82, thickness: 8, depth: 8, softness: 1.2, lightAngle: 315, intensity: 80, layers: 8,
    },
  },

  {
    name:        "Signed Stroke Drop",
    description: "Eight signed offsets simulate a stroke, then a colored drop anchors it.",
    patch: {
      textColor: "#fef3c7", backgroundColor: "#fef3c7",
      effect: "stroke-drop", fontFamily: "display",
      fontSize: 86, thickness: 3, depth: 8, softness: 0, lightAngle: 315, intensity: 86, layers: 8,
    },
  },

  {
    name:        "Halftone Shadow Fill",
    description: "The shadow uses a clipped dot field instead of a flat chroma plane.",
    patch: {
      textColor: "#111827", backgroundColor: "#fef3c7",
      effect: "halftone-fill", fontFamily: "display",
      fontSize: 86, thickness: 3, depth: 8, softness: 0, lightAngle: 315, intensity: 86, layers: 8,
    },
  },

  // ─── Glow & Emission ───────────────────────────────────────────────────────

  {
    name:        "Thermal Plume Emission",
    description: "Animated heated gas glow using layered upward bloom.",
    patch: {
      textColor: "#050505", backgroundColor: "#111111",
      effect: "thermal-plume", fontFamily: "serif",
      fontSize: 86, thickness: 2, depth: 28, softness: 10, lightAngle: 90, intensity: 92, layers: 7,
    },
  },

  {
    name:        "Sodium-Argon Plasma Tube",
    description: "Yellow core, orange shell, blue/violet far-field halo.",
    patch: {
      text: "Glow", textColor: "#ffff00", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "display",
      fontSize: 90, thickness: 2, depth: 16, softness: 8, lightAngle: 315, intensity: 94, layers: 8,
      params: { "spectral-tube": {
        coreColor: "#ffff00", band1: "#daa520", band2: "#ff4500", band3: "#0000cd", band4: "#800080",
        radius1: 10, radius2: 20, radius3: 40, radius4: 80,
        saturation: 60, flashSaturation: 200, flickerInterval: 1, hueDrift: 20,
      }},
    },
  },

  {
    name:        "Argon Rose Discharge",
    description: "Pink/magenta gas-discharge sign with warm red interior bloom.",
    patch: {
      text: "Rose", textColor: "#ffb6c1", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "script",
      fontSize: 90, intensity: 96,
      params: { "spectral-tube": {
        coreColor: "#ffb6c1", band1: "#ffc0cb", band2: "#ff4500", band3: "#ff0000", band4: "#ff00ff",
        radius1: 10, radius2: 20, radius3: 40, radius4: 80,
        saturation: 60, flashSaturation: 200, flickerInterval: 0.88, hueDrift: 20,
      }},
    },
  },

  {
    name:        "Mercury-Phosphor Halo",
    description: "Yellow-to-green tube with blue mercury outer bloom.",
    patch: {
      text: "Mercury", textColor: "#ffffe0", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "display",
      fontSize: 82, intensity: 94,
      params: { "spectral-tube": {
        coreColor: "#ffffe0", band1: "#ffff00", band2: "#00ff00", band3: "#008000", band4: "#0000cd",
        flickerInterval: 1.1,
      }},
    },
  },

  {
    name:        "Cyan Arc Tube",
    description: "Azure core with aqua and blue high-energy discharge bands.",
    patch: {
      text: "Arc", textColor: "#f0ffff", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "script",
      fontSize: 92, intensity: 96,
      params: { "spectral-tube": {
        coreColor: "#f0ffff", band1: "#f0ffff", band2: "#00ffff", band3: "#1e90ff", band4: "#0000ff",
        radius1: 10, radius2: 20, radius3: 40, radius4: 80,
        flickerInterval: 0.72, hueDrift: 14,
      }},
    },
  },

  {
    name:        "Ferric Crimson Tube",
    description: "Tomato core with iron-red and dark maroon halo layers.",
    patch: {
      text: "Crimson", textColor: "#ff6347", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "script",
      fontSize: 86, intensity: 93,
      params: { "spectral-tube": {
        coreColor: "#ff6347", band1: "#ff4500", band2: "#b22222", band3: "#800000", band4: "#8b0000",
        flickerInterval: 0.65, hueDrift: 12,
      }},
    },
  },

  {
    name:        "Green Phosphor Tube",
    description: "Yellow core, lime shell, green/dark-green phosphor trail.",
    patch: {
      text: "Phosphor", textColor: "#ffff00", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "display",
      fontSize: 82, intensity: 95,
      params: { "spectral-tube": {
        coreColor: "#ffff00", band1: "#ffff00", band2: "#00ff00", band3: "#008000", band4: "#006400",
        flickerInterval: 1, hueDrift: 18,
      }},
    },
  },

  {
    name:        "Blackbody Sodium Flare",
    description: "Light yellow center with gold, orange, and dark-red heat envelope.",
    patch: {
      text: "Flare", textColor: "#ffffe0", backgroundColor: "#090000",
      effect: "spectral-tube", fontFamily: "script",
      fontSize: 92, intensity: 96,
      params: { "spectral-tube": {
        coreColor: "#ffffe0", band1: "#ffff00", band2: "#ffd700", band3: "#ffa500", band4: "#8b0000",
        flickerInterval: 0.78, hueDrift: 20,
      }},
    },
  },

  {
    name:        "Arctic Frost",
    description: "Icy crystal halo with diffuse outer scatter on a deep navy background.",
    patch: {
      textColor: "#e8f4fd", backgroundColor: "#020b18",
      effect: "frost-halo", fontFamily: "display",
      fontSize: 82, thickness: 4, intensity: 90,
      params: { "frost-halo": { innerEdge: 2, frostRadius: 14, frostOpacity: 70, frostColor: "#7ec8e3" } },
    },
  },

  // ─── Chromatic & Color ─────────────────────────────────────────────────────

  {
    name:        "Lateral Lens Split",
    description: "Red and blue channels split laterally like a cheap lens artifact.",
    patch: {
      textColor: "#3d3846", backgroundColor: "#f8fafc",
      effect: "lateral-aberration", fontFamily: "display",
      fontSize: 82, thickness: 7, depth: 6, softness: 0, lightAngle: 0, intensity: 74, layers: 2,
    },
  },

  {
    name:        "Parallel Projection Ramp",
    description: "Long color-interpolated projection like a professional poster shadow.",
    patch: {
      textColor: "#ffffd9", backgroundColor: "#ffea80",
      effect: "long-shadow-ramp", fontFamily: "display",
      fontSize: 86, thickness: 8, depth: 48, softness: 0, lightAngle: 315, intensity: 96, layers: 36,
      params: { "long-shadow-ramp": { length: 120, direction: 45, sampleStride: 2, sideColor: "#ff6138", terminalColor: "#ffea80" } },
    },
  },

  {
    name:        "Retrowave Horizon",
    description: "Magenta-to-cyan sampled gradient stack, 80s retrowave aesthetic.",
    patch: {
      textColor: "#ff71ce", backgroundColor: "#0d0221",
      effect: "vapor-wave", fontFamily: "display",
      fontSize: 86, thickness: 5, softness: 1.5, lightAngle: 225, intensity: 92, layers: 14,
      params: { "vapor-wave": { vaporLength: 16, vaporPrimary: "#ff71ce", vaporSecondary: "#01cdfe" } },
    },
  },

  // ─── Material & Surface ────────────────────────────────────────────────────

  {
    name:        "Elastic Paper Flexion",
    description: "Bent-paper style soft shadow with cool substrate coloration.",
    patch: {
      textColor: "#ffffff", backgroundColor: "#f8fafc",
      effect: "paper-flexion", fontFamily: "impact",
      fontSize: 108, thickness: 6, depth: 18, softness: 18, lightAngle: 315, intensity: 82, layers: 4,
      params: { "paper-flexion": { deflectX: -15, deflectY: 5, flexBlur: 20, substrateColor: "#ced0d3", letterCompression: -0.05 } },
    },
  },

  {
    name:        "Ambient Cushion",
    description: "Soft contact shadow under thick display typography.",
    patch: {
      textColor: "#3d3846", backgroundColor: "#f8fafc",
      effect: "ambient-cushion", fontFamily: "display",
      fontSize: 82, thickness: 7, depth: 10, softness: 6, lightAngle: 270, intensity: 72, layers: 2,
    },
  },

  {
    name:        "Chrome Billboard",
    description: "Polished chrome vertical bands on impact type, studio lit from above.",
    patch: {
      textColor: "#e8e8e8", backgroundColor: "#111111",
      effect: "retro-chrome", fontFamily: "display",
      fontSize: 86, thickness: 6, softness: 1.5, intensity: 88,
      params: { "retro-chrome": { bandCount: 6, bandSpacing: 1.2, chromeContrast: 85 } },
    },
  },

];
