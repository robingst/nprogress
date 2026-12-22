// Each of these fails with nprogress 0.2.0. Numbers are issues and pull requests of rstacruz/nprogress.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { addStyles, load } from './load.js';

let NProgress;
const root = () => document.querySelector('#nprogress');
const bar = () => document.querySelector('#nprogress .bar');

beforeEach(() => {
  vi.useFakeTimers();
  NProgress = load();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.body.removeAttribute('style');
  document.documentElement.className = '';
  document.querySelectorAll('head style').forEach((style) => style.remove());
});

describe('timers', () => {
  test('start() called several times trickles at the normal pace', () => {
    const trickle = vi.spyOn(NProgress, 'trickle');
    NProgress.start();
    NProgress.start();
    NProgress.start();
    vi.advanceTimersByTime(1000);
    expect(trickle).toHaveBeenCalledTimes(5);
  });

  test('a quick done() then start() trickles at the normal pace', () => {
    NProgress.start();
    NProgress.done();
    NProgress.start();
    const trickle = vi.spyOn(NProgress, 'trickle');
    vi.advanceTimersByTime(1000);
    expect(trickle).toHaveBeenCalledTimes(5);
  });

  test.each([50, 250, 390])('start() %i ms after done() shows a bar that stays', (delay) => {
    NProgress.configure({ trickle: false });
    NProgress.start();
    NProgress.done();
    vi.advanceTimersByTime(delay);
    NProgress.start();
    for (let time = 0; time < 1000; time += 50) {
      vi.advanceTimersByTime(50);
      expect(root()).not.toBeNull();
      expect([root().style.opacity, bar().style.opacity]).not.toContain('0');
    }
    expect(document.documentElement.classList.contains('nprogress-busy')).toBe(true);
  });

  test('remove() stops everything, the bar does not come back (PR 66)', () => {
    NProgress.start();
    NProgress.remove();
    vi.advanceTimersByTime(3000);
    expect(root()).toBeNull();
    expect(NProgress.isStarted()).toBe(false);
  });

  test('turning trickle off applies to a bar already shown', () => {
    NProgress.start();
    NProgress.configure({ trickle: false });
    vi.advanceTimersByTime(3000);
    expect(NProgress.status).toBe(0.08);
  });
});

describe('values', () => {
  test('works from a minimum of 0 (PR 257)', () => {
    NProgress.configure({ minimum: 0, trickle: false });
    NProgress.start();
    NProgress.inc(0.25);
    expect(NProgress.status).toBe(0.25);
    NProgress.remove();
    NProgress.start();
    NProgress.done();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
  });

  test('set(NaN), as in loaded / total with an unknown total, does not block the bar', () => {
    NProgress.start();
    NProgress.set(0.4);
    NProgress.set(0 / 0);
    expect(NProgress.status).toBe(0.4);
    NProgress.done();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
  });
});

describe('parent and template', () => {
  test('falls back to the body when the parent is not in the page (#246, PR 191)', () => {
    NProgress.configure({ parent: '#missing' });
    NProgress.start();
    expect(root().parentNode).toBe(document.body);
    expect(document.body.classList.contains('nprogress-custom-parent')).toBe(false);
    NProgress.done();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
  });

  test('falls back to the body when the parent is an element out of the page', () => {
    NProgress.configure({ parent: document.createElement('div') });
    NProgress.start();
    expect(root().parentNode).toBe(document.body);
  });

  test('cleans up the parent it was shown in, even if the setting changed', () => {
    document.body.innerHTML = '<div id="a"></div><div id="b"></div>';
    NProgress.configure({ parent: '#a' });
    NProgress.start();
    NProgress.configure({ parent: '#b' });
    NProgress.done();
    vi.advanceTimersByTime(1000);
    expect(document.querySelectorAll('.nprogress-custom-parent')).toHaveLength(0);
  });

  test('accepts a template where the bar cannot be found (#241)', () => {
    NProgress.configure({ template: '<div class="mine"></div>', barSelector: '.typo' });
    NProgress.start();
    expect(document.querySelector('.mine').style.transform).toContain('-92%');
  });

  test('has no invalid ARIA role (#180, #232)', () => {
    NProgress.start();
    expect(document.querySelectorAll('#nprogress [role]')).toHaveLength(0);
  });
});

describe('promise()', () => {
  const settle = () => vi.advanceTimersByTimeAsync(0);

  test('takes native promises, resolved or rejected (#166)', async () => {
    let resolve, reject;
    NProgress.configure({ trickle: false });
    NProgress.promise(new Promise((done) => { resolve = done; }));
    NProgress.promise(new Promise((_, fail) => { reject = fail; }));
    expect(NProgress.isStarted()).toBe(true);
    reject(new Error('handled by the caller'));
    await settle();
    expect(NProgress.status).toBe(0.5);
    resolve();
    await settle();
    expect(NProgress.isStarted()).toBe(false);
  });

  const jQueryLike = () => {
    const callbacks = [];
    return {
      state: () => 'pending',
      always: (callback) => callbacks.push(callback),
      then: (callback) => callbacks.push(callback),
      settle: () => callbacks.forEach((callback) => callback())
    };
  };

  test('never moves the bar backwards', () => {
    const promises = [jQueryLike(), jQueryLike(), jQueryLike()];
    promises.forEach((promise) => NProgress.promise(promise));
    NProgress.set(0.7);
    promises[0].settle();
    expect(NProgress.status).toBeGreaterThanOrEqual(0.7);
  });

  test('does not bring back a bar that was removed', () => {
    const promises = [jQueryLike(), jQueryLike()];
    promises.forEach((promise) => NProgress.promise(promise));
    NProgress.remove();
    promises[0].settle();
    expect(root()).toBeNull();
  });

  test('forgets a promise that never settles once the bar is removed', () => {
    const next = jQueryLike();
    NProgress.promise(jQueryLike());
    NProgress.remove();
    NProgress.promise(next);
    next.settle();
    vi.advanceTimersByTime(1000);
    expect(root()).toBeNull();
  });

  test('shows the bar for a new promise after a removal', () => {
    NProgress.promise(jQueryLike());
    NProgress.remove();
    NProgress.promise(jQueryLike());
    expect(root()).not.toBeNull();
  });
});

describe('layout of the page', () => {
  test('takes no room in a flex or grid page (#223)', () => {
    addStyles();
    document.body.style.cssText = 'display:grid;gap:40px;margin:0';
    document.body.innerHTML = '<main style="height:100px"></main>';
    const before = document.body.offsetHeight;
    NProgress.start();
    expect(document.body.offsetHeight).toBe(before);
  });

  test('fills a custom parent and leaves its own positioning alone', () => {
    addStyles();
    document.head.insertAdjacentHTML('afterbegin', '<style>.modal{position:fixed;top:50px;left:60px;width:300px;height:200px;display:grid;gap:40px}</style>');
    document.body.innerHTML = '<div class="modal"><p style="margin:0">Text</p></div>';
    const modal = document.querySelector('.modal');
    NProgress.configure({ parent: '.modal', positionUsing: 'margin', speed: 0 });
    NProgress.start();
    expect(getComputedStyle(modal).position).toBe('fixed');
    expect(modal.firstElementChild.offsetHeight).toBe(200);
    expect(bar().offsetWidth).toBe(300);
    expect(bar().getBoundingClientRect().top).toBe(50);
  });

  test('stays above a fixed header while it fades out (#56, #138)', () => {
    addStyles('#nprogress .bar { pointer-events: auto; height: 10px } header { position: fixed; inset: 0 0 auto; height: 50px; z-index: 1000 }');
    document.body.innerHTML = '<header></header>';
    NProgress.configure({ speed: 1000 });
    NProgress.start();
    bar().getAnimations().forEach((animation) => animation.finish());
    NProgress.done();
    bar().getAnimations().forEach((animation) => animation.finish());
    vi.advanceTimersByTime(1001);
    const fading = root().getAnimations({ subtree: true }).filter((animation) => animation.transitionProperty === 'opacity');
    expect(fading.length).toBeGreaterThan(0);
    fading.forEach((animation) => { animation.pause(); animation.currentTime = 500; });
    expect(document.elementFromPoint(5, 5)).toBe(bar());
  });
});

describe('speed', () => {
  test('never forces a layout, and reads a style once per bar (#222)', () => {
    const reads = [];
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      ...width,
      get() { reads.push('offsetWidth'); return width.get.call(this); }
    });
    const computed = vi.spyOn(window, 'getComputedStyle');
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    try {
      NProgress.start();
      vi.advanceTimersByTime(2000);
      NProgress.done();
      vi.advanceTimersByTime(1000);
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', width);
    }
    expect([reads.length, computed.mock.calls.length, rect.mock.calls.length]).toEqual([0, 1, 0]);
  });
});
