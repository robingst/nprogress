import { createElement, StrictMode, act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import shared from '../nprogress.js';
import { onRouterTransitionStart } from '../next.mjs';
import { useNProgress } from '../react.mjs';
import { addStyles, load } from './load.js';

let NProgress;
let style;
const root = () => document.querySelector('#nprogress');
const bar = () => document.querySelector('#nprogress .bar');
const spoken = () => document.querySelector('[aria-live]')?.textContent;
const width = () => document.documentElement.clientWidth;

beforeEach(() => {
  vi.useFakeTimers();
  NProgress = load();
  style = addStyles();
});

afterEach(() => {
  NProgress.remove();
  style.remove();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('style');
  vi.useRealTimers();
});

describe('delay', () => {
  beforeEach(() => NProgress.configure({ delay: 150 }));

  test('shows nothing for a short loading', () => {
    NProgress.start();
    expect(NProgress.isStarted()).toBe(true);
    vi.advanceTimersByTime(149);
    NProgress.done();
    expect(NProgress.isStarted()).toBe(false);
    for (let time = 0; time < 1000; time += 50) {
      expect(root()).toBeNull();
      vi.advanceTimersByTime(50);
    }
    expect(document.documentElement.classList.contains('nprogress-busy')).toBe(false);
  });

  test('shows a longer loading where it is by then', () => {
    NProgress.start();
    NProgress.set(0.4);
    vi.advanceTimersByTime(150);
    expect(bar().style.transform).toContain('-60%');
    NProgress.done();
    vi.advanceTimersByTime(400);
    expect(root()).toBeNull();
  });

  test('starts the delay again for the next loading', () => {
    NProgress.start().done().start();
    vi.advanceTimersByTime(149);
    expect(root()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(root()).not.toBeNull();
  });

  test('done(true) shows the bar anyway, remove() and fail() do not', () => {
    NProgress.start().fail();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
    NProgress.start().remove();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
    NProgress.start().done(true);
    expect(root()).not.toBeNull();
  });
});

describe('fail()', () => {
  test('stops the bar where it is, turns it red, then removes it', () => {
    NProgress.start().set(0.4);
    NProgress.fail();
    expect(bar().style.transform).toContain('-60%');
    expect(getComputedStyle(document.querySelector('.spinner-icon')).animationPlayState).toBe('paused');
    expect(NProgress.isStarted()).toBe(false);
    expect(getComputedStyle(bar()).backgroundColor).toBe('rgb(229, 72, 77)');
    vi.advanceTimersByTime(799);
    expect(root()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(root()).toBeNull();
  });

  test('is not undone by the done() of a finally block', () => {
    NProgress.start().fail().done();
    expect(root().classList.contains('nprogress-error')).toBe(true);
  });

  test('does nothing if the bar is not started', () => {
    NProgress.fail();
    expect(root()).toBeNull();
  });

  test('gives way to a new loading, in the normal color', () => {
    NProgress.start().fail().start();
    vi.advanceTimersByTime(2000);
    expect(root().classList.contains('nprogress-error')).toBe(false);
    expect(NProgress.isStarted()).toBe(true);
  });
});

test('CSS variables change the look', () => {
  document.documentElement.style.cssText = '--nprogress-color: rgb(1, 2, 3); --nprogress-height: 6px; --nprogress-z-index: 7';
  NProgress.start();
  const { backgroundColor, height, zIndex } = getComputedStyle(bar());
  expect([backgroundColor, height, zIndex]).toEqual(['rgb(1, 2, 3)', '6px', '7']);
  NProgress.fail();
  expect(getComputedStyle(bar()).backgroundColor).toBe('rgb(229, 72, 77)');
});

describe('right to left', () => {
  test.each(['', 'margin'])('comes from the right edge (positionUsing: "%s")', (positionUsing) => {
    document.documentElement.dir = 'rtl';
    NProgress.configure({ direction: 'auto', minimum: 0.25, speed: 0, positionUsing });
    NProgress.start();
    expect(bar().getBoundingClientRect().left).toBeCloseTo(width() * 0.75, 0);
    expect(document.querySelector('.spinner').getBoundingClientRect().left).toBeCloseTo(15, 0);
    expect(document.documentElement.scrollWidth).toBe(width());
  });

  test('is off by default', () => {
    document.documentElement.dir = 'rtl';
    NProgress.start();
    expect(root().classList.contains('nprogress-rtl')).toBe(false);
  });
});

test('fail() is red over custom colors', () => {
  const custom = document.createElement('style');
  custom.textContent = '#nprogress .bar { background: green }';
  document.head.append(custom);
  NProgress.start().fail();
  expect(getComputedStyle(bar()).backgroundColor).toBe('rgb(229, 72, 77)');
  custom.remove();
});

test('fail() works from the catch of a promise given to promise()', async () => {
  const request = Promise.reject(new Error('offline'));
  NProgress.promise(request);
  request.then((response) => response.json()).catch(() => NProgress.fail());
  await vi.advanceTimersByTimeAsync(10);
  expect(root().classList.contains('nprogress-error')).toBe(true);
});

test('leaves a "nprogress" class of the page alone', () => {
  document.body.innerHTML = '<div class="nprogress">App</div>';
  expect(getComputedStyle(document.querySelector('.nprogress')).pointerEvents).toBe('auto');
});

describe('several bars', () => {
  test.each([0, 150])('go away with their parent (delay: %i)', (delay) => {
    document.body.innerHTML = '<div id="a"></div>';
    const extra = NProgress.create({ parent: document.querySelector('#a'), delay });
    extra.start();
    document.querySelector('#a').remove();
    vi.advanceTimersByTime(300);
    extra.done();
    expect(document.querySelector('.bar')).toBeNull();
    expect(extra.isStarted()).toBe(false);
    expect(document.documentElement.classList.contains('nprogress-busy')).toBe(false);
  });

  test('live side by side', () => {
    document.body.innerHTML = '<div id="a"></div><div id="b"></div>';
    NProgress.configure({ trickle: false });
    const a = NProgress.create({ parent: '#a', minimum: 0.2 });
    const b = NProgress.create({ parent: '#b' });
    NProgress.start();
    a.start();
    b.start();
    b.set(0.7);
    expect([NProgress.status, a.status, b.status]).toEqual([0.08, 0.2, 0.7]);
    expect(document.querySelectorAll('.bar')).toHaveLength(3);
    expect(getComputedStyle(document.querySelector('#a .bar')).position).toBe('absolute');

    a.remove();
    expect(document.querySelectorAll('.bar')).toHaveLength(2);
    expect(document.documentElement.classList.contains('nprogress-busy')).toBe(true);
    b.done();
    NProgress.done();
    vi.advanceTimersByTime(1000);
    expect(document.querySelectorAll('.bar, .nprogress-custom-parent, .nprogress-busy')).toHaveLength(0);
  });

  test('can share a parent', () => {
    document.body.innerHTML = '<div id="a"></div>';
    const [first, second] = [NProgress.create({ parent: '#a' }), NProgress.create({ parent: '#a' })];
    first.start();
    second.start();
    first.remove();
    expect(document.querySelector('#a').className).toBe('nprogress-custom-parent');
    second.remove();
    expect(document.querySelector('#a').className).toBe('');
  });
});

describe('accessibility', () => {
  test('is a progress bar with a name', () => {
    NProgress.configure({ label: 'Chargement' });
    NProgress.start();
    expect(root().getAttribute('role')).toBe('progressbar');
    expect(root().getAttribute('aria-label')).toBe('Chargement');
  });

  test('announces only the loadings that last, and the failures', () => {
    NProgress.configure({ announce: true });
    NProgress.start();
    expect(spoken()).toBe('');
    vi.advanceTimersByTime(500);
    NProgress.done();
    vi.advanceTimersByTime(3000);
    expect(spoken()).toBe('');
    NProgress.start();
    vi.advanceTimersByTime(1000);
    expect(spoken()).toBe('Loading');
    NProgress.fail();
    expect(spoken()).toBe('Loading failed');
    NProgress.start();
    expect(spoken()).toBe('');
  });

  test('is silent by default', () => {
    NProgress.start();
    vi.advanceTimersByTime(2000);
    expect(document.querySelector('[aria-live]')).toBeNull();
  });
});

describe('useNProgress()', () => {
  let app;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const Part = ({ isLoading }) => { useNProgress(isLoading); return null; };
  const render = (...states) => act(() => app.render(createElement(StrictMode, null,
    states.map((isLoading, key) => createElement(Part, { key, isLoading })))));

  beforeEach(() => { app = createRoot(document.createElement('div')); });
  afterEach(async () => {
    await act(() => app.unmount());
    shared.remove();
  });

  test('shows the bar until no component is loading', async () => {
    await render(true, true);
    expect(shared.isStarted()).toBe(true);
    await render(false, true);
    expect(shared.isStarted()).toBe(true);
    await render(false, false);
    expect(shared.isStarted()).toBe(false);
  });

  test('keeps the same bar when a component takes over from another', async () => {
    await render(true, false);
    const before = root();
    await render(false, true);
    expect(root()).toBe(before);
    expect(shared.isStarted()).toBe(true);
  });

  test('ends the bar when the component goes away', async () => {
    await render(true);
    await act(() => app.render(null));
    expect(shared.isStarted()).toBe(false);
  });

  test('and a navigation of Next.js wait for each other', async () => {
    const showPage = () => act(() => history.replaceState({ __PRIVATE_NEXTJS_INTERNALS_TREE: {} }, ''));
    await render(true);
    onRouterTransitionStart('/a', 'push');
    await showPage();
    expect(shared.isStarted()).toBe(true);
    onRouterTransitionStart('/b', 'push');
    await render(false);
    expect(shared.isStarted()).toBe(true);
    await showPage();
    expect(shared.isStarted()).toBe(false);
  });
});

describe('onRouterTransitionStart()', () => {
  const settle = () => vi.advanceTimersByTimeAsync(0);
  afterEach(() => shared.remove());

  test('goes on when the app writes in the history', async () => {
    history.replaceState({ __PRIVATE_NEXTJS_INTERNALS_TREE: {} }, '');
    onRouterTransitionStart('/a', 'push');
    history.replaceState({ ...history.state, scroll: 12 }, '');
    await settle();
    expect(shared.isStarted()).toBe(true);
    history.replaceState({ __PRIVATE_NEXTJS_INTERNALS_TREE: {} }, '');
    await settle();
    expect(shared.isStarted()).toBe(false);
  });

  test('ignores mailto: and gives up after 30 seconds', async () => {
    onRouterTransitionStart('mailto:someone@example.com', 'push');
    expect(shared.isStarted()).toBe(false);
    onRouterTransitionStart('/export.csv', 'push');
    await vi.advanceTimersByTimeAsync(29000);
    expect(shared.isStarted()).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(shared.isStarted()).toBe(false);
  });
});
