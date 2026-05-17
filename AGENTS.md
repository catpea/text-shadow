# AGENTS.md — Shadow Lab

Guide for AI agents (Claude Code, Copilot, etc.) working on this codebase.

---

## Architecture in one sentence

Shadow Lab is a pure ES-module single-page app with no build step: custom
elements render Bootstrap HTML, a hand-written reactive layer propagates
state changes, and a domain model converts state to CSS `text-shadow` strings.

---

## Key files and what they own

| File | Owns |
|---|---|
| `src/domain/effects.js` | EFFECTS array — one entry per shadow model |
| `src/domain/presets.js` | PRESETS array — named state snapshots |
| `src/domain/model.js`   | `buildShadowModel()` — all CSS generation logic |
| `src/domain/state.js`   | BASE_STATE, FONT_STACKS, factory functions |
| `src/reactive.js`       | Signal, Scope, Concern, ReactiveHTMLElement |
| `src/context.js`        | ApplicationContext (state root), AppElement |
| `src/components/layout.js`   | Structural custom elements |
| `src/components/features.js` | Feature custom elements |
| `styles.css`            | All CSS including keyframe animations |
| `index.html`            | HTML shell only — no logic |

---

## How to add a new shadow effect

### Step 1 — Register the model in `effects.js`

Append an entry to the `EFFECTS` array.  Use the `setting()` and
`colorSetting()` helper functions.  The full template is at the top of that
file.  Critical fields:

- `id` — unique, lowercase, hyphens only (becomes the CSS class `effect-<id>`)
- `defaults` — must have one key for every entry in `settings`
- `captures` — short dimension names for the audit panel (free text)

Also add the effect id to `GLOBAL_RANGE_USAGE` listing which global sliders
(`fontSize`, `thickness`, `depth`, `softness`, `lightAngle`, `intensity`,
`layers`) are meaningful for this model.

### Step 2 — Write the CSS generation in `model.js`

Find the `// ─── Effect builders ───` comment in `buildShadowModel()`.
Add an `if (effect.id === "your-id") { ... }` block.  The block should:

- Read parameters with `param(state, "key", defaultValue)`
- Push shadow tokens with `shadows.push(shadowEntry(x, y, blur, color))`
- Optionally set `cssVars["--my-var"] = value` for CSS custom properties
- Optionally set `extraCss` for pseudo-element or keyframe rules
- Push an explanatory string to `notes`

If the effect manages its own edge geometry and should skip the generic
ink-thickness pre-processing, add its id to `TECHNICAL_EFFECTS`.

### Step 3 — Add CSS if needed (`styles.css`)

Only needed when the effect uses a pseudo-element or animation.  Add:

- A `.preview-text.effect-<id>::before` or `::after` rule reading the custom
  properties set in `cssVars`
- A `@keyframes shadow-lab-<id>` block if the effect animates

### Step 4 — Add presets (`presets.js`)

Optional.  The template at the top of that file shows every available field.

---

## How to add a preset

Open `src/domain/presets.js`.  Append an object to `PRESETS`.  Only include
fields that differ from the defaults — the rest are inherited.  Model-specific
params go inside `params: { "<effect-id>": { ... } }`.

---

## State shape

```js
{
  preset:          string,   // display name of the active preset
  text:            string,
  textColor:       string,   // lowercase 6-digit hex
  backgroundColor: string,
  lockTextColor:       boolean,
  lockBackgroundColor: boolean,
  effect:      string,   // effect id from effects.js
  fontSize:    number,   // px
  fontFamily:  string,   // key in FONT_STACKS
  thickness:   number,   // 1–10
  depth:       number,   // px
  softness:    number,   // px
  lightAngle:  number,   // degrees
  intensity:   number,   // 0–100
  layers:      number,   // integer
  params: {
    [effectId]: { [paramKey]: number | string }
  }
}
```

State is never mutated directly.  All updates go through
`context.commit(draft => { draft.field = value; })`.

---

## Testing without a browser

The domain layer (`utils/`, `domain/`) has no DOM dependencies and can be
tested in Node with:

```bash
node --input-type=module <<'EOF'
import { buildShadowModel } from './src/domain/model.js';
import { createDefaultState } from './src/domain/state.js';
const state = createDefaultState();
const model = buildShadowModel(state);
console.log(model.cssValue);
EOF
```

---

## Conventions

- **No bundler** — every file is a native ES module.  Use only relative imports.
- **No framework** — custom elements + the hand-written reactive layer only.
- **No comments on the obvious** — comment the *why*, not the *what*.
- **Immutable state** — always `structuredClone` before mutating in `commit()`.
- **Colour strings** — normalise to lowercase 6-digit hex (`#rrggbb`).
- **CSS custom properties** — prefix with `--shadow-lab-` or `--<model-id>-`.
