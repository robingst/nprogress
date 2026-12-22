import source from '#lib/nprogress.js?raw';
import css from '#lib/nprogress.css?raw';

/** A fresh copy of the library, loaded the way a CommonJS bundler does. */
export function load() {
  const module = { exports: {} };
  new Function('module', 'exports', source)(module, module.exports);
  return module.exports;
}

export function addStyles(extra = '') {
  const style = document.createElement('style');
  style.textContent = css + extra;
  document.head.append(style);
  return style;
}
