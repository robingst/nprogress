// The test suite of nprogress 0.2.0, ported from mocha and jQuery. It must keep passing as is.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { addStyles, load } from './load.js';

let NProgress;
const all = (selector) => document.querySelectorAll(selector);

beforeEach(() => {
  vi.useFakeTimers();
  NProgress = load();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  document.body.className = '';
  document.documentElement.className = '';
});

describe('set()', () => {
  test('renders at 0', () => {
    NProgress.set(0);
    for (const selector of ['#nprogress', '#nprogress .bar', '#nprogress .peg', '#nprogress .spinner']) {
      expect(all(selector)).toHaveLength(1);
    }
  });

  test('appears and disappears at 1', () => {
    NProgress.configure({ speed: 10 });
    NProgress.set(0).set(1);
    expect(all('#nprogress')).toHaveLength(1);
    vi.advanceTimersByTime(70);
    expect(all('#nprogress')).toHaveLength(0);
  });

  test.each([[0, 0.08], [-100, 0.08], [456, null], [0.4, 0.4]])('set(%s) gives the status %s', (n, status) => {
    NProgress.set(n);
    expect(NProgress.status).toBe(status);
  });
});

describe('start()', () => {
  test('renders at the minimum', () => {
    NProgress.start();
    expect(all('#nprogress')).toHaveLength(1);
    expect(NProgress.status).toBe(NProgress.settings.minimum);
    expect(document.documentElement.classList.contains('nprogress-busy')).toBe(true);
  });

  test.each(['selector', 'element'])('attaches to the parent given as a %s', (kind) => {
    document.body.innerHTML = '<div id="test"></div>';
    const parent = document.querySelector('#test');
    NProgress.configure({ parent: kind === 'element' ? parent : '#test' });
    NProgress.start();
    expect(document.querySelector('#nprogress').parentNode).toBe(parent);
    expect(parent.classList.contains('nprogress-custom-parent')).toBe(true);
  });
});

describe('done()', () => {
  test('does not render without start()', () => {
    NProgress.done();
    expect(all('#nprogress')).toHaveLength(0);
  });

  test('renders when forced', () => {
    NProgress.done(true);
    expect(all('#nprogress')).toHaveLength(1);
  });
});

test('remove() takes the bar out of its parent', () => {
  NProgress.set(1);
  NProgress.remove();
  expect(all('#nprogress')).toHaveLength(0);
  expect(document.body.classList.contains('nprogress-custom-parent')).toBe(false);
  expect(document.documentElement.classList.contains('nprogress-busy')).toBe(false);
});

describe('inc()', () => {
  test('renders at the minimum', () => {
    NProgress.inc();
    expect(all('#nprogress')).toHaveLength(1);
    expect(NProgress.status).toBe(NProgress.settings.minimum);
  });

  test('increments', () => {
    NProgress.start();
    NProgress.inc();
    expect(NProgress.status).toBeGreaterThan(NProgress.settings.minimum);
    NProgress.set(0.4).inc(0.2);
    expect(NProgress.status).toBeCloseTo(0.6);
  });

  test('never reaches 1', () => {
    for (let i = 0; i < 100; i++) NProgress.inc();
    expect(NProgress.status).toBeLessThan(1);
    expect(NProgress.inc(5).status).toBe(0.994);
  });
});

describe('configure()', () => {
  test('changes the settings and ignores undefined', () => {
    NProgress.configure({ minimum: 0.5, speed: undefined });
    expect(NProgress.settings.minimum).toBe(0.5);
    expect(NProgress.settings.speed).toBe(200);
  });

  test('hides the spinner', () => {
    expect(NProgress.settings.showSpinner).toBe(true);
    NProgress.configure({ showSpinner: false });
    NProgress.start();
    expect(all('#nprogress .spinner')).toHaveLength(0);
  });

  test('takes a template that uses the documented roles', () => {
    NProgress.configure({
      showSpinner: false,
      template: '<div class="bar outer"><i role="bar"></i></div><b role="spinner"></b>'
    });
    NProgress.start();
    expect(document.querySelector('[role="bar"]').style.transform).toContain('-92%');
    expect(document.querySelector('.outer').style.transform).toBe('');
    expect(all('[role="spinner"]')).toHaveLength(0);
  });

  test.each([['translate', 'transform', 'translate(-60%'], ['margin', 'marginLeft', '-60%']])(
    'positions with %s', (positionUsing, property, value) => {
      NProgress.configure({ positionUsing });
      NProgress.start();
      NProgress.set(0.4);
      expect(document.querySelector('#nprogress .bar').style[property]).toContain(value);
    });

  test('ignores an invalid easing', () => {
    NProgress.configure({ easing: 'nope' });
    expect(() => NProgress.start()).not.toThrow();
  });
});

test('promise() refuses what is not a promise, without showing the bar', () => {
  expect(() => NProgress.promise({})).toThrow(TypeError);
  expect(all('#nprogress')).toHaveLength(0);
});

test('another copy of the library can end the bar', () => {
  document.body.innerHTML = '<div id="test"></div>';
  const other = load();
  NProgress.configure({ parent: '#test' });
  other.configure({ parent: '#test' });
  NProgress.start();
  other.done(true);
  other.remove();
  expect(all('#nprogress, .nprogress-custom-parent')).toHaveLength(0);
});

test.each(['', '#nprogress { position: relative; z-index: 9999 }'])(
  'custom CSS keeps its reference points, with "%s"', (rootCss) => {
    document.body.innerHTML = '<p>Text</p>';
    const style = addStyles(`html, body { height: 100% } ${rootCss || '#nprogress .bar, #nprogress .spinner { position: absolute } #nprogress .spinner { top: 50%; left: 50% }'}`);
    const height = document.documentElement.scrollHeight;
    NProgress.configure({ positionUsing: 'margin', speed: 0 });
    NProgress.start();
    const bar = document.querySelector('#nprogress .bar').getBoundingClientRect();
    expect([bar.top, bar.width]).toEqual([0, document.documentElement.clientWidth]);
    if (!rootCss) {
      const spinner = document.querySelector('#nprogress .spinner').getBoundingClientRect();
      expect(spinner.top).toBeCloseTo(innerHeight / 2, 0);
      expect(spinner.left).toBeCloseTo(document.documentElement.clientWidth / 2, 0);
    }
    expect(document.documentElement.scrollHeight).toBe(height);
    style.remove();
  });
