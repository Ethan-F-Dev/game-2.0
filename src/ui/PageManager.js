// src/ui/PageManager.js — Pure-logic page state machine

export class PageManager {
  constructor() {
    this._pages = new Map();
    this._history = [];
    this._current = null;
    this._currentParams = null;
  }

  register(pageId, callbacks = {}) {
    this._pages.set(pageId, {
      onEnter: typeof callbacks.onEnter === 'function' ? callbacks.onEnter : () => {},
      onExit: typeof callbacks.onExit === 'function' ? callbacks.onExit : () => {},
    });
  }

  has(pageId) {
    return this._pages.has(pageId);
  }

  get current() {
    return this._current;
  }

  get history() {
    return this._history.map((entry) => ({ ...entry }));
  }

  goTo(pageId, params = null) {
    if (!this._pages.has(pageId)) {
      throw new Error(`PageManager: unknown page "${pageId}"`);
    }
    if (pageId === this._current) return;

    if (this._current !== null) {
      const prev = this._pages.get(this._current);
      prev.onExit();
      this._history.push({ pageId: this._current, params: this._currentParams });
    }

    this._current = pageId;
    this._currentParams = params;
    this._pages.get(pageId).onEnter(params);
  }

  back() {
    if (this._history.length === 0) return;
    const prev = this._history.pop();

    if (this._current !== null) {
      const curr = this._pages.get(this._current);
      curr.onExit();
    }

    this._current = prev.pageId;
    this._currentParams = prev.params;
    this._pages.get(this._current).onEnter(prev.params);
  }
}