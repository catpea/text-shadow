// ─── Shadow Lab — Entry Point ─────────────────────────────────────────────────
// Imports all custom element classes and registers them with the browser.
// The HTML in index.html uses these tag names directly.
//
// Import order matters: context.js depends on reactive.js and state.js;
// components depend on context.js and domain modules.  All dependencies are
// acyclic, so the browser module graph resolves cleanly.
// ─────────────────────────────────────────────────────────────────────────────

import { ApplicationContext } from './context.js';
import {
  AppNavbar, NavLink, AppShell, AppContainer,
  AppGrid, HeroSection, UICard, AppFooter,
} from './components/layout.js';
import {
  ShadowControls, RangeControl, ShadowPreview,
  ShadowScience, ModelAudit, CSSOutput, PresetPanel,
} from './components/features.js';

// ── Register all custom elements ──────────────────────────────────────────────
// Tag names must contain a hyphen (Web Components requirement).

customElements.define("application-context", ApplicationContext);

customElements.define("app-navbar",    AppNavbar);
customElements.define("nav-link",      NavLink);
customElements.define("app-shell",     AppShell);
customElements.define("app-container", AppContainer);
customElements.define("app-grid",      AppGrid);
customElements.define("hero-section",  HeroSection);
customElements.define("ui-card",       UICard);
customElements.define("app-footer",    AppFooter);

customElements.define("shadow-controls", ShadowControls);
customElements.define("range-control",   RangeControl);
customElements.define("shadow-preview",  ShadowPreview);
customElements.define("shadow-science",  ShadowScience);
customElements.define("model-audit",     ModelAudit);
customElements.define("css-output",      CSSOutput);
customElements.define("preset-panel",    PresetPanel);
