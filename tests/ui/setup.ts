// Runs before every test file. Only the jsdom (component) tests need these browser shims.
import { afterEach } from 'vitest';

if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');
  afterEach(() => {
    cleanup();
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  // jsdom has no layout engine: offsetParent is always null, which would hide every element
  // from the dialog focus logic. Treat connected elements as visible.
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get() {
      return this.isConnected ? document.body : null;
    }
  });
  window.scrollTo = () => undefined;
}
