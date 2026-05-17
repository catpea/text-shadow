// ─── Layout Components ────────────────────────────────────────────────────────
// Pure structural components.  None of these read application state; they only
// project their own observed attributes into Bootstrap HTML.
// ─────────────────────────────────────────────────────────────────────────────

import { AppElement } from '../context.js';

// ─── AppNavbar ────────────────────────────────────────────────────────────────
// Usage: <app-navbar brand="Shadow Lab" icon="bi-bounding-box-circles">
//          <nav-link text="Editor" to="#editor"></nav-link>
//        </app-navbar>

export class AppNavbar extends AppElement {
  static observedAttributes = ["brand", "icon"];

  constructor() {
    super();
    this.signal("brand", "Application");
    this.signal("icon",  "bi-app");
  }

  mount() {
    const children = [...this.childNodes];
    this.innerHTML = `
      <nav class="navbar navbar-expand-lg sticky-top border-bottom border-secondary-subtle navbar-blur">
        <div class="container-xl py-2">
          <a class="navbar-brand d-flex align-items-center gap-2" href="#">
            <i class="brand-icon bi text-app-accent"></i>
            <span class="brand-text fw-semibold"></span>
          </a>
          <button class="navbar-toggler" type="button"
            data-bs-toggle="collapse" data-bs-target="#shadowLabNavbar"
            aria-controls="shadowLabNavbar" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="shadowLabNavbar">
            <div class="navbar-nav ms-auto nav-slot"></div>
          </div>
        </div>
      </nav>`;
    this.querySelector(".nav-slot").append(...children);
    this.concern.bindText("brand", this.querySelector(".brand-text"));
    this.subscribe("icon", icon => {
      this.querySelector(".brand-icon").className = `brand-icon bi ${icon || "bi-app"} text-app-accent`;
    });
  }
}

// ─── NavLink ──────────────────────────────────────────────────────────────────
// Usage: <nav-link text="Label" to="#anchor"></nav-link>

export class NavLink extends AppElement {
  static observedAttributes = ["text", "to"];

  constructor() {
    super();
    this.signal("text", "Link");
    this.signal("to",   "#");
  }

  mount() {
    this.innerHTML = `<a class="nav-link" href="#"></a>`;
    const anchor = this.querySelector("a");
    this.concern.bindText("text", anchor);
    this.concern.bindAttribute("to", anchor, "href", value => value || "#");
  }
}

// ─── AppShell ─────────────────────────────────────────────────────────────────
// Wraps all direct children in a <main> element.

export class AppShell extends AppElement {
  mount() {
    const children = [...this.childNodes];
    this.innerHTML = `<main class="pb-4 pb-xl-5"></main>`;
    this.querySelector("main").append(...children);
  }
}

// ─── AppContainer ─────────────────────────────────────────────────────────────
// Usage: <app-container size="xl">...</app-container>

export class AppContainer extends AppElement {
  static observedAttributes = ["size"];

  constructor() {
    super();
    this.signal("size", "xl");
  }

  mount() {
    const children = [...this.childNodes];
    this.innerHTML = `<div class="container-xl py-4 py-xl-5"></div>`;
    this.querySelector("div").append(...children);
    this.subscribe("size", size => {
      this.firstElementChild.className = `${size ? `container-${size}` : "container"} py-4 py-xl-5`;
    });
  }
}

// ─── AppGrid ──────────────────────────────────────────────────────────────────
// Usage: <app-grid columns="2">...</app-grid>
// Wraps each direct child element in a Bootstrap column div.

export class AppGrid extends AppElement {
  static observedAttributes = ["columns"];

  constructor() {
    super();
    this.signal("columns", "2");
  }

  mount() {
    const children = [...this.childNodes];
    this.innerHTML = `<section class="row g-4 mb-4"></section>`;
    const row = this.querySelector("section");

    for (const child of children) {
      // Skip whitespace text nodes between elements
      if (child.nodeType === Node.TEXT_NODE && !child.textContent.trim()) continue;
      const col = document.createElement("div");
      col.className = "app-grid-col";
      col.append(child);
      row.append(col);
    }

    this.subscribe("columns", value => {
      const n        = Math.max(1, Math.min(4, Number(value) || 2));
      const colClass =
        n === 1 ? "col-12" :
        n === 2 ? "col-12 col-xl-6" :
        n === 3 ? "col-12 col-md-6 col-xl-4" :
                  "col-12 col-md-6 col-xl-3";
      for (const col of this.querySelectorAll(".app-grid-col")) col.className = `app-grid-col ${colClass}`;
    });
  }
}

// ─── HeroSection ──────────────────────────────────────────────────────────────
// Usage: <hero-section eyebrow="..." title="..." text="..."></hero-section>

export class HeroSection extends AppElement {
  static observedAttributes = ["eyebrow", "title", "text"];

  constructor() {
    super();
    this.signal("eyebrow", "");
    this.signal("title",   "");
    this.signal("text",    "");
  }

  mount() {
    this.innerHTML = `
      <section class="hero-panel p-4 p-xl-5 mb-4">
        <div class="row align-items-center g-4">
          <div class="col-xl-8">
            <div class="soft-pill d-inline-flex align-items-center gap-2 mb-3">
              <i class="bi bi-lightbulb text-app-accent"></i>
              <span class="hero-eyebrow"></span>
            </div>
            <h1 class="display-5 fw-bold lh-1 mb-3 hero-title"></h1>
            <p class="lead text-app-muted mb-0 hero-text"></p>
          </div>
          <div class="col-xl-4">
            <div class="metric-card">
              <div class="small text-app-muted mb-2">Model philosophy</div>
              <div class="fw-semibold">A strong text-shadow model exposes geometry, light, material response, chroma, sampling, and temporal behaviour when those dimensions matter.</div>
            </div>
          </div>
        </div>
      </section>`;
    this.concern.bindText("eyebrow", this.querySelector(".hero-eyebrow"));
    this.concern.bindText("title",   this.querySelector(".hero-title"));
    this.concern.bindText("text",    this.querySelector(".hero-text"));
  }
}

// ─── UICard ───────────────────────────────────────────────────────────────────
// Usage: <ui-card title="..." subtitle="..." icon="bi-icon-name">...</ui-card>

export class UICard extends AppElement {
  static observedAttributes = ["title", "subtitle", "icon"];

  constructor() {
    super();
    this.signal("title",    "Card");
    this.signal("subtitle", "");
    this.signal("icon",     "bi-square");
  }

  mount() {
    const children = [...this.childNodes];
    this.innerHTML = `
      <section class="glass-card h-100 mb-3">
        <header class="card-header bg-transparent border-secondary-subtle px-4 py-3">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div>
              <div class="d-flex align-items-center gap-2 fw-semibold">
                <i class="card-icon bi text-app-accent"></i>
                <span class="card-title-text"></span>
              </div>
              <div class="small text-app-muted mt-1 card-subtitle-text"></div>
            </div>
          </div>
        </header>
        <div class="card-body p-4 card-content"></div>
      </section>`;
    this.querySelector(".card-content").append(...children);
    this.concern.bindText("title",    this.querySelector(".card-title-text"));
    this.concern.bindText("subtitle", this.querySelector(".card-subtitle-text"));
    this.subscribe("icon", icon => {
      this.querySelector(".card-icon").className = `card-icon bi ${icon || "bi-square"} text-app-accent`;
    });
  }
}

// ─── AppFooter ────────────────────────────────────────────────────────────────
// Usage: <app-footer text="..."></app-footer>

export class AppFooter extends AppElement {
  static observedAttributes = ["text"];

  constructor() {
    super();
    this.signal("text", "");
  }

  mount() {
    this.innerHTML = `
      <footer class="border-top border-secondary-subtle py-4">
        <div class="container-xl small text-app-muted footer-text"></div>
      </footer>`;
    this.concern.bindText("text", this.querySelector(".footer-text"));
  }
}
