# SKILL.md — Shadow Lab Model Reference

This document describes the shadow domain model that Shadow Lab implements.
It is intended for developers who want to understand the optical logic, extend
it, or replicate the calculations in another environment.

---

## Global optical parameters

These sliders apply to most models.  Each model declares which ones it uses
via `GLOBAL_RANGE_USAGE` in `effects.js`; unused sliders are hidden.

| Parameter | Range | Meaning |
|---|---|---|
| `fontSize` | 28–180 px | Display size of the preview text |
| `thickness` | 1–10 | Controls computed font weight (420 + thickness × 58) |
| `depth` | 0–48 px | Distance from the face to the shadow plane |
| `softness` | 0–20 px | Gaussian blur radius — how diffuse the shadow edge is |
| `lightAngle` | 0–360° | Direction light comes *from* (0° = right, 90° = down) |
| `intensity` | 0–100% | Global shadow opacity multiplier |
| `layers` | 1–36 | Sample count for multi-sample effects |

### Light vector

`lightAngle` is converted to a unit vector using standard polar coordinates:

```
vector.x = cos(lightAngle)   // positive = right
vector.y = sin(lightAngle)   // positive = down (CSS coordinate space)
away.x   = -vector.x         // shadow direction
away.y   = -vector.y
```

---

## Derived colours

Every model receives three computed colour references derived from the text and
background colours.  These adapt automatically when the user changes colours.

| Name | Derivation |
|---|---|
| `highlight` | Text colour mixed 62% toward white (adjusted for luminance) |
| `lowlight`  | Text colour mixed 42–74% toward black |
| `ambient`   | Background colour mixed 75% toward black (or pure black on light backgrounds) |

---

## Effect model families

### Raised / Stamped Surface
*bevel, emboss, letterpress, ridge*

Use signed edge offsets along the light and shadow vectors to produce surface
normal cues.  A highlight on the light side and a lowlight on the shadow side
create the illusion of a raised or depressed surface.

### Depth & Projection
*extrude, float, orthographic-terrace, oblique-relief, atmospheric-ramp, perspective-cast*

Sample the space between the face and the shadow plane.  The `layers` parameter
controls how many samples are taken.  Each sample is placed along the `away`
vector at an interpolated depth, colour, and blur.

### Edge & Stroke
*interleaved-stair, chromatic-registration, specular-rake, stroke-drop, halftone-fill, counterphase-edges*

Concentrate shadow entries near the glyph edge.  These models do not use the
`addInkThickness` pre-processing and are listed in `TECHNICAL_EFFECTS`.

### Glow & Emission
*neon, spectral-tube, thermal-plume, frost-halo*

Use zero-offset shadows at increasing blur radii to simulate a light source
centred on the glyph.  `spectral-tube` and `thermal-plume` are animated via CSS
keyframes.

### Chromatic & Color
*lateral-aberration, high-separation, long-shadow-ramp, vapor-wave*

Exploit colour to imply depth or artistic intent.  `long-shadow-ramp` and
`vapor-wave` sample a colour gradient along the projection direction.

### Material & Surface Finish
*paper-flexion, ambient-cushion, retro-chrome*

Simulate physical materials.  `retro-chrome` uses alternating vertical specular
bands.  `paper-flexion` sets `letter-spacing` via a CSS custom property in
addition to its shadow.

---

## Audit dimensions

The model strength audit checks each effect against five optical dimensions by
pattern-matching its parameter keys:

| Dimension | What it means |
|---|---|
| Geometry | Shape: width, depth, distance, angle, scale, perspective |
| Photometry | Light intensity: opacity, gain, blur, saturation, darkness |
| Chroma | Colour: hue, channel, ink, substrate |
| Sampling | Discrete samples: count, steps, stride |
| Temporal | Animation: interval, flicker, burn cadence |

A score of 5/5 means the model has a parameter for every dimension.

---

## CSS output format

The generated CSS output targets a class `.shadow-lab-text`.  Effects that need
pseudo-elements emit `::before` or `::after` rules inline after the main block.
Animated effects emit a `@keyframes` rule.

```css
.shadow-lab-text {
  color: #f4efe2;
  background: #17130e;
  font-family: 'Arial Black', 'Arial Bold', Gadget, sans-serif;
  font-size: 86px;
  font-weight: 768;
  line-height: 0.95;
  text-shadow:
    0.7px 0.7px 0px rgba(255, 247, 234, 0.562),
    /* … */;
}
```

---

## Adding a model — checklist

```
[ ] Add entry to EFFECTS array in effects.js
[ ] Add id to GLOBAL_RANGE_USAGE in effects.js
[ ] Add CSS generation block in buildShadowModel() in model.js
[ ] Add id to TECHNICAL_EFFECTS in model.js (if needed)
[ ] Add CSS class rule in styles.css (if pseudo-element or animation needed)
[ ] Add presets in presets.js (optional)
```
