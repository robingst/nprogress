import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import NProgress from '#lib/nprogress.js';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('does nothing on the server (#159)', () => {
  expect(NProgress.start().set(0.5).inc().done()).toBe(NProgress);
  NProgress.done(true);
  NProgress.promise(Promise.resolve());
  NProgress.remove();
  expect(NProgress.isRendered()).toBe(false);
  expect(NProgress.isStarted()).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
