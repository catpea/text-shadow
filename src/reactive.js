// ─── Tiny Reactive Layer ──────────────────────────────────────────────────────
// Three building blocks: Scope (lifetime), Signal (value), Concern (combined).
// ReactiveHTMLElement wires a Concern to a Custom Element lifecycle.
// ─────────────────────────────────────────────────────────────────────────────

/** Returns true when value is neither null nor undefined. */
export const hasValue = value => value !== null && value !== undefined;

// Calls the dispose method of a single cleanup item, regardless of its shape.
function disposeOne(item) {
  if (!item) return;
  if (typeof item === "function")               return item();
  if (typeof item.dispose === "function")       return item.dispose();
  if (typeof item[Symbol.dispose] === "function") return item[Symbol.dispose]();
}

// ─── Scope ───────────────────────────────────────────────────────────────────
// Tracks disposable resources and tears them all down on dispose().

export class Scope {
  #items = [];
  #disposed = false;

  /** Registers one or more cleanup items (functions, objects with .dispose). */
  collect(...items) {
    const flat = items.flat(Infinity).filter(Boolean);
    // If already disposed, clean up any newly collected items immediately.
    if (this.#disposed) {
      for (let i = flat.length - 1; i >= 0; i--) disposeOne(flat[i]);
      return this;
    }
    this.#items.push(...flat);
    return this;
  }

  /** Shorthand: register a single cleanup function. */
  defer(fn) { return this.collect(fn); }

  /** Sets a timeout and registers its clearTimeout as a cleanup item. */
  timeout(fn, ms) {
    const id = setTimeout(fn, ms);
    this.collect(() => clearTimeout(id));
    return id;
  }

  /** Runs all cleanup items in reverse registration order. Idempotent. */
  dispose() {
    if (this.#disposed) return;
    this.#disposed = true;
    const items = this.#items.splice(0);
    for (let i = items.length - 1; i >= 0; i--) disposeOne(items[i]);
  }
}

// ─── Signal ───────────────────────────────────────────────────────────────────
// Holds a single reactive value. Subscribers are called synchronously on change.

export class Signal {
  #value;
  #subscribers = new Set();
  #equals;

  constructor(value, options = {}) {
    this.#equals = options.equals ?? Object.is;
    this.#value = value;
  }

  get value()      { return this.#value; }
  set value(next)  { this.set(next); }

  /** Updates the value. Returns true when subscribers were notified. */
  set(next, options = {}) {
    const equals = options.force ? () => false : this.#equals;
    if (equals(next, this.#value)) return false;
    const previous = this.#value;
    this.#value = next;
    for (const fn of [...this.#subscribers]) fn(this.#value, previous);
    return true;
  }

  /**
   * Registers a subscriber function.
   * `options.immediate` (default true) calls fn with the current value right away.
   * Returns an unsubscribe function.
   */
  subscribe(fn, options = {}) {
    this.#subscribers.add(fn);
    if (options.immediate !== false) fn(this.#value, undefined);
    return () => this.#subscribers.delete(fn);
  }
}

// ─── Concern ─────────────────────────────────────────────────────────────────
// Extends Scope with a named signal registry and a suite of reactive helpers.

export class Concern extends Scope {
  #signals = new Map();

  /**
   * Creates or retrieves a named signal.
   * When called with a Signal instance, registers it under the name.
   * When called with a value, sets an existing signal or creates a new one.
   */
  signal(name, value, options) {
    if (value instanceof Signal) {
      this.#signals.set(name, value);
      return value;
    }
    let signal = this.#signals.get(name);
    if (!signal) {
      signal = new Signal(value, options);
      this.#signals.set(name, signal);
      return signal;
    }
    if (arguments.length > 1) signal.value = value;
    return signal;
  }

  /** Returns the Signal for a name or the signal itself if given a Signal. */
  resolve(source) { return source instanceof Signal ? source : this.signal(source); }

  /** Returns the current value of a named signal or Signal instance. */
  value(source) { return this.resolve(source).value; }

  /** Subscribes to a signal and registers the unsubscribe as a cleanup item. */
  subscribe(source, fn, options) {
    const unsubscribe = this.resolve(source).subscribe(fn, options);
    this.collect(unsubscribe);
    return unsubscribe;
  }

  /**
   * Reacts to one or more signals: runs fn whenever any input changes.
   * fn receives the current values of all inputs as positional arguments.
   * If any input is null/undefined, fn is skipped unless `options.allowPartial`.
   */
  effect(sources, fn, options = {}) {
    const input = (Array.isArray(sources) ? sources : [sources])
      .map(source => this.resolve(source));
    let cleanup = null;
    let wiring = true;

    const run = () => {
      if (wiring) return;
      const values = input.map(signal => signal.value);
      if (!options.allowPartial && !values.every(hasValue)) return;
      disposeOne(cleanup);
      cleanup = fn(...values);
    };

    for (const signal of input) this.collect(signal.subscribe(run, { immediate: false }));
    this.collect(() => disposeOne(cleanup));
    wiring = false;
    run();
    return this;
  }

  /** Creates signals for each observed attribute name (without setting values). */
  attributes(element, names = element.constructor.observedAttributes ?? []) {
    for (const name of names) this.signal(name);
    return this;
  }

  /** Reads current attribute values from the DOM element into signals. */
  hydrateAttributes(element, names = element.constructor.observedAttributes ?? []) {
    for (const name of names) {
      if (element.hasAttribute(name)) this.attribute(name, element.getAttribute(name));
    }
    return this;
  }

  /** Sets a named signal to `value` if value is non-null; returns the signal. */
  attribute(name, value) {
    if (hasValue(value)) this.signal(name).value = value;
    return this.signal(name);
  }

  /** Adds an event listener and registers its removal as a cleanup item. */
  on(target, eventName, handler, options) {
    target.addEventListener(eventName, handler, options);
    this.collect(() => target.removeEventListener(eventName, handler, options));
    return this;
  }

  /** Event delegation: listens on `root`, matches events against `selector`. */
  delegate(root, eventName, selector, handler, options) {
    return this.on(root, eventName, event => {
      const match = event.target.closest?.(selector);
      if (match && root.contains(match)) handler(event, match);
    }, options);
  }

  /** Keeps a text node's content in sync with a signal value. */
  bindText(source, node, fallback = "") {
    this.subscribe(source, value => {
      const next = hasValue(value) ? String(value) : fallback;
      if (node.textContent !== next) node.textContent = next;
    });
    return this;
  }

  /**
   * Keeps an element attribute in sync with a signal value.
   * fn transforms the signal value before writing; false/null/undefined removes the attribute.
   */
  bindAttribute(source, element, attributeName, fn = value => value) {
    this.subscribe(source, value => {
      const next = fn(value);
      if (next === false || next === null || next === undefined) {
        element.removeAttribute(attributeName);
      } else {
        element.setAttribute(attributeName, next === true ? "" : String(next));
      }
    });
    return this;
  }
}

// ─── ReactiveHTMLElement ──────────────────────────────────────────────────────
// Base class for Custom Elements that own a Concern (signals + cleanup).

export class ReactiveHTMLElement extends HTMLElement {
  #mounted = false;

  constructor() {
    super();
    this.concern = new Concern();
    // Pre-create signals for every declared observed attribute.
    this.concern.attributes(this);
  }

  connectedCallback() {
    // Guard against re-running mount() when moved in the DOM.
    if (this.#mounted) return;
    this.#mounted = true;
    this.concern.hydrateAttributes(this);
    this.mount?.();
  }

  disconnectedCallback() {
    this.unmount?.();
    this.concern.dispose();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (Object.is(oldValue, newValue)) return;
    this.concern.attribute(name, newValue);
  }

  // ── Convenience proxies onto this.concern ──────────────────────────────────
  signal(name, value, options)   { return this.concern.signal(name, value, options); }
  subscribe(source, fn, options) { return this.concern.subscribe(source, fn, options); }
  effect(sources, fn, options)   { return this.concern.effect(sources, fn, options); }

  /** Queries the first matching descendant. */
  $(selector) { return this.querySelector(selector); }

  /** Queries all matching descendants as an array. */
  $$(selector) { return [...this.querySelectorAll(selector)]; }

  /** Replaces innerHTML and returns this. */
  html(content) { this.innerHTML = content; return this; }

  /**
   * on(target, eventName, handler) — normal addEventListener
   * on(eventName, handler, options) — shorthand for addEventListener on `this`
   */
  on(target, eventName, handler, options) {
    if (typeof target === "string") return this.concern.on(this, target, eventName, handler);
    return this.concern.on(target, eventName, handler, options);
  }

  /** Attaches a delegated event listener rooted at `this`. */
  delegate(eventName, selector, handler, options) {
    return this.concern.delegate(this, eventName, selector, handler, options);
  }
}
