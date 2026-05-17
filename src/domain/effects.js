// ─── Shadow Effect Models ─────────────────────────────────────────────────────
//
// This is the primary developer-editable configuration file.
// Each entry in EFFECTS defines one shadow model: its controls, defaults,
// metadata, and the dimension labels used by the audit panel.
//
// The CSS generation for each effect lives in src/domain/model.js.
// Every effect `id` here must have a matching `if (effect.id === "...")` block
// in buildShadowModel() in that file.
//
// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────
//
//  setting(key, label, min, max, step, unit, description?)
//    A numeric range slider shown in the model-specific parameters panel.
//    key         — camelCase identifier, used in `defaults` and model.js
//    label       — Human-readable name displayed in the editor UI
//    min/max     — Slider bounds (inclusive)
//    step        — Slider increment
//    unit        — Display suffix shown next to the value: "px", "%", "°", "s", "em", or ""
//
//  colorSetting(key, label, description?)
//    A colour picker + hex text input.
//    key         — camelCase identifier, used in `defaults` and model.js
//    label       — Human-readable name displayed in the editor UI
//
// ─────────────────────────────────────────────────────────────────────────────
// HOW TO ADD A NEW EFFECT
// ─────────────────────────────────────────────────────────────────────────────
//
//  1. Choose a unique id (lowercase, hyphens only, e.g. "my-effect").
//  2. Paste the template below into the correct section of EFFECTS.
//  3. Add the effect id to GLOBAL_RANGE_USAGE at the bottom of this file
//     listing which global sliders (fontSize, thickness, depth, softness,
//     lightAngle, intensity, layers) are meaningful for this model.
//  4. Add the CSS generation block in src/domain/model.js, searching for the
//     comment "─── Effect builders ───" to find the right location.
//  5. If the effect should not receive addInkThickness() pre-processing,
//     add its id to the TECHNICAL_EFFECTS set in src/domain/model.js.
//  6. Optionally add presets for it in src/domain/presets.js.
//
//  Template — copy, paste, fill in:
//
//  {
//    id:          "my-effect",
//    label:       "Human Readable Effect Name",
//    family:      "Model family / category",
//    description: "What the visual illusion is and why it works.",
//    mechanism:   "core CSS technique used (e.g. 'signed offset stroke')",
//    captures:    ["dimension-a", "dimension-b"],  // names for the audit panel
//    defaults: {
//      paramA:     50,          // numeric defaults must match every settings key
//      paramColor: "#ff0000",   // colour defaults are lowercase 6-digit hex
//    },
//    settings: [
//      setting("paramA",     "Param A Label",  0, 100, 1, "%"),
//      colorSetting("paramColor", "Color Label"),
//    ],
//  },
//
// ─────────────────────────────────────────────────────────────────────────────

export const CONTROL_TYPES = Object.freeze({ RANGE: "range", COLOR: "color" });

/** Defines a numeric range slider control. */
export const setting = (key, label, min, max, step, unit = "", description = "") =>
  ({ type: CONTROL_TYPES.RANGE, key, label, min, max, step, unit, description });

/** Defines a colour picker + hex text input control. */
export const colorSetting = (key, label, description = "") =>
  ({ type: CONTROL_TYPES.COLOR, key, label, description });


// ─────────────────────────────────────────────────────────────────────────────
// EFFECTS — ordered as they appear in the UI dropdown
// ─────────────────────────────────────────────────────────────────────────────

export const EFFECTS = [

  // ─── Raised / Stamped Surface Models ───────────────────────────────────────
  // These models simulate a glyph raised above or stamped into a material.

  {
    id:          "bevel",
    label:       "Bilateral Bevel Relief",
    family:      "Surface normal model",
    description: "A near-side highlight and far-side lowlight make a glyph read as raised material.",
    mechanism:   "signed edge lighting",
    captures:    ["edge width", "highlight strength", "cast contact"],
    defaults:    { edgeWidth: 2.2, highlightGain: 78, castOpacity: 54 },
    settings: [
      setting("edgeWidth",    "Edge width",     0.5, 8,   0.1, "px"),
      setting("highlightGain","Highlight gain",  0,   100, 1,   "%"),
      setting("castOpacity",  "Cast opacity",    0,   100, 1,   "%"),
    ],
  },

  {
    id:          "ridge",
    label:       "Double Ridge Interference",
    family:      "Alternating edge bands",
    description: "Alternating highlight and lowlight bands simulate a chiseled ridge or milled edge.",
    mechanism:   "phase-inverted edge normals",
    captures:    ["band count", "band spacing", "phase contrast"],
    defaults:    { ridgeCount: 7, ridgeSpacing: 1.05, phaseContrast: 58 },
    settings: [
      setting("ridgeCount",   "Ridge bands",    2,   14,  1,    ""),
      setting("ridgeSpacing", "Band spacing",   0.5, 3,   0.05, "px"),
      setting("phaseContrast","Phase contrast", 0,   100, 1,    "%"),
    ],
  },

  {
    id:          "emboss",
    label:       "Raised Emboss Field",
    family:      "Stamped material model",
    description: "Symmetric micro-shadows describe a raised stamped surface.",
    mechanism:   "opposed micro normals",
    captures:    ["micro-edge width", "field lift", "relief opacity"],
    defaults:    { edgeWidth: 2.4, fieldLift: 45, reliefOpacity: 78 },
    settings: [
      setting("edgeWidth",     "Micro-edge width", 0.5, 8,   0.1, "px"),
      setting("fieldLift",     "Field lift",        0,   100, 1,   "%"),
      setting("reliefOpacity", "Relief opacity",    0,   100, 1,   "%"),
    ],
  },

  {
    id:          "letterpress",
    label:       "Inset Letterpress Inversion",
    family:      "Depressed material model",
    description: "The bevel cues are reversed so the glyph reads as sunken into the surface.",
    mechanism:   "inverted normals",
    captures:    ["inset edge", "inner darkness", "paper bounce"],
    defaults:    { insetEdge: 1.8, innerDarkness: 88, paperBounce: 62 },
    settings: [
      setting("insetEdge",    "Inset edge",    0.5, 6,   0.1, "px"),
      setting("innerDarkness","Inner darkness", 0,   100, 1,   "%"),
      setting("paperBounce",  "Paper bounce",   0,   100, 1,   "%"),
    ],
  },

  // ─── Depth & Projection Models ─────────────────────────────────────────────
  // These models project depth or distance, placing the glyph in 3D space.

  {
    id:          "extrude",
    label:       "Sampled Vector Extrusion",
    family:      "3D projection stack",
    description: "Many samples march away from the light vector, creating a readable sidewall.",
    mechanism:   "parallel projection",
    captures:    ["sample count", "sidewall taper", "terminal occlusion"],
    defaults:    { taper: 55, terminalOcclusion: 36, sideBlur: 22 },
    settings: [
      setting("taper",            "Sidewall taper",     0,   100, 1, "%"),
      setting("terminalOcclusion","Terminal occlusion", 0,   100, 1, "%"),
      setting("sideBlur",         "Side blur",          0,   100, 1, "%"),
    ],
  },

  {
    id:          "float",
    label:       "Diffuse Elevation Shadow",
    family:      "Area-light contact shadow",
    description: "Two blurred shadows make the text hover above the page rather than carve into it.",
    mechanism:   "soft occlusion falloff",
    captures:    ["elevation", "contact spread", "ambient spread"],
    defaults:    { elevation: 65, contactSpread: 85, ambientSpread: 215 },
    settings: [
      setting("elevation",    "Elevation",      0,  100, 1, "%"),
      setting("contactSpread","Contact spread", 20, 180, 1, "%"),
      setting("ambientSpread","Ambient spread", 80, 320, 1, "%"),
    ],
  },

  {
    id:          "orthographic-terrace",
    label:       "Lambertian Terrace Extrusion",
    family:      "Stacked material sidewall",
    description: "Hard downward layers describe a vertical sidewall and soft layers separate it from the background.",
    mechanism:   "orthographic sidewall samples",
    captures:    ["terrace steps", "drop spacing", "ambient falloff"],
    defaults:    { terraceSteps: 6, dropSpacing: 1, ambientFalloff: 82 },
    settings: [
      setting("terraceSteps",  "Terrace steps",   2,   12,  1,   ""),
      setting("dropSpacing",   "Drop spacing",    0.5, 4,   0.1, "px"),
      setting("ambientFalloff","Ambient falloff", 0,   100, 1,   "%"),
    ],
  },

  {
    id:          "oblique-relief",
    label:       "Oblique Offset Relief",
    family:      "Graphic slab projection",
    description: "A background-colored cut plane and a far dark plane produce a bold editorial slab.",
    mechanism:   "two-plane offset",
    captures:    ["near plane", "far plane", "far darkness"],
    defaults:    { nearX: -4, nearY: 3, farX: -14, farY: 7, farDarkness: 82 },
    settings: [
      setting("nearX",       "Near plane X",  -24, 24,  1,   "px"),
      setting("nearY",       "Near plane Y",  -24, 24,  1,   "px"),
      setting("farX",        "Far plane X",   -36, 36,  1,   "px"),
      setting("farY",        "Far plane Y",   -36, 36,  1,   "px"),
      setting("farDarkness", "Far darkness",   0,  100, 1,   "%"),
    ],
  },

  {
    id:          "atmospheric-ramp",
    label:       "Atmospheric Depth Ramp",
    family:      "Distance-color decay",
    description: "A long diagonal layer stack darkens with distance and ends in ambient occlusion.",
    mechanism:   "depth attenuation",
    captures:    ["ramp length", "darkness curve", "terminal blur"],
    defaults:    { rampLength: 22, darkness: 86, terminalBlur: 20 },
    settings: [
      setting("rampLength",   "Ramp length",    4,  48,  1,  "px"),
      setting("darkness",     "Darkness curve", 0,  100, 1,  "%"),
      setting("terminalBlur", "Terminal blur",  0,  60,  1,  "px"),
    ],
  },

  {
    id:          "perspective-cast",
    label:       "Planar Perspective Cast",
    family:      "Projected ground-plane shadow",
    description: "A pseudo-element projects the word onto a receding ground plane.",
    mechanism:   "perspective transform",
    captures:    ["tilt", "scale", "opacity", "blur", "perspective"],
    defaults:    { tilt: 42, castScale: 0.84, castOpacity: 72, castBlur: 0.5, perspective: 240 },
    settings: [
      setting("tilt",        "Ground tilt",    5,   75,  1,    "°"),
      setting("castScale",   "Cast scale",     0.45, 1.2, 0.01, "×"),
      setting("castOpacity", "Cast opacity",   0,   100, 1,    "%"),
      setting("castBlur",    "Cast blur",      0,   12,  0.1,  "px"),
      setting("perspective", "Perspective",    80,  600, 1,    "px"),
    ],
  },

  // ─── Edge & Stroke Models ──────────────────────────────────────────────────
  // These models emphasise the glyph silhouette via printed or drawn edges.

  {
    id:          "interleaved-stair",
    label:       "Interleaved Orthographic Stair",
    family:      "Stepped contour model",
    description: "Alternating x/y offsets generate a crisp machined stair edge without blur.",
    mechanism:   "interleaved contour samples",
    captures:    ["step count", "step spacing", "phase brightness"],
    defaults:    { stairSteps: 8, stairSpacing: 1, phaseBrightness: 95 },
    settings: [
      setting("stairSteps",     "Step count",       2,   16,  1,   ""),
      setting("stairSpacing",   "Step spacing",     0.5, 3,   0.1, "px"),
      setting("phaseBrightness","Phase brightness", 0,   100, 1,   "%"),
    ],
  },

  {
    id:          "chromatic-registration",
    label:       "Chromatic Registration Stair",
    family:      "Print misregistration",
    description: "Two cyan side phases mimic ink plates that are intentionally offset.",
    mechanism:   "colored phase offsets",
    captures:    ["ink A", "ink B", "step count", "misregistration"],
    defaults:    { stairSteps: 8, phaseOffset: 1, inkSpread: 96, inkA: "#378ab4", inkB: "#5dabcd" },
    settings: [
      setting("stairSteps",  "Print steps",  2,   16,  1,   ""),
      setting("phaseOffset", "Plate offset", 0.5, 4,   0.1, "px"),
      setting("inkSpread",   "Ink opacity",  0,   100, 1,   "%"),
      colorSetting("inkA",   "Ink A"),
      colorSetting("inkB",   "Ink B"),
    ],
  },

  {
    id:          "specular-rake",
    label:       "Specular Rake Stack",
    family:      "Gloss edge highlight",
    description: "Paired micro-glints rake across the edge like polished enamel.",
    mechanism:   "anisotropic edge glints",
    captures:    ["glint count", "glint spacing", "glint blur"],
    defaults:    { glintCount: 8, glintSpacing: 1, glintBlur: 1 },
    settings: [
      setting("glintCount",  "Glint count",   2,   16,  1,   ""),
      setting("glintSpacing","Glint spacing", 0.5, 4,   0.1, "px"),
      setting("glintBlur",   "Glint blur",    0,   4,   0.1, "px"),
    ],
  },

  {
    id:          "stroke-drop",
    label:       "Signed Stroke Drop",
    family:      "Distance-field outline",
    description: "Eight signed offsets approximate a stroke before a colored drop shadow anchors it.",
    mechanism:   "signed offset stroke",
    captures:    ["stroke width", "drop distance", "stroke color", "drop color"],
    defaults:    { strokeWidth: 2, dropDistance: 6, strokeColor: "#111827", dropColor: "#db2777" },
    settings: [
      setting("strokeWidth",   "Stroke width",   1,  8,  1, "px"),
      setting("dropDistance",  "Drop distance",  0, 24,  1, "px"),
      colorSetting("strokeColor","Stroke color"),
      colorSetting("dropColor",  "Drop color"),
    ],
  },

  {
    id:          "halftone-fill",
    label:       "Halftone Shadow Fill",
    family:      "Printed dot-screen shadow",
    description: "A pseudo-element clips a dot texture through the text shape, turning the shadow into a print surface.",
    mechanism:   "screened pseudo-element fill",
    captures:    ["stroke width", "dot pitch", "dot size", "halftone color"],
    defaults:    { strokeWidth: 2, shadowOffset: 8, dotPitch: 6, dotSize: 1, halftoneColor: "#db2777" },
    settings: [
      setting("strokeWidth",  "Stroke width",    1,  8,  1,   "px"),
      setting("shadowOffset", "Halftone offset", 0, 24,  1,   "px"),
      setting("dotPitch",     "Dot pitch",       3, 16,  0.5, "px"),
      setting("dotSize",      "Dot size",        0.5, 4, 0.1, "px"),
      colorSetting("halftoneColor","Halftone color"),
    ],
  },

  {
    id:          "counterphase-edges",
    label:       "Counterphase Chromatic Edges",
    family:      "Opposed edge normals",
    description: "Cyan and rose edge normals sharpen the silhouette while energising the form.",
    mechanism:   "counterphase color normals",
    captures:    ["edge offset", "edge colors", "symmetry"],
    defaults:    { edgeOffset: 2, cyanEdge: "#06b6d4", roseEdge: "#f43f5e" },
    settings: [
      setting("edgeOffset", "Edge offset", 0, 12, 0.5, "px"),
      colorSetting("cyanEdge","Cyan edge"),
      colorSetting("roseEdge","Rose edge"),
    ],
  },

  // ─── Glow & Emission Models ────────────────────────────────────────────────
  // These models simulate light emitting from or surrounding the glyph.

  {
    id:          "neon",
    label:       "Volumetric Glow Field",
    family:      "Emission halo",
    description: "Concentric blur radii emulate a luminous volume surrounding the glyph.",
    mechanism:   "radial emission diffusion",
    captures:    ["core radius", "halo radius", "band count", "white core"],
    defaults:    { coreRadius: 1.2, haloRadius: 7.2, bandCount: 5, whiteCore: 52 },
    settings: [
      setting("coreRadius","Core radius",  0,  5,  0.1, "px"),
      setting("haloRadius","Halo radius",  1, 24,  0.1, "px"),
      setting("bandCount", "Glow bands",   2,  9,  1,   ""),
      setting("whiteCore", "White core",   0, 100, 1,   "%"),
    ],
  },

  {
    id:          "spectral-tube",
    label:       "Spectral Gas-Discharge Tube",
    family:      "Flickering multi-band glow",
    description: "Four glow bands act like excited gas emissions around a neon sign tube.",
    mechanism:   "multi-band emission with temporal flicker",
    captures:    ["band colors", "band radii", "saturation", "flicker interval", "hue drift"],
    defaults:    {
      coreColor: "#ffff00", band1: "#daa520", band2: "#ff4500",
      band3: "#0000cd",     band4: "#800080",
      radius1: 10, radius2: 20, radius3: 40, radius4: 80,
      saturation: 60, flashSaturation: 200, flickerInterval: 1, hueDrift: 20,
    },
    settings: [
      colorSetting("coreColor","Core emission"),
      colorSetting("band1",    "Band 1"),
      colorSetting("band2",    "Band 2"),
      colorSetting("band3",    "Band 3"),
      colorSetting("band4",    "Band 4"),
      setting("radius1",          "Band 1 radius",    1,   30,  1,    "px"),
      setting("radius2",          "Band 2 radius",    4,   50,  1,    "px"),
      setting("radius3",          "Band 3 radius",    8,   90,  1,    "px"),
      setting("radius4",          "Band 4 radius",   20,  160, 1,    "px"),
      setting("saturation",       "Rest saturation",  0,  250, 1,    "%"),
      setting("flashSaturation",  "Flash saturation", 0,  300, 1,    "%"),
      setting("flickerInterval",  "Flicker interval", 0.2, 5,  0.01, "s"),
      setting("hueDrift",         "Hue drift",       -90, 90,  1,    "°"),
    ],
  },

  {
    id:          "thermal-plume",
    label:       "Thermal Plume Emission",
    family:      "Animated combustion glow",
    description: "Hot colors climb upward with increasing blur to approximate glowing gas turbulence.",
    mechanism:   "thermal emission bands",
    captures:    ["plume height", "turbulence", "burn cadence"],
    defaults:    { plumeHeight: 90, turbulence: 22, burnInterval: 0.82 },
    settings: [
      setting("plumeHeight",  "Plume height",   20, 140, 1,    "px"),
      setting("turbulence",   "Turbulence",      0,  50, 1,    "px"),
      setting("burnInterval", "Burn interval", 0.25,  3, 0.01, "s"),
    ],
  },

  {
    id:          "frost-halo",
    label:       "Frost Crystal Halo",
    family:      "Radial diffuse emission",
    description: "A hard inner ring and a wide soft outer glow simulate light scattering through ice crystals.",
    mechanism:   "two-zone radial emission",
    captures:    ["frost radius", "inner edge", "frost color"],
    defaults:    { innerEdge: 1.5, frostRadius: 12, frostOpacity: 65, frostColor: "#a8d8f0" },
    settings: [
      setting("innerEdge",   "Inner edge radius", 0.5, 6,  0.1, "px"),
      setting("frostRadius", "Frost radius",      4,  40,  1,   "px"),
      setting("frostOpacity","Frost opacity",      0, 100,  1,   "%"),
      colorSetting("frostColor","Frost color"),
    ],
  },

  // ─── Chromatic & Color Models ──────────────────────────────────────────────
  // These models use color separation, offsets, or gradient for visual interest.

  {
    id:          "lateral-aberration",
    label:       "Lateral Chromatic Aberration",
    family:      "Lens-channel split",
    description: "Opposed red and blue offsets imitate lateral channel separation in an optical lens.",
    mechanism:   "RGB channel displacement",
    captures:    ["channel offset", "opacity", "red channel", "blue channel"],
    defaults:    { channelOffset: 3, channelOpacity: 50, redChannel: "#ef4444", blueChannel: "#3b82f6" },
    settings: [
      setting("channelOffset", "Channel offset",  0,  14, 0.5, "px"),
      setting("channelOpacity","Channel opacity", 0, 100, 1,   "%"),
      colorSetting("redChannel", "Red channel"),
      colorSetting("blueChannel","Blue channel"),
    ],
  },

  {
    id:          "high-separation",
    label:       "High-Separation Chromatic Echo",
    family:      "Poster echo stack",
    description: "Two hard color echoes offset far from the face to create graphic separation.",
    mechanism:   "discrete chroma echoes",
    captures:    ["echo distance", "echo colors", "hardness"],
    defaults:    { echoDistance: 5, echoA: "#fbbf24", echoB: "#f87171" },
    settings: [
      setting("echoDistance","Echo distance", 1, 24, 1, "px"),
      colorSetting("echoA",  "Echo color A"),
      colorSetting("echoB",  "Echo color B"),
    ],
  },

  {
    id:          "long-shadow-ramp",
    label:       "Parallel Projection Color Ramp",
    family:      "Long-shadow gradient",
    description: "A long projection line gradually blends from a saturated side color into the background.",
    mechanism:   "sampled color interpolation",
    captures:    ["projection length", "direction", "color ramp", "sample stride"],
    defaults:    { length: 96, direction: 45, sampleStride: 2, sideColor: "#ff6138", terminalColor: "#ffea80" },
    settings: [
      setting("length",       "Projection length",  8, 160, 1, "px"),
      setting("direction",    "Projection direction",0, 360, 1, "°"),
      setting("sampleStride", "Sample stride",       1,   8, 1, "px"),
      colorSetting("sideColor",    "Side color"),
      colorSetting("terminalColor","Terminal color"),
    ],
  },

  {
    id:          "vapor-wave",
    label:       "Vapor Wave Gradient Stack",
    family:      "Pastel gradient projection",
    description: "A sampled projection fades from a saturated primary hue to a complementary pastel, emulating the hazy aesthetic of 80s retrowave art.",
    mechanism:   "sampled chromatic projection",
    captures:    ["projection length", "primary color", "secondary color", "sample density"],
    defaults:    { vaporLength: 14, vaporPrimary: "#ff71ce", vaporSecondary: "#01cdfe" },
    settings: [
      setting("vaporLength",   "Projection length",  2, 36, 1, "px"),
      colorSetting("vaporPrimary",  "Primary color"),
      colorSetting("vaporSecondary","Secondary color"),
    ],
  },

  // ─── Material & Surface Finish Models ─────────────────────────────────────
  // These models simulate specific physical materials or surface finishes.

  {
    id:          "paper-flexion",
    label:       "Elastic Paper Flexion Shadow",
    family:      "Bent-paper soft shadow",
    description: "A large offset, soft cool shadow makes the word feel like flexible paper lifting from the page.",
    mechanism:   "elastic sheet deflection",
    captures:    ["deflection vector", "blur radius", "cool substrate color", "letter compression"],
    defaults:    { deflectX: -15, deflectY: 5, flexBlur: 20, substrateColor: "#ced0d3", letterCompression: -0.05 },
    settings: [
      setting("deflectX",          "Deflection X",       -48, 48, 1,    "px"),
      setting("deflectY",          "Deflection Y",       -48, 48, 1,    "px"),
      setting("flexBlur",          "Flex blur",            0, 48, 1,    "px"),
      colorSetting("substrateColor","Substrate shadow"),
      setting("letterCompression", "Letter compression", -0.12, 0.12, 0.01, "em"),
    ],
  },

  {
    id:          "ambient-cushion",
    label:       "Ambient Occlusion Cushion",
    family:      "Soft contact shadow",
    description: "A close and broad dark field implies contact pressure under thick glyphs.",
    mechanism:   "layered occlusion blur",
    captures:    ["contact offset", "contact blur", "ambient blur"],
    defaults:    { contactY: 5, contactBlur: 5, ambientBlur: 10, contactOpacity: 30 },
    settings: [
      setting("contactY",      "Contact offset",  0, 24,  1, "px"),
      setting("contactBlur",   "Contact blur",    0, 24,  1, "px"),
      setting("ambientBlur",   "Ambient blur",    0, 36,  1, "px"),
      setting("contactOpacity","Contact opacity", 0, 100, 1, "%"),
    ],
  },

  {
    id:          "retro-chrome",
    label:       "Retro Chrome Specular",
    family:      "Anisotropic reflection stack",
    description: "Alternating horizontal highlight and lowlight bands recreate the vertical environment reflections visible in polished chrome lettering.",
    mechanism:   "vertical specular banding",
    captures:    ["band count", "band spacing", "chrome contrast"],
    defaults:    { bandCount: 5, bandSpacing: 1.2, chromeContrast: 85 },
    settings: [
      setting("bandCount",     "Chrome bands",   2,   10, 1,   ""),
      setting("bandSpacing",   "Band spacing",   0.5,  4, 0.1, "px"),
      setting("chromeContrast","Chrome contrast", 0,  100, 1,   "%"),
    ],
  },

];

// ─── Derived Lookups ──────────────────────────────────────────────────────────

/** Fast O(1) lookup of an effect by its id. */
export const EFFECT_BY_ID = new Map(EFFECTS.map(effect => [effect.id, effect]));

/** [id, label] pairs used to populate the effect model <select>. */
export const EFFECT_OPTIONS = EFFECTS.map(effect => [effect.id, effect.label]);


// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL RANGE USAGE
// ─────────────────────────────────────────────────────────────────────────────
//
// Declares which global sliders are meaningful for each effect.
// Sliders not in the list are hidden in the editor panel — this keeps the UI
// focused on controls that actually affect the chosen model.
//
// Global slider keys: fontSize, thickness, depth, softness, lightAngle,
//                     intensity, layers
//
// ─────────────────────────────────────────────────────────────────────────────

export const GLOBAL_RANGE_USAGE = Object.freeze({
  bevel:                    ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  ridge:                    ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  extrude:                  ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity", "layers"],
  emboss:                   ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  letterpress:              ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  float:                    ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  neon:                     ["fontSize", "thickness", "depth", "lightAngle", "intensity"],
  "orthographic-terrace":   ["fontSize", "thickness", "intensity"],
  "oblique-relief":         ["fontSize", "thickness", "depth", "softness", "lightAngle", "intensity"],
  "interleaved-stair":      ["fontSize", "thickness", "intensity"],
  "chromatic-registration": ["fontSize", "thickness", "intensity"],
  "specular-rake":          ["fontSize", "thickness", "intensity"],
  "atmospheric-ramp":       ["fontSize", "thickness", "softness", "intensity", "layers"],
  "thermal-plume":          ["fontSize", "thickness"],
  "perspective-cast":       ["fontSize", "thickness", "intensity"],
  "stroke-drop":            ["fontSize", "thickness"],
  "halftone-fill":          ["fontSize", "thickness"],
  "high-separation":        ["fontSize", "thickness"],
  "lateral-aberration":     ["fontSize", "thickness"],
  "ambient-cushion":        ["fontSize", "thickness"],
  "counterphase-edges":     ["fontSize", "thickness"],
  "spectral-tube":          ["fontSize", "thickness"],
  "long-shadow-ramp":       ["fontSize", "thickness"],
  "paper-flexion":          ["fontSize", "thickness"],
  // New effects
  "retro-chrome":           ["fontSize", "thickness", "softness", "intensity"],
  "frost-halo":             ["fontSize", "thickness", "intensity"],
  "vapor-wave":             ["fontSize", "thickness", "softness", "lightAngle", "intensity", "layers"],
});

/** Returns the set of global range field names visible for a given effect id. */
export function visibleGlobalRangeFields(effectId) {
  return new Set(GLOBAL_RANGE_USAGE[effectId] ?? ["fontSize", "thickness", "intensity"]);
}
