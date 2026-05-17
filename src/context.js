// ─── Application Context & Base Element ──────────────────────────────────────
// ApplicationContext is the single state root for the whole app.
// AppElement is the base class for every feature and layout component — it
// provides typed accessors to the nearest ApplicationContext in the DOM tree.
// ─────────────────────────────────────────────────────────────────────────────

import { ReactiveHTMLElement } from './reactive.js';
import { createDefaultState } from './domain/state.js';

// ─── ApplicationContext ───────────────────────────────────────────────────────

export class ApplicationContext extends ReactiveHTMLElement {
  constructor() {
    super();
    // { equals: () => false } forces subscribers to re-run on every commit,
    // even when the root object reference stays the same after structuredClone.
    this.state = this.signal("state", createDefaultState(), { equals: () => false });
  }

  mount() {
    // Expose the context on window for easy browser-console debugging.
    window.ShadowLab = this;
  }

  /**
   * The only sanctioned way to update state.
   * Clones the current state, hands the draft to `mutator`, then replaces
   * the signal value — triggering all subscriber components to re-render.
   */
  commit(mutator) {
    const draft = structuredClone(this.state.value);
    mutator(draft);
    this.state.value = draft;
  }
}

// ─── AppElement ───────────────────────────────────────────────────────────────

export class AppElement extends ReactiveHTMLElement {
  /** The nearest ApplicationContext ancestor in the DOM tree. */
  get context() { return this.closest("application-context"); }

  /** Shortcut: current state snapshot. */
  get state()   { return this.context.state.value; }

  /** Shortcut: commit a mutation through the context. */
  commit(mutator) { this.context.commit(mutator); }

  /**
   * Subscribes to the root state signal.
   * `fn` is called with the new state value on every commit.
   * The subscription is automatically disposed when this element disconnects.
   */
  watchState(fn) { return this.subscribe(this.context.state, fn); }
}
