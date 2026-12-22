import NProgress from './nprogress.js';
import { hold } from './hold.mjs';

/** For a `router.push()` to a file to download: the page stays, and nothing tells that it is over. */
const MAX_DURATION = 30000;
/** Where Next.js keeps the current page in the history state. */
const PAGE = '__PRIVATE_NEXTJS_INTERNALS_TREE';

let release = null;
let timer;

function end() {
  clearTimeout(timer);
  if (release) release();
  release = null;
}

/**
 * The App Router says when a navigation starts, not when it ends. But it writes
 * in the history each time it shows a page, even when the address is the same.
 */
function watchHistory() {
  for (const method of ['pushState', 'replaceState']) {
    const original = window.history[method];
    window.history[method] = function(state, ...args) {
      // The app can write in the history too: Next.js then copies the current page as is.
      const isSamePage = !!state && !!state[PAGE] && state[PAGE] === window.history.state?.[PAGE];
      const result = original.call(this, state, ...args);
      if (!isSamePage) end();
      return result;
    };
  }

  // Back to a page that the browser had frozen while it was leaving.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) end();
  });
}

if (typeof window !== 'undefined') watchHistory();

/**
 * Shows the bar during the navigations of the App Router. Export it from
 * `instrumentation-client.js`:
 *
 *     export { onRouterTransitionStart } from 'nprogress/next';
 */
export function onRouterTransitionStart(url) {
  // `mailto:` and the like open another app.
  if (!/^https?:$/.test(new URL(url, window.location.href).protocol)) return;

  const previous = release;
  release = hold(NProgress);
  if (previous) previous();

  clearTimeout(timer);
  timer = setTimeout(end, MAX_DURATION);
}
