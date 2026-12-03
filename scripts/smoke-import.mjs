import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'MutationObserver', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true, writable: true });
}

const require = createRequire(import.meta.url);
const { createElement } = require('react');
const { flushSync } = require('react-dom');
const { createRoot } = require('react-dom/client');

const builds = [
  ['esm', await import('../dist/esm/index.mjs')],
  ['cjs', require('../dist/cjs/index.cjs')],
];

for (const [name, lib] of builds) {
  const container = document.createElement('div');
  const root = createRoot(container);
  flushSync(() => root.render(createElement(lib.RdsButton, { label: 'Smoke' })));
  const html = container.innerHTML;
  root.unmount();
  if (!html.includes('Smoke')) throw new Error(`${name}: RdsButton did not render`);
  console.log(`${name}: ${Object.keys(lib).length} exports, RdsButton renders under jsdom`);
}
