// ─── Feature Components ───────────────────────────────────────────────────────
// These components read application state and call context.commit() to update
// it.  They are the "view" layer — they contain no domain logic of their own.
// ─────────────────────────────────────────────────────────────────────────────

import { AppElement } from '../context.js';
import { EFFECT_OPTIONS, EFFECT_BY_ID, CONTROL_TYPES, visibleGlobalRangeFields } from '../domain/effects.js';
import {
  buildShadowModel, buildAudit,
  normalizeField, normalizeParam,
  mergeParams, applyPatch,
  randomStatePatch, randomEffectParams,
} from '../domain/model.js';
import { createDefaultState } from '../domain/state.js';
import { round, toDeg } from '../utils/math.js';

// ─── ShadowControls ───────────────────────────────────────────────────────────
// The main editor panel: text, colours, effect selector, global sliders,
// model-specific parameter controls, and action buttons.

export class ShadowControls extends AppElement {
  mount() {
    // Tracks the last rendered effect id so we can skip innerHTML rebuilds
    // when the effect hasn't changed — destroying range inputs while a user
    // drags them breaks the interaction.
    this._lastParamEffect = null;
    this.innerHTML = `
      <form class="d-grid gap-4">
        <div>
          <label class="form-label small text-app-muted" for="shadowText">Preview text</label>
          <input id="shadowText" class="form-control form-control-lg" data-field="text" type="text" autocomplete="off">
        </div>

        <div class="d-flex flex-wrap gap-2 pt-2">
          <button class="btn btn-warning" type="button" data-action="randomize">
            <i class="bi bi-shuffle me-1"></i> Randomize
          </button>
          <button class="btn btn-outline-light" type="button" data-action="randomize-params">
            <i class="bi bi-dice-5 me-1"></i> Randomize model only
          </button>
          <button class="btn btn-outline-light" type="button" data-action="reset">
            <i class="bi bi-arrow-counterclockwise me-1"></i> Reset
          </button>
        </div>

        <div class="control-grid">
          <div>
            <label class="mini-label">
              <span>Text color</span>
              <span class="text-color-value font-monospace"></span>
            </label>
            <div class="input-group">
              <input class="form-control form-control-color" data-field="textColor" type="color" title="Text color">
              <input class="form-control font-monospace" data-field="textColor" type="text" spellcheck="false">
              <button class="btn btn-outline-light lock-button" type="button"
                data-lock-field="lockTextColor" aria-label="Lock text color for randomize">
                <i class="bi bi-unlock"></i>
              </button>
            </div>
          </div>
          <div>
            <label class="mini-label">
              <span>Background</span>
              <span class="background-color-value font-monospace"></span>
            </label>
            <div class="input-group">
              <input class="form-control form-control-color" data-field="backgroundColor" type="color" title="Background color">
              <input class="form-control font-monospace" data-field="backgroundColor" type="text" spellcheck="false">
              <button class="btn btn-outline-light lock-button" type="button"
                data-lock-field="lockBackgroundColor" aria-label="Lock background color for randomize">
                <i class="bi bi-unlock"></i>
              </button>
            </div>
          </div>
        </div>

        <div class="control-grid">
          <div>
            <label class="mini-label">
              <span>Effect model</span>
              <span class="effect-value"></span>
            </label>
            <select class="form-select" data-field="effect">
              ${EFFECT_OPTIONS.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="mini-label">
              <span>Font model</span>
              <span class="font-value"></span>
            </label>
            <select class="form-select" data-field="fontFamily">
              <option value="system">System Sans</option>
              <option value="display">Heavy Display</option>
              <option value="impact">Impact Condensed</option>
              <option value="serif">Editorial Serif</option>
              <option value="script">Script Signage</option>
              <option value="mono">Monospace Lab</option>
            </select>
          </div>
        </div>

        <div class="control-grid">
          <range-control field="fontSize"   label="Font size"        min="28"  max="180" step="1"   unit="px"></range-control>
          <range-control field="thickness"  label="Text thickness"   min="1"   max="10"  step="1"   unit="/10"></range-control>
          <range-control field="depth"      label="3D depth"         min="0"   max="48"  step="1"   unit="px"></range-control>
          <range-control field="softness"   label="Diffusion / blur" min="0"   max="20"  step="0.1" unit="px"></range-control>
          <range-control field="lightAngle" label="Light angle"      min="0"   max="360" step="1"   unit="°"></range-control>
          <range-control field="intensity"  label="Optical intensity" min="0"  max="100" step="1"   unit="%"></range-control>
          <range-control field="layers"     label="Depth samples"    min="1"   max="36"  step="1"   unit=" layers"></range-control>
        </div>

        <div class="metric-card">
          <div class="d-flex align-items-center justify-content-between gap-3 mb-3">
            <div>
              <div class="fw-semibold">
                <i class="bi bi-toggles2 text-app-accent me-1"></i> Model-specific parameters
              </div>
              <div class="small text-app-muted model-description"></div>
            </div>
            <span class="badge text-bg-warning model-family"></span>
          </div>
          <div class="model-grid model-parameter-controls"></div>
        </div>

        <div class="metric-card small">
          <div class="d-flex align-items-center justify-content-between gap-3">
            <span class="text-app-muted">Contrast</span>
            <span class="contrast-value fw-semibold"></span>
          </div>
          <div class="progress mt-2" role="progressbar" aria-label="Contrast strength">
            <div class="progress-bar contrast-bar"></div>
          </div>
        </div>
      </form>`;

    // ── Event delegation ────────────────────────────────────────────────────
    this.delegate("input",  "[data-field]",      (e, el) => this.updateField(el));
    this.delegate("change", "[data-field]",      (e, el) => this.updateField(el));
    this.delegate("input",  "[data-param-field]",(e, el) => this.updateParam(el));
    this.delegate("change", "[data-param-field]",(e, el) => this.updateParam(el));

    this.delegate("click", "[data-lock-field]", (e, btn) => {
      const field = btn.dataset.lockField;
      this.commit(draft => { draft[field] = !draft[field]; draft.preset = "Custom"; });
    });

    this.delegate("click", "[data-action]", (e, btn) => {
      const action = btn.dataset.action;
      if (action === "randomize") {
        this.commit(draft => applyPatch(draft, randomStatePatch(draft)));
      }
      if (action === "randomize-params") {
        this.commit(draft => {
          mergeParams(draft, { [draft.effect]: randomEffectParams(EFFECT_BY_ID.get(draft.effect)) });
          draft.preset = "Custom";
        });
      }
      if (action === "reset") {
        this.commit(draft => Object.assign(draft, createDefaultState()));
      }
    });

    this.watchState(state => this.render(state));
  }

  updateField(input) {
    const field = input.dataset.field;
    this.commit(draft => {
      draft[field] = normalizeField(field, input.value, draft);
      // Ensure the effect's params are initialised when the model changes
      if (field === "effect") {
        draft.params[draft.effect] ??= structuredClone(EFFECT_BY_ID.get(draft.effect)?.defaults ?? {});
      }
      draft.preset = "Custom";
    });
  }

  updateParam(input) {
    const key = input.dataset.paramField;
    this.commit(draft => {
      draft.params[draft.effect] ??= structuredClone(EFFECT_BY_ID.get(draft.effect)?.defaults ?? {});
      draft.params[draft.effect][key] = normalizeParam(draft.effect, key, input.value, draft);
      draft.preset = "Custom";
    });
  }

  /** Renders a single model-specific parameter control (range or colour). */
  renderParamControl(effect, item, state) {
    const values = state.params?.[effect.id] ?? effect.defaults;
    const value  = values[item.key] ?? effect.defaults?.[item.key];

    if (item.type === CONTROL_TYPES.COLOR) {
      return `
        <div>
          <label class="mini-label">
            <span>${item.label}</span>
            <span class="font-monospace">${value}</span>
          </label>
          <div class="input-group">
            <input class="form-control form-control-color" data-param-field="${item.key}" type="color" value="${value}">
            <input class="form-control font-monospace"     data-param-field="${item.key}" type="text"  value="${value}" spellcheck="false">
          </div>
        </div>`;
    }

    return `
      <div>
        <label class="mini-label">
          <span>${item.label}</span>
          <span>
            <span class="fw-semibold text-light">${value}</span>
            <span>${item.unit ?? ""}</span>
          </span>
        </label>
        <input class="form-range" data-param-field="${item.key}" type="range"
          min="${item.min}" max="${item.max}" step="${item.step}" value="${value}">
      </div>`;
  }

  render(state) {
    // Sync all top-level field inputs
    for (const input of this.$$("[data-field]")) {
      const value = state[input.dataset.field];
      if (input.value !== String(value)) input.value = value;
    }

    const model = buildShadowModel(structuredClone(state));

    // Colour lock labels & buttons
    this.querySelector(".text-color-value").textContent =
      state.lockTextColor ? `${state.textColor} locked` : state.textColor;
    this.querySelector(".background-color-value").textContent =
      state.lockBackgroundColor ? `${state.backgroundColor} locked` : state.backgroundColor;

    for (const btn of this.$$("[data-lock-field]")) {
      const locked = Boolean(state[btn.dataset.lockField]);
      btn.classList.toggle("locked", locked);
      btn.setAttribute("aria-pressed", String(locked));
      btn.title = locked
        ? "Locked: randomize will preserve this color"
        : "Unlocked: randomize may change this color";
      btn.querySelector("i").className = `bi ${locked ? "bi-lock-fill" : "bi-unlock"}`;
    }

    // Hide global sliders that are unused by the current model
    const visibleGlobals = visibleGlobalRangeFields(model.effect.id);
    for (const control of this.$$("range-control")) {
      control.hidden = !visibleGlobals.has(control.getAttribute("field"));
    }

    this.querySelector(".effect-value").textContent      = model.effect.label;
    this.querySelector(".font-value").textContent        = state.fontFamily;
    this.querySelector(".model-description").textContent = model.effect.description;
    this.querySelector(".model-family").textContent      = model.effect.family;

    const effect         = model.effect;
    const paramContainer = this.querySelector(".model-parameter-controls");

    if (effect.id !== this._lastParamEffect) {
      // Effect changed — rebuild the whole param panel.
      this._lastParamEffect = effect.id;
      paramContainer.innerHTML = effect.settings
        .map(item => this.renderParamControl(effect, item, state))
        .join("");
    } else {
      // Same effect — update existing inputs in place so a dragging range
      // slider is never destroyed mid-gesture.
      const values = state.params?.[effect.id] ?? effect.defaults;
      for (const item of effect.settings) {
        const val = String(values[item.key] ?? effect.defaults?.[item.key] ?? "");
        // Sync every input bound to this param key
        for (const input of paramContainer.querySelectorAll(`[data-param-field="${item.key}"]`)) {
          // Never overwrite the value of the element the user is currently
          // touching — that would snap the slider back mid-drag.
          if (input !== document.activeElement && input.value !== val) input.value = val;
        }
        // Update the value readout displayed in the mini-label
        if (item.type === CONTROL_TYPES.RANGE) {
          const input   = paramContainer.querySelector(`input[data-param-field="${item.key}"]`);
          const readout = input?.closest("div")?.querySelector(".fw-semibold.text-light");
          if (readout && readout.textContent !== val) readout.textContent = val;
        } else {
          // COLOR: update the hex string shown in the label
          const anyInput = paramContainer.querySelector(`[data-param-field="${item.key}"]`);
          const label    = anyInput?.closest("div")?.previousElementSibling;
          const span     = label?.querySelector(".font-monospace");
          if (span && span.textContent !== val) span.textContent = val;
        }
      }
    }

    const cr = round(model.contrast, 2);
    this.querySelector(".contrast-value").textContent  = `${cr}:1`;
    this.querySelector(".contrast-bar").style.width    = `${Math.max(4, Math.min(100, model.contrast / 12 * 100))}%`;
  }
}

// ─── RangeControl ─────────────────────────────────────────────────────────────
// Reusable range slider that reads its value from state via field name.
// Usage: <range-control field="depth" label="3D depth" min="0" max="48" step="1" unit="px"></range-control>

export class RangeControl extends AppElement {
  static observedAttributes = ["field", "label", "min", "max", "step", "unit"];

  constructor() {
    super();
    this.signal("field", "depth");
    this.signal("label", "Value");
    this.signal("min",   "0");
    this.signal("max",   "100");
    this.signal("step",  "1");
    this.signal("unit",  "");
  }

  mount() {
    this.innerHTML = `
      <div>
        <label class="mini-label">
          <span class="label-text"></span>
          <span>
            <span class="value-text fw-semibold text-light"></span>
            <span class="unit-text"></span>
          </span>
        </label>
        <input class="form-range" type="range">
      </div>`;

    this.input = this.querySelector("input");
    this.concern.bindText("label", this.querySelector(".label-text"));
    this.concern.bindText("unit",  this.querySelector(".unit-text"));

    // Wire slider attributes whenever the control's own attributes change
    this.effect(["field", "min", "max", "step"], (field, min, max, step) => {
      this.input.dataset.field = field;
      this.input.min  = min;
      this.input.max  = max;
      this.input.step = step;
    });

    // Reflect global state into the slider value
    this.watchState(state => {
      const field = this.concern.value("field");
      const value = state[field];
      if (this.input.value !== String(value)) this.input.value = value;
      this.querySelector(".value-text").textContent = value;
    });
  }
}

// ─── ShadowPreview ────────────────────────────────────────────────────────────
// Live preview of the computed shadow applied to a text element.

export class ShadowPreview extends AppElement {
  mount() {
    this.innerHTML = `
      <div class="preview-stage mb-3">
        <div class="preview-text"></div>
      </div>
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 small text-app-muted">
        <span><i class="bi bi-layers me-1"></i><span class="shadow-count"></span> shadow samples</span>
        <span><i class="bi bi-type me-1"></i><span class="weight-value"></span> computed weight</span>
      </div>`;
    this.watchState(state => this.render(state));
  }

  render(state) {
    const model = buildShadowModel(structuredClone(state));
    const stage = this.querySelector(".preview-stage");
    const text  = this.querySelector(".preview-text");

    stage.style.background = state.backgroundColor;

    // data-text is used by pseudo-element CSS via attr(data-text)
    text.textContent   = state.text || "Shadow Lab";
    text.dataset.text  = text.textContent;
    text.className     = `preview-text ${model.previewClass || ""}`.trim();
    text.style.color       = state.textColor;
    text.style.fontFamily  = model.fontFamily;
    text.style.fontSize    = `${state.fontSize}px`;
    text.style.fontWeight  = model.fontWeight;
    text.style.textShadow  = model.cssValue;

    // Apply any CSS custom properties required by the effect (e.g. --cast-tilt)
    for (const [name, value] of Object.entries(model.cssVars)) {
      text.style.setProperty(name, value);
    }

    this.querySelector(".shadow-count").textContent = model.shadows.length;
    this.querySelector(".weight-value").textContent = model.fontWeight;
  }
}

// ─── ShadowScience ────────────────────────────────────────────────────────────
// Displays the computed optical metrics: light vector compass, luminance,
// contrast, derived colours, and the model's explanatory note.

export class ShadowScience extends AppElement {
  mount() {
    this.innerHTML = `
      <div class="d-flex align-items-center gap-4 mb-4">
        <div class="vector-compass" aria-label="Light vector compass">
          <div class="vector-needle"></div>
        </div>
        <div>
          <div class="small text-app-muted">Light vector</div>
          <div class="fs-5 fw-semibold vector-text"></div>
          <div class="small text-app-muted mt-2">Highlights move toward the light. Cast shadows move in the opposite direction.</div>
        </div>
      </div>
      <div class="row g-3 mb-4 metrics"></div>
      <div class="metric-card">
        <div class="fw-semibold mb-2"><i class="bi bi-info-circle me-1 text-app-accent"></i> Model note</div>
        <div class="small text-app-muted model-note"></div>
      </div>`;
    this.watchState(state => this.render(state));
  }

  render(state) {
    const model = buildShadowModel(structuredClone(state));

    this.querySelector(".vector-needle").style.transform =
      `rotate(${model.vector.angle}deg)`;
    this.querySelector(".vector-text").textContent =
      `${round(model.vector.angle, 0)}° / shadow ${round(toDeg(Math.atan2(model.away.y, model.away.x)), 0)}°`;

    const metrics = [
      ["Text luminance",       round(model.luminance.text, 3)],
      ["Background luminance", round(model.luminance.background, 3)],
      ["Contrast ratio",       `${round(model.contrast, 2)}:1`],
      ["Highlight color",      model.highlight],
      ["Lowlight color",       model.lowlight],
      ["Shadow entries",       model.shadows.length],
    ];
    this.querySelector(".metrics").innerHTML = metrics.map(([label, value]) => `
      <div class="col-6">
        <div class="metric-card h-100">
          <div class="small text-app-muted">${label}</div>
          <div class="fw-semibold font-monospace mt-1">${value}</div>
        </div>
      </div>`).join("");

    this.querySelector(".model-note").textContent = model.notes.join(" ");
  }
}

// ─── ModelAudit ───────────────────────────────────────────────────────────────
// Checks which optical dimensions (geometry, photometry, chroma, sampling,
// temporal) the selected model exposes, and lists its parameters.

export class ModelAudit extends AppElement {
  mount() {
    this.innerHTML = `
      <div class="metric-card mb-3">
        <div class="small text-app-muted mb-1">Selected mechanism</div>
        <div class="fw-semibold mechanism"></div>
      </div>
      <div class="audit-dimensions row g-3 mb-3"></div>
      <div class="metric-card">
        <div class="fw-semibold mb-2">Captured parameters</div>
        <div class="d-flex flex-wrap gap-2 parameter-list"></div>
      </div>`;
    this.watchState(state => this.render(state));
  }

  render(state) {
    const model = buildShadowModel(structuredClone(state));
    const dimensions = [
      ["geometry",   "Geometry"],
      ["photometry", "Photometry"],
      ["chroma",     "Chroma"],
      ["sampling",   "Sampling"],
      ["temporal",   "Temporal"],
    ];

    this.querySelector(".mechanism").textContent =
      `${model.effect.label}: ${model.effect.mechanism}. Strength score ${model.audit.score}/5.`;

    this.querySelector(".audit-dimensions").innerHTML = dimensions.map(([key, label]) => {
      const hit = model.audit.dimensionHits[key];
      return `
        <div class="col-6 col-xl-4">
          <div class="metric-card h-100">
            <div class="d-flex align-items-center gap-2">
              <i class="bi ${hit ? "bi-check-circle-fill text-success" : "bi-dash-circle text-app-muted"}"></i>
              <span>${label}</span>
            </div>
          </div>
        </div>`;
    }).join("");

    this.querySelector(".parameter-list").innerHTML = model.effect.settings.map(item => `
      <span class="parameter-chip">
        <i class="bi ${item.type === CONTROL_TYPES.COLOR ? "bi-palette" : "bi-sliders"}"></i>
        ${item.label}
      </span>`).join("");
  }
}

// ─── CSSOutput ────────────────────────────────────────────────────────────────
// Displays the generated CSS rule and provides a clipboard copy button.

export class CSSOutput extends AppElement {
  mount() {
    this.innerHTML = `
      <pre class="codebox mb-3"><code></code></pre>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button class="btn btn-outline-warning" type="button">
          <i class="bi bi-clipboard me-1"></i> Copy CSS
        </button>
        <span class="small text-app-muted copy-status"></span>
      </div>`;
    this.on(this.querySelector("button"), "click", () => this.copyCSS());
    this.watchState(state => this.render(state));
  }

  render(state) {
    const model = buildShadowModel(structuredClone(state));
    this.css = model.cssRule;
    this.querySelector("code").textContent = this.css;
  }

  async copyCSS() {
    const status = this.querySelector(".copy-status");
    try {
      await navigator.clipboard.writeText(this.css);
      status.textContent = "Copied.";
    } catch {
      status.textContent = "Clipboard unavailable — select the code manually.";
    }
    this.concern.timeout(() => { status.textContent = ""; }, 1800);
  }
}

// ─── PresetPanel ──────────────────────────────────────────────────────────────
// Grid of preset buttons.  Clicking a button applies its patch to the state.

export class PresetPanel extends AppElement {
  mount() {
    // Import PRESETS lazily to avoid a circular import
    import('../domain/presets.js').then(({ PRESETS }) => {
      this.innerHTML = `
        <div class="row g-3">
          ${PRESETS.map(preset => `
            <div class="col-12 col-md-6 col-xl-4">
              <button class="preset-button btn btn-outline-light text-start w-100 h-100 p-3"
                type="button" data-preset="${preset.name}">
                <span class="d-block fw-semibold">${preset.name}</span>
                <span class="d-block small text-app-muted mt-1">${preset.description}</span>
              </button>
            </div>`).join("")}
        </div>`;

      this.delegate("click", "[data-preset]", (e, btn) => {
        const preset = PRESETS.find(p => p.name === btn.dataset.preset);
        if (!preset) return;
        this.commit(draft => { applyPatch(draft, preset.patch); draft.preset = preset.name; });
      });

      this.watchState(state => {
        for (const btn of this.$$("[data-preset]")) {
          btn.classList.toggle("active", btn.dataset.preset === state.preset);
        }
      });
    });
  }
}
